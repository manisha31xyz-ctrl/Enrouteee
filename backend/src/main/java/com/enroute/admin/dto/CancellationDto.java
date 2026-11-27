package com.enroute.admin.dto;

import com.enroute.cancellation.Cancellation;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Administrative view of a recorded cancellation, including its dispute status. */
public record CancellationDto(
        UUID id,
        UUID rideId,
        UUID bookingId,
        UUID actorId,
        String actorRole,
        String reason,
        Integer minutesBefore,
        String policyCode,
        String explanation,
        boolean disputed,
        OffsetDateTime createdAt) {

    public static CancellationDto from(Cancellation cancellation) {
        if (cancellation == null) {
            return null;
        }
        return new CancellationDto(
                cancellation.getId(),
                cancellation.getRideId(),
                cancellation.getBookingId(),
                cancellation.getActorId(),
                cancellation.getActorRole(),
                cancellation.getReason(),
                cancellation.getMinutesBefore(),
                cancellation.getPolicyCode(),
                cancellation.getExplanation(),
                cancellation.isDisputed(),
                cancellation.getCreatedAt());
    }
}
