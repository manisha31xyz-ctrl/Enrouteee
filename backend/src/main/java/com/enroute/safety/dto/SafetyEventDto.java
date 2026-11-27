package com.enroute.safety.dto;

import com.enroute.safety.SafetyEvent;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Audit view of a recorded safety event (SOS / incident report). */
public record SafetyEventDto(
        UUID id,
        UUID rideId,
        String type,
        String note,
        String trackingPath,
        String notifyStatus,
        OffsetDateTime createdAt) {

    public static SafetyEventDto from(SafetyEvent event) {
        return new SafetyEventDto(
                event.getId(),
                event.getRideId(),
                event.getType(),
                event.getNote(),
                event.getTrackingPath(),
                event.getNotifyStatus(),
                event.getCreatedAt());
    }
}
