package com.enroute.auth;

import com.enroute.auth.dto.AuthResponse;
import com.enroute.auth.dto.ForgotPasswordRequest;
import com.enroute.auth.dto.LoginRequest;
import com.enroute.auth.dto.RegisterRequest;
import com.enroute.auth.dto.ResetPasswordRequest;
import com.enroute.auth.dto.TokenResponse;
import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.exception.ApiException;
import com.enroute.common.util.HashUtils;
import com.enroute.config.AppProperties;
import com.enroute.notification.NotificationService;
import com.enroute.security.JwtService;
import com.enroute.security.Roles;
import com.enroute.user.User;
import com.enroute.user.UserDto;
import com.enroute.user.UserRepository;
import com.enroute.user.VehicleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashSet;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    static final String PURPOSE_EMAIL_VERIFICATION = "EMAIL_VERIFICATION";
    static final String PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";

    private static final long EMAIL_TOKEN_TTL_HOURS = 24;
    private static final long PASSWORD_RESET_TTL_HOURS = 2;

    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final RefreshTokenRepository refreshTokens;
    private final EmailTokenRepository emailTokens;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final NotificationService notifications;
    private final AppProperties properties;

    public AuthService(UserRepository users,
                       VehicleRepository vehicles,
                       RefreshTokenRepository refreshTokens,
                       EmailTokenRepository emailTokens,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       NotificationService notifications,
                       AppProperties properties) {
        this.users = users;
        this.vehicles = vehicles;
        this.refreshTokens = refreshTokens;
        this.emailTokens = emailTokens;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.notifications = notifications;
        this.properties = properties;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.role() == UserRole.ADMIN) {
            throw ApiException.forbidden("The ADMIN role cannot be self-assigned");
        }
        if (users.existsByEmailIgnoreCase(request.email())) {
            throw ApiException.conflict("An account with this email already exists");
        }
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setRole(request.role());
        user.setRoles(new LinkedHashSet<>(Roles.effective(request.role())));
        user.setEmailVerified(false);
        user.setActive(true);
        users.save(user);

        sendVerificationEmail(user);
        return issueTokens(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password()));
        User user = users.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));
        if (!user.isActive()) {
            throw ApiException.forbidden("This account is not active");
        }
        return issueTokens(user);
    }

    @Transactional
    public TokenResponse refresh(String rawRefreshToken) {
        String hash = HashUtils.sha256Hex(rawRefreshToken);
        RefreshToken stored = refreshTokens.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token"));
        if (stored.isRevoked()) {
            // Reuse of a revoked token indicates possible theft — revoke the whole family.
            refreshTokens.revokeAllForUser(stored.getUserId());
            throw ApiException.unauthorized("Refresh token has been revoked");
        }
        if (stored.getExpiresAt().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            throw ApiException.unauthorized("Refresh token has expired");
        }
        User user = users.findById(stored.getUserId())
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token"));

        // Rotate: invalidate the presented token and issue a fresh pair.
        stored.setRevoked(true);
        refreshTokens.save(stored);

        String access = jwtService.generateAccessToken(user);
        String newRefresh = createRefreshToken(user);
        return TokenResponse.bearer(access, newRefresh, jwtService.accessTtlSeconds());
    }

    @Transactional
    public void logout(UUID userId) {
        refreshTokens.revokeAllForUser(userId);
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        EmailToken token = consumeToken(rawToken, PURPOSE_EMAIL_VERIFICATION);
        User user = users.findById(token.getUserId())
                .orElseThrow(() -> ApiException.badRequest("Invalid verification token"));
        user.setEmailVerified(true);
        users.save(user);
    }

    @Transactional
    public void resendVerification(String email) {
        users.findByEmailIgnoreCase(email).ifPresent(user -> {
            if (!user.isEmailVerified()) {
                sendVerificationEmail(user);
            }
        });
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        users.findByEmailIgnoreCase(request.email()).ifPresent(user -> {
            String raw = issueEmailToken(user, PURPOSE_PASSWORD_RESET, PASSWORD_RESET_TTL_HOURS);
            String link = properties.getPublicBaseUrl() + "/reset-password?token=" + raw;
            notifications.sendEmail(user.getId(), user.getEmail(), "PASSWORD_RESET",
                    "Reset your Enroute password",
                    "Use the following link to reset your password (valid for " + PASSWORD_RESET_TTL_HOURS
                            + " hours):\n" + link,
                    "password-reset:" + user.getId() + ":" + raw);
        });
        // Never reveal whether the email exists.
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        EmailToken token = consumeToken(request.token(), PURPOSE_PASSWORD_RESET);
        User user = users.findById(token.getUserId())
                .orElseThrow(() -> ApiException.badRequest("Invalid reset token"));
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        users.save(user);
        refreshTokens.revokeAllForUser(user.getId());
    }

    private void sendVerificationEmail(User user) {
        String raw = issueEmailToken(user, PURPOSE_EMAIL_VERIFICATION, EMAIL_TOKEN_TTL_HOURS);
        String link = properties.getPublicBaseUrl() + "/api/auth/verify-email?token=" + raw;
        notifications.sendEmail(user.getId(), user.getEmail(), "EMAIL_VERIFICATION",
                "Verify your Enroute email",
                "Welcome to Enroute! Confirm your email address to activate your account:\n" + link,
                "email-verify:" + user.getId() + ":" + raw);
    }

    private String issueEmailToken(User user, String purpose, long ttlHours) {
        String raw = HashUtils.randomToken();
        EmailToken token = new EmailToken();
        token.setUserId(user.getId());
        token.setPurpose(purpose);
        token.setTokenHash(HashUtils.sha256Hex(raw));
        token.setExpiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusHours(ttlHours));
        emailTokens.save(token);
        return raw;
    }

    private EmailToken consumeToken(String rawToken, String purpose) {
        EmailToken token = emailTokens.findByTokenHash(HashUtils.sha256Hex(rawToken))
                .orElseThrow(() -> ApiException.badRequest("Invalid or unknown token"));
        if (!purpose.equals(token.getPurpose())) {
            throw ApiException.badRequest("Invalid token type");
        }
        if (token.isUsed()) {
            throw ApiException.badRequest("This token has already been used");
        }
        if (token.getExpiresAt().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            throw ApiException.badRequest("This token has expired");
        }
        token.setUsed(true);
        emailTokens.save(token);
        return token;
    }

    private AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user);
        String refresh = createRefreshToken(user);
        UserDto dto = UserDto.from(user, vehicles.findFirstByUserIdOrderByCreatedAtAsc(user.getId()).orElse(null));
        return AuthResponse.bearer(access, refresh, dto);
    }

    private String createRefreshToken(User user) {
        String raw = HashUtils.randomToken();
        RefreshToken token = new RefreshToken();
        token.setUserId(user.getId());
        token.setTokenHash(HashUtils.sha256Hex(raw));
        token.setExpiresAt(OffsetDateTime.now(ZoneOffset.UTC).plus(properties.getJwt().getRefreshTtl()));
        refreshTokens.save(token);
        return raw;
    }
}
