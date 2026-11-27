package com.enroute.ride.dto;

import java.math.BigDecimal;

/** Aggregated route summary for the landing page. */
public record PopularRouteDto(String origin, String destination, BigDecimal startingPrice, long activeCount) {
}
