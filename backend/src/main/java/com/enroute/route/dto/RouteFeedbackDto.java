package com.enroute.route.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Submitted route feedback. */
public record RouteFeedbackDto(
        UUID id,
        UUID rideId,
        UUID userId,
        int rating,
        String comment,
        OffsetDateTime createdAt) {
}
