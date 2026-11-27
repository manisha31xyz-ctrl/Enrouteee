package com.enroute.tracking.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * A temporary, unguessable link that lets an authorized family member follow a ride
 * without an account. Only the hash of {@code token} is stored server-side.
 */
public record ShareLinkDto(
        UUID rideId,
        String token,
        String url,
        OffsetDateTime expiresAt) {
}
