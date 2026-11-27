package com.enroute.ride.dto;

import com.enroute.booking.dto.BookingDto;
import com.enroute.user.UserDto;
import com.enroute.user.VehicleDto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Wire representation of a ride (matches the frontend {@code RideDto}). */
public record RideDto(
        UUID id,
        String origin,
        String destination,
        String pickupPoint,
        String dropoffPoint,
        OffsetDateTime departureTime,
        OffsetDateTime arrivalTime,
        Integer durationMinutes,
        Double distanceMiles,
        int availableSeats,
        int totalSeats,
        BigDecimal pricePerSeat,
        String routeNotes,
        String vehicleType,
        int seatsAvailable,
        String status,
        RidePreferencesDto preferences,
        UserDto driver,
        VehicleDto vehicle,
        List<BookingDto> bookings) {
}
