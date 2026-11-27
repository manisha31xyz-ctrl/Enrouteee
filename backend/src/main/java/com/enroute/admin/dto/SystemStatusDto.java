package com.enroute.admin.dto;

import java.util.Map;

/**
 * Real runtime/JVM status plus which optional external providers are configured.
 * Provider values are derived purely from configuration flags — they do not perform
 * outbound calls.
 */
public record SystemStatusDto(
        long uptimeSeconds,
        long memoryUsedMb,
        long memoryMaxMb,
        int availableProcessors,
        String javaVersion,
        Map<String, Boolean> providersConfigured) {
}
