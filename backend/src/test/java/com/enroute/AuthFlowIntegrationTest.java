package com.enroute;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.support.ApiTestSupport;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthFlowIntegrationTest extends ApiTestSupport {

    @Test
    void registerIssuesTokensAndProfile() throws Exception {
        String email = "auth-" + UUID.randomUUID() + "@example.com";
        Map<String, Object> body = Map.of(
                "fullName", "Ada Passenger",
                "email", email,
                "password", "password123",
                "role", "PASSENGER");

        mockMvc.perform(post("/api/auth/register").contentType(APPLICATION_JSON).content(json(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("PASSENGER"));
    }

    @Test
    void loginReturnsFreshTokens() throws Exception {
        String email = "login-" + UUID.randomUUID() + "@example.com";
        register("Grace Driver", email, "password123", UserRole.DRIVER);

        mockMvc.perform(post("/api/auth/login").contentType(APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", "password123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void loginRejectsWrongPassword() throws Exception {
        String email = "badpass-" + UUID.randomUUID() + "@example.com";
        register("Grace Driver", email, "password123", UserRole.DRIVER);

        mockMvc.perform(post("/api/auth/login").contentType(APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", "wrong-password"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meReturnsAuthenticatedProfile() throws Exception {
        String email = "me-" + UUID.randomUUID() + "@example.com";
        String token = register("Grace Driver", email, "password123", UserRole.DRIVER);

        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("DRIVER"));
    }

    @Test
    void adminRoleCannotBeSelfAssigned() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Sneaky Admin",
                "email", "sneaky-" + UUID.randomUUID() + "@example.com",
                "password", "password123",
                "role", "ADMIN");

        mockMvc.perform(post("/api/auth/register").contentType(APPLICATION_JSON).content(json(body)))
                .andExpect(status().isForbidden());
    }
}
