package com.enroute.tracking.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Public-safe view served through a temporary share link. Deliberately omits any
 * personal details (names, contact info, exact user ids) — only the coarse route,
 * live position and ETA are disclosed.
 */
public record SharedTrackingDto(
        UUID rideId,
        String origin,
        String destination,
        String rideStatus,
        LocationDto latestLocation,
        Integer etaMinutes,
        String etaBasis,
        OffsetDateTime updatedAt) {
}
