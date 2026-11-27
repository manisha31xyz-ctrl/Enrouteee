package com.enroute.pricing.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/** Inputs for a transparent price estimate. */
public record PriceEstimateRequest(
        @NotNull @DecimalMin("0.1") Double distanceMiles,
        @Min(0) Integer durationMinutes,
        @Min(0) Integer seatsAvailable,
        @Min(1) Integer totalSeats,
        boolean womenOnly,
        @DecimalMin("0.5") @DecimalMax("2.0") Double trafficFactor,
        UUID rideId) {
}
