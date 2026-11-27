package com.enroute.tracking.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** A single GPS position of a driver on a ride. */
public record LocationDto(
        UUID rideId,
        UUID driverId,
        double lat,
        double lng,
        OffsetDateTime recordedAt,
        boolean stale) {
}
