package com.enroute.ai.reliability.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Explainable driver reliability score. */
public record ReliabilityDto(
        UUID driverId,
        BigDecimal score,
        String category,
        int sampleSize,
        List<String> factors,
        String method,
        String explanation) {
}
