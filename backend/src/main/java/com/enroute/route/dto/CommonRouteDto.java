package com.enroute.route.dto;

import java.math.BigDecimal;

/** Aggregated statistics for a frequently travelled origin → destination pair. */
public record CommonRouteDto(
        String origin,
        String destination,
        long activeRideCount,
        BigDecimal startingPrice,
        Double averageDistanceMiles) {
}
