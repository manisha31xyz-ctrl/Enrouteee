package com.enroute;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.support.ApiTestSupport;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Temporary end-to-end scenario sweep used to validate the feature surface the
 * Enroute frontend consumes. Boots the full app on H2 via {@link ApiTestSupport}.
 */
class ScenarioCoverageIntegrationTest extends ApiTestSupport {

    private String uid() {
        return UUID.randomUUID().toString();
    }

    private Map<String, Object> rideBody(boolean instantBook, boolean womenOnly, int seats) {
        Map<String, Object> ride = new LinkedHashMap<>();
        ride.put("origin", "San Francisco");
        ride.put("destination", "Los Angeles");
        ride.put("departureTime", OffsetDateTime.now(ZoneOffset.UTC).plusDays(1).toString());
        ride.put("availableSeats", seats);
        ride.put("pricePerSeat", new BigDecimal("40.00"));
        ride.put("instantBook", instantBook);
        ride.put("womenOnly", womenOnly);
        // Coordinates let the route engine and per-ride price suggestion derive a distance.
        ride.put("originLat", 37.7749);
        ride.put("originLng", -122.4194);
        ride.put("destLat", 34.0522);
        ride.put("destLng", -118.2437);
        return ride;
    }

    private String createRide(String token, Map<String, Object> body) throws Exception {
        String response = mockMvc.perform(post("/api/rides")
                        .header("Authorization", bearer(token))
                        .contentType(APPLICATION_JSON).content(json(body)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    // ---------------------------------------------------------------- A. auth

    @Test
    @DisplayName("A. auth: refresh rotates tokens and logout succeeds")
    void authRefreshAndLogout() throws Exception {
        String email = "refresh-" + uid() + "@example.com";
        String token = register("Rita Refresh", email, "password123", UserRole.PASSENGER);

        String body = mockMvc.perform(
                        post("/api/auth/login").contentType(APPLICATION_JSON)
                                .content(json(Map.of("email", email, "password", "password123"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String refreshToken = objectMapper.readTree(body).get("refreshToken").asText();

        mockMvc.perform(post("/api/auth/refresh").contentType(APPLICATION_JSON)
                        .content(json(Map.of("refreshToken", refreshToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(post("/api/auth/logout").header("Authorization", bearer(token)))
                .andExpect(status().is2xxSuccessful());
    }

    // --------------------------------------------------- B. ride search filters

    @Test
    @DisplayName("B. rides: search supports from/to/instantBook/maxPrice/sort filters")
    void rideSearchFilters() throws Exception {
        String token = register("Sam Driver", "sam-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        createRide(token, rideBody(true, false, 3));

        mockMvc.perform(get("/api/rides")
                        .param("from", "San Francisco").param("to", "Los Angeles")
                        .param("instantBook", "true").param("maxPrice", "100")
                        .param("sort", "price,asc").param("page", "0").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content[0].origin").value("San Francisco"));
    }

    // --------------------------------------------- C. booking pending -> accept

    @Test
    @DisplayName("C. bookings: request seat then driver accepts (pending -> confirmed)")
    void bookingRequestThenAccept() throws Exception {
        String driver = register("Dana Driver", "dana-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        String rideId = createRide(driver, rideBody(false, false, 2));

        String passenger = register("Percy Pax", "percy-" + uid() + "@example.com", "password123", UserRole.PASSENGER);
        String bookingId = objectMapper.readTree(
                        mockMvc.perform(post("/api/bookings").header("Authorization", bearer(passenger))
                                        .contentType(APPLICATION_JSON)
                                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.status").value("PENDING"))
                                .andReturn().getResponse().getContentAsString())
                .get("id").asText();

        mockMvc.perform(patch("/api/bookings/" + bookingId + "/accept")
                        .header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(get("/api/bookings/my").header("Authorization", bearer(passenger)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(bookingId));

        // Passenger cannot accept their own booking (driver-only action).
        mockMvc.perform(patch("/api/bookings/" + bookingId + "/accept")
                        .header("Authorization", bearer(passenger)))
                .andExpect(status().is4xxClientError());
    }

    // --------------------------------------------------------- D. route engine

    @Test
    @DisplayName("D. routes: plan + common + hotspots + feedback round-trip")
    void routeEngine() throws Exception {
        String driver = register("Rita Route", "rita-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        String rideId = createRide(driver, rideBody(false, false, 3));

        // Contract: the route engine requires authentication.
        mockMvc.perform(get("/api/routes/common").param("limit", "5"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/routes/plan").header("Authorization", bearer(driver))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("origin", "San Francisco", "destination", "Los Angeles"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.origin").value("San Francisco"))
                .andExpect(jsonPath("$.destination").value("Los Angeles"))
                .andExpect(jsonPath("$.dataQuality").isNotEmpty());

        mockMvc.perform(get("/api/routes/common").header("Authorization", bearer(driver)).param("limit", "5"))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());

        mockMvc.perform(get("/api/routes/hotspots").header("Authorization", bearer(driver)).param("limit", "5"))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());

        String passenger = register("Pat Feedback", "pat-" + uid() + "@example.com", "password123", UserRole.PASSENGER);
        // Feedback is only allowed for rides you took part in, so book a seat first.
        mockMvc.perform(post("/api/bookings").header("Authorization", bearer(passenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/routes/feedback").header("Authorization", bearer(passenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "rating", 3, "comment", "Route was a bit long"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(3));

        mockMvc.perform(get("/api/routes/rides/" + rideId + "/feedback")
                        .header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].rideId").value(rideId));
    }

    // ------------------------------------------------------------- E. pricing

    @Test
    @DisplayName("E. pricing: explicit estimate and per-ride suggestion return a breakdown")
    void pricing() throws Exception {
        Map<String, Object> estimate = new LinkedHashMap<>();
        estimate.put("distanceMiles", 120.0);
        estimate.put("durationMinutes", 150);
        estimate.put("seatsAvailable", 3);
        estimate.put("totalSeats", 4);
        estimate.put("womenOnly", false);

        mockMvc.perform(post("/api/pricing/estimate").contentType(APPLICATION_JSON).content(json(estimate)))
                .andExpect(status().isUnauthorized());

        String driver = register("Paul Price", "paul-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        String rideId = createRide(driver, rideBody(true, false, 3));

        mockMvc.perform(post("/api/pricing/estimate").header("Authorization", bearer(driver))
                        .contentType(APPLICATION_JSON).content(json(estimate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.finalPrice").isNumber())
                .andExpect(jsonPath("$.currency").isNotEmpty())
                .andExpect(jsonPath("$.explanation").isNotEmpty());

        mockMvc.perform(get("/api/pricing/rides/" + rideId).header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.finalPrice").isNumber());
    }

    // ------------------------------------------- F. reviews + fraud visibility

    @Test
    @DisplayName("F. reviews: passenger reviews driver; fraud funnel exposes visibility only")
    void reviewsAndFraud() throws Exception {
        String driver = register("Dana Review", "dana-r-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        String rideId = createRide(driver, rideBody(true, false, 2));
        String driverId = userId(driver).toString();

        String passenger = register("Pat Reviewer", "pat-r-" + uid() + "@example.com", "password123", UserRole.PASSENGER);
        mockMvc.perform(post("/api/bookings").header("Authorization", bearer(passenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/reviews").header("Authorization", bearer(passenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "targetUserId", driverId,
                                "rating", 5, "comment", "Great driver, very punctual."))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.visibility").isNotEmpty());

        // Self-review is rejected.
        mockMvc.perform(post("/api/reviews").header("Authorization", bearer(passenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "targetUserId", userId(passenger).toString(),
                                "rating", 5, "comment", "me"))))
                .andExpect(status().isBadRequest());

        // Public listing only ever exposes approved (PUBLIC) reviews.
        mockMvc.perform(get("/api/reviews/user/" + driverId))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
    }

    // ---------------------------------------------------------- G. reliability

    @Test
    @DisplayName("G. reliability: /me computes a score; lookup by driver id responds")
    void reliability() throws Exception {
        String driver = register("Rex Reliable", "rex-" + uid() + "@example.com", "password123", UserRole.DRIVER);

        mockMvc.perform(get("/api/ai/reliability/me").header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").isNumber())
                .andExpect(jsonPath("$.category").isNotEmpty());

        mockMvc.perform(get("/api/ai/reliability/" + userId(driver)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/ai/reliability/" + userId(driver)).header("Authorization", bearer(driver)))
                .andExpect(status().isOk());
    }

    // --------------------------------------------------------------- H. safety

    @Test
    @DisplayName("H. safety: contacts CRUD, SOS, report, own events, admin-only guard")
    void safety() throws Exception {
        String user = register("Sara Safe", "sara-" + uid() + "@example.com", "password123", UserRole.PASSENGER);

        String contactId = objectMapper.readTree(
                        mockMvc.perform(post("/api/safety/contacts").header("Authorization", bearer(user))
                                        .contentType(APPLICATION_JSON)
                                        .content(json(Map.of("name", "Jane Kin", "phone", "+15551234567",
                                                "email", "jane@example.com", "relationship", "Sister"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.name").value("Jane Kin"))
                                .andReturn().getResponse().getContentAsString())
                .get("id").asText();

        mockMvc.perform(get("/api/safety/contacts").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(contactId));

        mockMvc.perform(put("/api/safety/contacts/" + contactId).header("Authorization", bearer(user))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("name", "Jane Kin", "phone", "+15559999999",
                                "email", "jane@example.com", "relationship", "Sister"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/safety/sos").header("Authorization", bearer(user))
                        .contentType(APPLICATION_JSON).content(json(Map.of("message", "Feeling unsafe"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/safety/report").header("Authorization", bearer(user))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("category", "UNSAFE_DRIVING", "description", "Speeding on the highway"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/safety/events").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());

        // Non-admin cannot list all safety events.
        mockMvc.perform(get("/api/safety/events/all").header("Authorization", bearer(user)))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/safety/contacts/" + contactId).header("Authorization", bearer(user)))
                .andExpect(status().isOk());
    }

    // -------------------------------------------- I. driver verification flow

    @Test
    @DisplayName("I. verification: licence + document upload + submit + history")
    void driverVerification() throws Exception {
        String driver = register("Vera Verify", "vera-" + uid() + "@example.com", "password123", UserRole.DRIVER);

        mockMvc.perform(get("/api/drivers/me").header("Authorization", bearer(driver)))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/drivers/me").header("Authorization", bearer(driver))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("licenseNumber", "DL-999111", "licenseExpiry", "2030-01-01"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.licenseNumber").value("DL-999111"));

        MockMultipartFile file = new MockMultipartFile("file", "licence.pdf", "application/pdf", "PDF".getBytes());
        mockMvc.perform(multipart("/api/drivers/me/documents").file(file).param("docType", "LICENSE")
                        .header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.docType").value("LICENSE"));

        mockMvc.perform(post("/api/drivers/me/submit").header("Authorization", bearer(driver)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").isNotEmpty());

        mockMvc.perform(get("/api/drivers/me/history").header("Authorization", bearer(driver)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
    }

    // ------------------------------------------------------------- J. tracking

    @Test
    @DisplayName("J. tracking: start -> publish location -> share link -> public view")
    void tracking() throws Exception {
        String driver = register("Tino Track", "tino-" + uid() + "@example.com", "password123", UserRole.DRIVER);
        String rideId = createRide(driver, rideBody(true, false, 2));

        mockMvc.perform(post("/api/tracking/rides/" + rideId + "/start").header("Authorization", bearer(driver)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/tracking/rides/" + rideId + "/location").header("Authorization", bearer(driver))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("lat", 37.7749, "lng", -122.4194))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/tracking/rides/" + rideId).header("Authorization", bearer(driver)))
                .andExpect(status().isOk());

        String token = objectMapper.readTree(
                        mockMvc.perform(post("/api/tracking/rides/" + rideId + "/share").header("Authorization", bearer(driver)))
                                .andExpect(status().isOk())
                                .andReturn().getResponse().getContentAsString())
                .get("token").asText();

        // Public, unauthenticated read-only view.
        mockMvc.perform(get("/api/tracking/share/" + token))
                .andExpect(status().isOk());

        // An unrelated user cannot read the live tracking state.
        String outsider = register("Otis Outsider", "otis-" + uid() + "@example.com", "password123", UserRole.PASSENGER);
        mockMvc.perform(get("/api/tracking/rides/" + rideId).header("Authorization", bearer(outsider)))
                .andExpect(status().is4xxClientError());
    }

    // ------------------------------------------------------------ K. assistant

    @Test
    @DisplayName("K. assistant: chat returns a reply and conversations list is available")
    void assistant() throws Exception {
        String user = register("Ally Assistant", "ally-" + uid() + "@example.com", "password123", UserRole.PASSENGER);

        mockMvc.perform(post("/api/ai/assistant/chat").header("Authorization", bearer(user))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("message", "Help me find a ride from San Francisco to Los Angeles"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").isNotEmpty())
                .andExpect(jsonPath("$.conversationId").isNotEmpty());

        mockMvc.perform(get("/api/ai/assistant/conversations").header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
    }

    // ---------------------------------------------------------------- L. admin

    @Test
    @DisplayName("L. admin: analytics/users/reviews available to admin only")
    void adminSurface() throws Exception {
        String admin = adminToken("admin-" + uid() + "@example.com");

        mockMvc.perform(get("/api/admin/analytics").header("Authorization", bearer(admin)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/users").header("Authorization", bearer(admin)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/reviews").header("Authorization", bearer(admin)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/compensations").header("Authorization", bearer(admin)))
                .andExpect(status().isOk());

        // A normal passenger is denied.
        String passenger = register("Nora Normal", "nora-" + uid() + "@example.com", "password123", UserRole.PASSENGER);
        mockMvc.perform(get("/api/admin/analytics").header("Authorization", bearer(passenger)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/users").header("Authorization", bearer(passenger)))
                .andExpect(status().isForbidden());
    }
}
