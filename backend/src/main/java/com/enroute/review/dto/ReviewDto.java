package com.enroute.review.dto;

import com.enroute.user.UserDto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Wire representation of a review (matches the frontend {@code ReviewDto}). */
public record ReviewDto(
        UUID id,
        UUID rideId,
        UUID bookingId,
        UUID targetUserId,
        UserDto author,
        int rating,
        String comment,
        String visibility,
        OffsetDateTime createdAt) {
}
