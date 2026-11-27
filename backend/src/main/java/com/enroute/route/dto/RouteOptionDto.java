package com.enroute.route.dto;

import java.math.BigDecimal;
import java.util.List;

/** A complete candidate route (recommended or alternative) with its explainable score. */
public record RouteOptionDto(
        List<RouteLegDto> legs,
        double totalDistanceMiles,
        int totalDurationMinutes,
        BigDecimal totalPrice,
        double score,
        String scoreBreakdown,
        boolean recommended,
        String trafficLevel,
        String trafficInfo,
        String algorithm) {
}
