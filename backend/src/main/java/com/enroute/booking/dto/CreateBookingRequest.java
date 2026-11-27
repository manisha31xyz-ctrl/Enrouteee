package com.enroute.booking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Payload for creating a seat booking on a ride. */
public record CreateBookingRequest(
        @NotNull UUID rideId,
        @Min(1) @Max(8) int seats,
        @Size(max = 500) String notes,
        @Size(max = 40) String paymentMethod) {
}
