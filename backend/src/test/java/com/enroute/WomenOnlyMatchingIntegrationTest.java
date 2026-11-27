package com.enroute;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.support.ApiTestSupport;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class WomenOnlyMatchingIntegrationTest extends ApiTestSupport {

    private void setGender(String token, String gender) throws Exception {
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", bearer(token))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("gender", gender))))
                .andExpect(status().isOk());
    }

    private String createWomenOnlyRide(String driverToken) throws Exception {
        Map<String, Object> ride = new LinkedHashMap<>();
        ride.put("origin", "Seattle");
        ride.put("destination", "Portland");
        ride.put("departureTime", OffsetDateTime.now(ZoneOffset.UTC).plusDays(2).toString());
        ride.put("availableSeats", 2);
        ride.put("pricePerSeat", new BigDecimal("20.00"));
        ride.put("womenOnly", true);
        String response = mockMvc.perform(post("/api/rides")
                        .header("Authorization", bearer(driverToken))
                        .contentType(APPLICATION_JSON)
                        .content(json(ride)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    private boolean searchContains(String viewerToken, String rideId) throws Exception {
        var request = get("/api/rides");
        if (viewerToken != null) {
            request = request.header("Authorization", bearer(viewerToken));
        }
        String body = mockMvc.perform(request).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        var content = objectMapper.readTree(body).get("content");
        for (var node : content) {
            if (rideId.equals(node.get("id").asText())) {
                return true;
            }
        }
        return false;
    }

    @Test
    void womenOnlyRideIsHiddenFromMaleViewersAndCannotBeBooked() throws Exception {
        String femaleDriver = register("Wanda Driver", "wanda-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.DRIVER);
        setGender(femaleDriver, "female");
        String rideId = createWomenOnlyRide(femaleDriver);

        String maleViewer = register("Mark Passenger", "mark-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.PASSENGER);
        assertFalse(searchContains(maleViewer, rideId), "A male viewer must not see a women-only ride");

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", bearer(maleViewer))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isForbidden());

        String femaleViewer = register("Fiona Passenger", "fiona-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.PASSENGER);
        setGender(femaleViewer, "female");
        assertTrue(searchContains(femaleViewer, rideId), "A female viewer must see a women-only ride");

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", bearer(femaleViewer))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isOk());
    }
}
