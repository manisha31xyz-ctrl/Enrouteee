package com.enroute.ai.assistant.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Structured assistant reply. */
public record ChatResponse(
        UUID conversationId,
        String reply,
        String intent,
        String source,
        List<String> missingFields,
        boolean requiresConfirmation,
        List<ToolResultDto> toolResults,
        OffsetDateTime createdAt) {
}
