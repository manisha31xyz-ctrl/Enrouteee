package com.enroute.support;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.security.JwtService;
import com.enroute.security.Roles;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Shared fixtures for the HTTP-level integration tests. Boots the full application
 * context against the H2 (PostgreSQL-compatibility mode) datasource configured in
 * {@code application-test.yml}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class ApiTestSupport {

    @Autowired protected MockMvc mockMvc;
    @Autowired protected ObjectMapper objectMapper;
    @Autowired protected UserRepository users;
    @Autowired protected PasswordEncoder passwordEncoder;
    @Autowired protected JwtService jwtService;

    protected String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    /** Registers a user through the public endpoint and returns the resulting access token. */
    protected String register(String fullName, String email, String password, UserRole role) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("fullName", fullName);
        body.put("email", email);
        body.put("password", password);
        body.put("role", role.name());
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(body)))
                .andReturn();
        if (result.getResponse().getStatus() / 100 != 2) {
            throw new IllegalStateException("Registration failed: " + result.getResponse().getContentAsString());
        }
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    protected String bearer(String token) {
        return "Bearer " + token;
    }

    /** Creates an ADMIN user directly (self-registration of ADMIN is forbidden by design). */
    protected User createAdmin(String email) {
        User user = new User();
        user.setFullName("Platform Admin");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("password123"));
        user.setRole(UserRole.ADMIN);
        user.setRoles(new LinkedHashSet<>(Roles.effective(UserRole.ADMIN)));
        user.setActive(true);
        user.setEmailVerified(true);
        return users.save(user);
    }

    protected String adminToken(String email) {
        return jwtService.generateAccessToken(createAdmin(email));
    }

    protected UUID userId(String token) {
        return jwtService.subjectId(jwtService.parse(token.substring(token.lastIndexOf(' ') + 1)));
    }
}
