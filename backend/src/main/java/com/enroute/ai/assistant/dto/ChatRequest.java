package com.enroute.ai.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** A user message to the travel assistant, optionally continuing an existing conversation. */
public record ChatRequest(
        @NotBlank(message = "Message is required")
        @Size(max = 2000, message = "Message is too long") String message,
        UUID conversationId) {
}
