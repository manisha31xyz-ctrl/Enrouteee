package com.enroute.admin.dto;

import com.enroute.config.AppProperties;

/** The currently effective pricing configuration (read from {@code enroute.pricing.*}). */
public record PricingConfigDto(
        double perMile,
        double perMinute,
        double fuelPerMile,
        double minPrice,
        double maxPrice,
        double maxMultiplier,
        double minMultiplier) {

    public static PricingConfigDto from(AppProperties.Pricing pricing) {
        return new PricingConfigDto(
                pricing.getPerMile(),
                pricing.getPerMinute(),
                pricing.getFuelPerMile(),
                pricing.getMinPrice(),
                pricing.getMaxPrice(),
                pricing.getMaxMultiplier(),
                pricing.getMinMultiplier());
    }
}
