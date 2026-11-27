package com.enroute.admin.dto;

import com.enroute.admin.AuditLog;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Wire representation of an audit log entry. */
public record AuditLogDto(
        UUID id,
        UUID actorId,
        String action,
        String targetType,
        String targetId,
        String detail,
        OffsetDateTime createdAt) {

    public static AuditLogDto from(AuditLog log) {
        return new AuditLogDto(
                log.getId(),
                log.getActorId(),
                log.getAction(),
                log.getTargetType(),
                log.getTargetId(),
                log.getDetail(),
                log.getCreatedAt());
    }
}
