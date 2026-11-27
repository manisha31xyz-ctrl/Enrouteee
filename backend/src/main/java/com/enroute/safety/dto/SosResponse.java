package com.enroute.safety.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Result of an SOS trigger. {@code recipientStatuses} contains the real, per-recipient
 * delivery outcome (never a fabricated "delivered" claim).
 */
public record SosResponse(
        UUID eventId,
        UUID rideId,
        String type,
        String trackingPath,
        List<RecipientStatus> recipientStatuses,
        OffsetDateTime createdAt) {
}
