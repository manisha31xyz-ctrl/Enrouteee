package com.enroute.verification.dto;

import com.enroute.verification.VerificationHistory;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Auditable verification history entry. */
public record VerificationHistoryDto(
        UUID id,
        String status,
        String note,
        UUID actorId,
        OffsetDateTime createdAt) {

    public static VerificationHistoryDto from(VerificationHistory entry) {
        return new VerificationHistoryDto(
                entry.getId(),
                entry.getStatus().name(),
                entry.getNote(),
                entry.getActorId(),
                entry.getCreatedAt());
    }
}
