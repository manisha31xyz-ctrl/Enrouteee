package com.enroute.ai.assistant.dto;

import java.util.Map;

/**
 * Result of a single authorized backend tool invocation. {@code data} always contains
 * values produced by real services — never fabricated by the LLM.
 */
public record ToolResultDto(
        String tool,
        String status,
        String summary,
        Map<String, Object> data) {
}
