package com.enroute.route.dto;

import java.time.OffsetDateTime;
import java.util.List;

/** Recommendation for a journey: the best route plus ranked alternatives. */
public record RoutePlanResponse(
        String origin,
        String destination,
        RouteOptionDto recommended,
        List<RouteOptionDto> alternatives,
        String dataQuality,
        String explanation,
        OffsetDateTime generatedAt) {
}
