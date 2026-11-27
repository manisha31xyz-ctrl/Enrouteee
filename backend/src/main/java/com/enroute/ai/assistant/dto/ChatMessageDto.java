package com.enroute.ai.assistant.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** A persisted chat message. */
public record ChatMessageDto(
        UUID id,
        String role,
        String content,
        String source,
        OffsetDateTime createdAt) {
}
