package com.enroute.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Payload for submitting a rating and review after a completed ride. */
public record CreateReviewRequest(
        @NotNull UUID rideId,
        @NotNull UUID targetUserId,
        @Min(1) @Max(5) int rating,
        @Size(max = 2000) String comment) {
}
