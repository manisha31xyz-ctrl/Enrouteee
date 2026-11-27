package com.enroute.safety.dto;

import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * SOS trigger payload. All fields are optional: {@code rideId} is resolved from the
 * caller's active rides when omitted, and the coordinates (when supplied) are used to
 * enrich the emergency notification.
 */
public record SosRequest(
        UUID rideId,
        @Size(max = 500) String message,
        Double latitude,
        Double longitude) {
}
