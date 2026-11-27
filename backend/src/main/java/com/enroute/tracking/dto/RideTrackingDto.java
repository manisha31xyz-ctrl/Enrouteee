package com.enroute.tracking.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Live tracking state of a ride for an authorized participant (driver or booked passenger).
 *
 * @param pickupStatus   PENDING / IN_PROGRESS / COMPLETED / CANCELLED
 * @param dropoffStatus  PENDING / IN_PROGRESS / COMPLETED / CANCELLED
 * @param etaTarget      "PICKUP" or "DROPOFF" (what the ETA refers to), or null when unknown
 * @param etaBasis       how the ETA was produced (offline estimate vs configured routing provider)
 */
public record RideTrackingDto(
        UUID rideId,
        String rideStatus,
        String pickupStatus,
        String dropoffStatus,
        LocationDto latestLocation,
        Integer etaMinutes,
        String etaTarget,
        String etaBasis,
        OffsetDateTime updatedAt,
        boolean sharingActive) {
}
