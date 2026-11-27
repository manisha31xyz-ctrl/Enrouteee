package com.enroute.booking.dto;

import com.enroute.ride.dto.RideDto;
import com.enroute.user.UserDto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/** Wire representation of a booking (matches the frontend {@code BookingDto}). */
public record BookingDto(
        UUID id,
        UUID rideId,
        RideDto ride,
        UserDto passenger,
        int seatsBooked,
        BigDecimal totalPrice,
        String notes,
        String paymentMethod,
        String status,
        boolean hasReviewed,
        OffsetDateTime createdAt) {
}
