package com.enroute.ai.assistant.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Lightweight conversation listing entry. */
public record ConversationSummaryDto(
        UUID id,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        long messageCount,
        String lastMessage) {
}
