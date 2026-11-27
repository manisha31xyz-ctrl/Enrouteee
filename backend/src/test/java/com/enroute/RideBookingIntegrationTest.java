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

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RideBookingIntegrationTest extends ApiTestSupport {

    private Map<String, Object> ridePayload(int seats, boolean instantBook, boolean womenOnly) {
        Map<String, Object> ride = new LinkedHashMap<>();
        ride.put("origin", "San Francisco");
        ride.put("destination", "Los Angeles");
        ride.put("departureTime", OffsetDateTime.now(ZoneOffset.UTC).plusDays(1).toString());
        ride.put("availableSeats", seats);
        ride.put("pricePerSeat", new BigDecimal("25.00"));
        ride.put("instantBook", instantBook);
        ride.put("smokingAllowed", false);
        ride.put("petsAllowed", false);
        ride.put("womenOnly", womenOnly);
        return ride;
    }

    private String createRide(String driverToken, Map<String, Object> payload) throws Exception {
        String response = mockMvc.perform(post("/api/rides")
                        .header("Authorization", bearer(driverToken))
                        .contentType(APPLICATION_JSON)
                        .content(json(payload)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    @Test
    void passengerCanBookAndSeatIntegrityIsEnforced() throws Exception {
        String driverToken = register("Dana Driver", "dana-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.DRIVER);
        String rideId = createRide(driverToken, ridePayload(2, true, false));

        mockMvc.perform(get("/api/rides"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        String firstPassenger = register("Pat One", "pat1-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.PASSENGER);
        String bookingId = objectMapper.readTree(
                        mockMvc.perform(post("/api/bookings")
                                        .header("Authorization", bearer(firstPassenger))
                                        .contentType(APPLICATION_JSON)
                                        .content(json(Map.of("rideId", rideId, "seats", 2, "paymentMethod", "CARD"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                                .andExpect(jsonPath("$.totalPrice").value(50.0))
                                .andReturn().getResponse().getContentAsString())
                .get("id").asText();

        // The ride is now full: a second passenger cannot over-book it.
        String secondPassenger = register("Pat Two", "pat2-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.PASSENGER);
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", bearer(secondPassenger))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isConflict());

        // Cancelling restores the released seats.
        mockMvc.perform(patch("/api/bookings/" + bookingId + "/cancel")
                        .header("Authorization", bearer(firstPassenger)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/rides/" + rideId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableSeats").value(2));
    }

    @Test
    void driverCannotBookOwnRide() throws Exception {
        String driverToken = register("Dana Driver", "dana2-" + UUID.randomUUID() + "@example.com",
                "password123", UserRole.DRIVER);
        String rideId = createRide(driverToken, ridePayload(3, true, false));

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", bearer(driverToken))
                        .contentType(APPLICATION_JSON)
                        .content(json(Map.of("rideId", rideId, "seats", 1))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void anonymousCannotPublishRide() throws Exception {
        mockMvc.perform(post("/api/rides").contentType(APPLICATION_JSON)
                        .content(json(ridePayload(3, false, false))))
                .andExpect(status().isUnauthorized());
    }
}
