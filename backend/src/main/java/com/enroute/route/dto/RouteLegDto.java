package com.enroute.route.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/** A single ride leg inside a multi-hop recommended route. */
public record RouteLegDto(
        UUID rideId,
        UUID driverId,
        String origin,
        String destination,
        OffsetDateTime departureTime,
        OffsetDateTime arrivalTime,
        Integer durationMinutes,
        Double distanceMiles,
        BigDecimal price,
        BigDecimal reliabilityScore,
        String reliabilityCategory,
        String trafficSource,
        Double feedbackRating) {
}
