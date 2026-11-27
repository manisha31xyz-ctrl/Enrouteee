package com.enroute.auth;

import com.enroute.auth.dto.AuthResponse;
import com.enroute.auth.dto.ForgotPasswordRequest;
import com.enroute.auth.dto.LoginRequest;
import com.enroute.auth.dto.RefreshRequest;
import com.enroute.auth.dto.RegisterRequest;
import com.enroute.auth.dto.ResetPasswordRequest;
import com.enroute.auth.dto.TokenResponse;
import com.enroute.common.web.MessageResponse;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Registration, login, token rotation and account recovery")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new user account")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate and obtain access + refresh tokens")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate a refresh token into a new token pair")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke all refresh tokens for the current user")
    public MessageResponse logout() {
        authService.logout(SecurityUtils.requireUserId());
        return MessageResponse.of("Logged out successfully");
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Confirm an email address using a verification token")
    public MessageResponse verifyEmail(@RequestParam String token) {
        authService.verifyEmail(token);
        return MessageResponse.of("Email verified successfully");
    }

    @PostMapping("/resend-verification")
    @Operation(summary = "Resend the email verification message")
    public MessageResponse resendVerification(@RequestBody Map<String, String> body) {
        authService.resendVerification(body.getOrDefault("email", ""));
        return MessageResponse.of("If the account exists, a verification email has been sent");
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset link")
    public MessageResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request);
        return MessageResponse.of("If the account exists, a reset link has been sent");
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset the password using a reset token")
    public MessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return MessageResponse.of("Password reset successfully");
    }
}
