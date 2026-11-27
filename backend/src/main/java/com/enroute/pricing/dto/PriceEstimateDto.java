package com.enroute.pricing.dto;

import java.math.BigDecimal;

/** Transparent, itemised price suggestion. */
public record PriceEstimateDto(
        BigDecimal basePrice,
        BigDecimal demandAdjust,
        BigDecimal routeAdjust,
        BigDecimal finalPrice,
        String currency,
        String explanation,
        String dataQuality) {
}
