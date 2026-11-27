package com.enroute.route.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.time.OffsetDateTime;

/** Request for an optimised route plan between two locations. */
public record RoutePlanRequest(
        @NotBlank(message = "Origin is required") String origin,
        @NotBlank(message = "Destination is required") String destination,
        OffsetDateTime departureAfter,
        @Positive Integer maxAlternatives) {
}
