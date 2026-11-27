package com.enroute.ai.assistant.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Full conversation with its message history. */
public record ConversationDetailDto(
        UUID id,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        List<ChatMessageDto> messages) {
}
