package com.enroute.pricing;

import com.enroute.common.exception.ApiException;
import com.enroute.common.util.GeoUtils;
import com.enroute.config.AppProperties;
import com.enroute.pricing.dto.PriceEstimateDto;
import com.enroute.pricing.dto.PriceEstimateRequest;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

/**
 * Transparent, explainable pricing. The suggested fare is derived purely from a
 * configurable formula (per-mile + per-minute + fuel), a demand adjustment based on
 * seat occupancy, and an optional route/traffic factor. Every component is returned
 * so drivers and passengers can see exactly how the number was produced.
 *
 * <p>No regression/forecasting model is used here: that only becomes appropriate once
 * sufficient labelled historical data exists, so this module deliberately stays with a
 * baseline formula that is honest about its inputs ({@code dataQuality}).
 */
@Service
public class PricingService {

    private static final double AVERAGE_MPH = 45.0;

    private final AppProperties properties;
    private final PricingHistoryRepository history;
    private final RideRepository rides;

    public PricingService(AppProperties properties, PricingHistoryRepository history, RideRepository rides) {
        this.properties = properties;
        this.history = history;
        this.rides = rides;
    }

    @Transactional
    public PriceEstimateDto estimate(PriceEstimateRequest request) {
        AppProperties.Pricing config = properties.getPricing();
        double distance = request.distanceMiles();
        int duration = request.durationMinutes() != null
                ? request.durationMinutes()
                : (int) Math.round(distance / AVERAGE_MPH * 60.0);

        double base = config.getPerMile() * distance + config.getPerMinute() * duration;

        double fillRatio = 0.0;
        if (request.totalSeats() != null && request.totalSeats() > 0 && request.seatsAvailable() != null) {
            fillRatio = Math.max(0.0, Math.min(1.0,
                    (request.totalSeats() - request.seatsAvailable()) / (double) request.totalSeats()));
        }
        double demandMultiplier = Math.min(1.5, 1.0 + 0.5 * fillRatio);
        double demandAdjust = base * (demandMultiplier - 1.0);

        double trafficFactor = request.trafficFactor() != null ? request.trafficFactor() : 1.0;
        trafficFactor = Math.max(0.8, Math.min(1.8, trafficFactor));
        double routeAdjust = base * (trafficFactor - 1.0);

        double subtotal = base + demandAdjust + routeAdjust;

        // Enforce the configured multiplier envelope relative to the base fare ...
        double floor = base * config.getMinMultiplier();
        double ceiling = base * config.getMaxMultiplier();
        double bounded = Math.max(floor, Math.min(ceiling, subtotal));
        // ... then the absolute platform limits.
        double finalPrice = Math.max(config.getMinPrice(), Math.min(config.getMaxPrice(), bounded));

        BigDecimal baseMoney = money(base);
        BigDecimal demandMoney = money(demandAdjust);
        BigDecimal routeMoney = money(routeAdjust);
        BigDecimal finalMoney = money(finalPrice);

        String explanation = String.format(
                "Base fare $%s = $%.2f/mile × %.1f mi + $%.2f/min × %d min. "
                        + "Demand adjustment $%s reflects %.0f%% seat occupancy. "
                        + "Route/traffic adjustment $%s (factor %.2f). "
                        + "Suggested fare $%s, bounded by platform limits $%.2f–$%.2f.",
                baseMoney, config.getPerMile(), distance, config.getPerMinute(), duration,
                demandMoney, fillRatio * 100, routeMoney, trafficFactor, finalMoney,
                config.getMinPrice(), config.getMaxPrice());

        persist(request.rideId(), baseMoney, demandMoney, routeMoney, finalMoney, explanation);

        return new PriceEstimateDto(baseMoney, demandMoney, routeMoney, finalMoney, "USD", explanation,
                "ESTIMATED_FROM_ROUTE_INPUTS");
    }

    @Transactional
    public PriceEstimateDto suggestForRide(UUID rideId) {
        Ride ride = rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
        Double distance = ride.getDistanceMiles();
        String dataQuality;
        if (distance == null && GeoUtils.isValidLatitude(ride.getOriginLat()) && GeoUtils.isValidLongitude(ride.getOriginLng())
                && GeoUtils.isValidLatitude(ride.getDestLat()) && GeoUtils.isValidLongitude(ride.getDestLng())) {
            distance = GeoUtils.haversineMiles(ride.getOriginLat(), ride.getOriginLng(),
                    ride.getDestLat(), ride.getDestLng());
            dataQuality = "ESTIMATED_FROM_COORDINATES";
        } else if (distance != null) {
            dataQuality = "FROM_RIDE_DISTANCE";
        } else {
            throw ApiException.badRequest(
                    "Add an origin/destination or distance to the ride before requesting a price suggestion");
        }
        PriceEstimateRequest request = new PriceEstimateRequest(
                Math.max(distance, 0.1),
                ride.getDurationMinutes(),
                ride.getAvailableSeats(),
                ride.getTotalSeats(),
                ride.isWomenOnly(),
                null,
                ride.getId());
        PriceEstimateDto estimate = estimate(request);
        return new PriceEstimateDto(estimate.basePrice(), estimate.demandAdjust(), estimate.routeAdjust(),
                estimate.finalPrice(), estimate.currency(), estimate.explanation(), dataQuality);
    }

    private void persist(UUID rideId, BigDecimal base, BigDecimal demand, BigDecimal route,
                         BigDecimal finalPrice, String explanation) {
        PricingHistory record = new PricingHistory();
        record.setRideId(rideId);
        record.setBasePrice(base);
        record.setDemandAdjust(demand);
        record.setRouteAdjust(route);
        record.setFinalPrice(finalPrice);
        record.setExplanation(explanation);
        record.setDataQuality("BASELINE_FORMULA");
        history.save(record);
    }

    private BigDecimal money(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }
}
