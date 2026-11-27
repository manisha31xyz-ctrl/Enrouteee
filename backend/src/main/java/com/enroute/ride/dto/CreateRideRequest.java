package com.enroute.ride.dto;

import com.enroute.common.domain.Enums.LuggageSize;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Payload for creating or updating a ride. All fields except the core route/schedule
 * are optional; booleans default to {@code false} when omitted.
 */
public record CreateRideRequest(
        @NotBlank @Size(max = 120) String origin,
        @NotBlank @Size(max = 120) String destination,
        @Size(max = 255) String pickupPoint,
        @Size(max = 255) String dropoffPoint,
        @NotNull OffsetDateTime departureTime,
        OffsetDateTime arrivalTime,
        @Min(1) @Max(8) int availableSeats,
        @NotNull @Min(0) BigDecimal pricePerSeat,
        @Size(max = 1000) String routeNotes,
        @Size(max = 40) String vehicleType,
        boolean instantBook,
        boolean smokingAllowed,
        boolean petsAllowed,
        boolean womenOnly,
        LuggageSize luggageSize,
        UUID vehicleId,
        Double originLat,
        Double originLng,
        Double destLat,
        Double destLng) {
}
