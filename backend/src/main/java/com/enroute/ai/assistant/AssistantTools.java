package com.enroute.ai.assistant;

import com.enroute.ai.assistant.dto.ToolResultDto;
import com.enroute.ai.reliability.ReliabilityService;
import com.enroute.ai.reliability.dto.ReliabilityDto;
import com.enroute.booking.BookingService;
import com.enroute.booking.dto.BookingDto;
import com.enroute.common.exception.ApiException;
import com.enroute.config.AppProperties;
import com.enroute.pricing.PricingService;
import com.enroute.pricing.dto.PriceEstimateDto;
import com.enroute.pricing.dto.PriceEstimateRequest;
import com.enroute.ride.RideService;
import com.enroute.ride.dto.RideDto;
import com.enroute.route.RouteService;
import com.enroute.route.dto.RouteOptionDto;
import com.enroute.route.dto.RoutePlanRequest;
import com.enroute.route.dto.RoutePlanResponse;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The assistant's controlled tool surface.
 *
 * <p>Every method delegates to an existing, authorized backend service. The assistant
 * (and therefore the LLM) never touches the database directly and cannot bypass domain
 * rules such as seat limits, ownership checks or verification requirements.
 */
@Service
public class AssistantTools {

    private final RideService rides;
    private final RouteService routeService;
    private final ReliabilityService reliability;
    private final PricingService pricing;
    private final BookingService bookings;
    private final AppProperties properties;

    public AssistantTools(RideService rides,
                          RouteService routeService,
                          ReliabilityService reliability,
                          PricingService pricing,
                          BookingService bookings,
                          AppProperties properties) {
        this.rides = rides;
        this.routeService = routeService;
        this.reliability = reliability;
        this.pricing = pricing;
        this.bookings = bookings;
        this.properties = properties;
    }

    public ToolResultDto searchRides(UUID viewerId, String origin, String destination, LocalDate date, Integer seats,
                                     OffsetDateTime departureAfter, int limit) {
        Page<RideDto> page = rides.search(origin, destination, date, seats, null, null, "departureTime",
                0, Math.max(1, Math.min(limit, 10)), viewerId);
        List<Map<String, Object>> items = new ArrayList<>();
        for (RideDto ride : page.getContent()) {
            if (departureAfter != null && ride.departureTime() != null
                    && ride.departureTime().isBefore(departureAfter)) {
                continue;
            }
            items.add(rideSummary(ride));
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("count", items.size());
        data.put("rides", items);
        return new ToolResultDto("searchRides", items.isEmpty() ? "NO_RESULTS" : "OK",
                items.size() + " matching ride(s) found", data);
    }

    public ToolResultDto getRideDetails(UUID rideId) {
        RideDto ride = rides.get(rideId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("ride", rideSummary(ride));
        data.put("pickupPoint", ride.pickupPoint());
        data.put("dropoffPoint", ride.dropoffPoint());
        data.put("routeNotes", ride.routeNotes());
        data.put("distanceMiles", ride.distanceMiles());
        data.put("durationMinutes", ride.durationMinutes());
        data.put("totalSeats", ride.totalSeats());
        data.put("instantBook", ride.preferences() != null && ride.preferences().instantBook());
        return new ToolResultDto("getRideDetails", "OK",
                "Details for ride " + ride.origin() + " → " + ride.destination(), data);
    }

    public ToolResultDto compareRoutes(String origin, String destination, OffsetDateTime departureAfter) {
        RoutePlanResponse plan = routeService.plan(new RoutePlanRequest(origin, destination, departureAfter, 3));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("recommended", plan.recommended() == null ? null : routeSummary(plan.recommended()));
        List<Map<String, Object>> alternatives = new ArrayList<>();
        for (RouteOptionDto option : plan.alternatives()) {
            alternatives.add(routeSummary(option));
        }
        data.put("alternatives", alternatives);
        data.put("dataQuality", plan.dataQuality());
        String summary = plan.recommended() == null
                ? plan.explanation()
                : "Recommended route " + origin + " → " + destination + " (" + alternatives.size() + " alternative(s))";
        return new ToolResultDto("compareRoutes", plan.recommended() == null ? "NO_RESULTS" : "OK", summary, data);
    }

    public ToolResultDto getDriverReliability(UUID driverId) {
        ReliabilityDto dto = reliability.peek(driverId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("driverId", dto.driverId());
        data.put("score", dto.score());
        data.put("category", dto.category());
        data.put("sampleSize", dto.sampleSize());
        data.put("factors", dto.factors());
        data.put("method", dto.method());
        data.put("explanation", dto.explanation());
        return new ToolResultDto("getDriverReliability", "OK",
                "Reliability score " + dto.score() + " (" + dto.category() + ")", data);
    }

    public ToolResultDto calculateRidePrice(Double distanceMiles, Integer durationMinutes, Integer seatsAvailable,
                                            Integer totalSeats, boolean womenOnly, UUID rideId) {
        PriceEstimateDto estimate;
        if (rideId != null) {
            estimate = pricing.suggestForRide(rideId);
        } else {
            estimate = pricing.estimate(new PriceEstimateRequest(distanceMiles, durationMinutes,
                    seatsAvailable, totalSeats, womenOnly, null, null));
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("basePrice", estimate.basePrice());
        data.put("demandAdjust", estimate.demandAdjust());
        data.put("routeAdjust", estimate.routeAdjust());
        data.put("finalPrice", estimate.finalPrice());
        data.put("currency", estimate.currency());
        data.put("explanation", estimate.explanation());
        data.put("dataQuality", estimate.dataQuality());
        return new ToolResultDto("calculateRidePrice", "OK",
                "Suggested price " + estimate.currency() + " " + estimate.finalPrice(), data);
    }

    public ToolResultDto getBookingStatus(UUID userId, UUID bookingId) {
        BookingDto booking = bookings.get(userId, bookingId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("bookingId", booking.id());
        data.put("status", booking.status());
        data.put("seatsBooked", booking.seatsBooked());
        data.put("totalPrice", booking.totalPrice());
        data.put("paymentMethod", booking.paymentMethod());
        data.put("rideId", booking.rideId());
        if (booking.ride() != null) {
            data.put("ride", rideSummary(booking.ride()));
        }
        return new ToolResultDto("getBookingStatus", "OK",
                "Booking " + booking.id() + " is " + booking.status(), data);
    }

    public ToolResultDto getCancellationPolicy() {
        AppProperties.Cancellation policy = properties.getCancellation();
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("freeCancellationWindowHours", policy.getFreeWindowHours());
        data.put("latePassengerCompensationPercent", policy.getLatePassengerPercent());
        data.put("driverCancellationCompensationPercent", policy.getDriverCancelPercent());
        data.put("note", "Compensation is recorded for the platform ledger. Unless a payment provider is "
                + "configured, no money is transferred automatically.");
        return new ToolResultDto("getCancellationPolicy", "OK",
                "Free cancellation up to " + policy.getFreeWindowHours() + " hours before departure", data);
    }

    private Map<String, Object> rideSummary(RideDto ride) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("rideId", ride.id());
        map.put("origin", ride.origin());
        map.put("destination", ride.destination());
        map.put("departureTime", ride.departureTime());
        map.put("pricePerSeat", ride.pricePerSeat());
        map.put("availableSeats", ride.availableSeats());
        map.put("vehicleType", ride.vehicleType());
        map.put("driverName", ride.driver() != null ? ride.driver().fullName() : null);
        map.put("driverRating", ride.driver() != null ? ride.driver().rating() : null);
        return map;
    }

    private Map<String, Object> routeSummary(RouteOptionDto option) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("score", option.score());
        map.put("totalDistanceMiles", option.totalDistanceMiles());
        map.put("totalDurationMinutes", option.totalDurationMinutes());
        map.put("totalPrice", option.totalPrice());
        map.put("trafficLevel", option.trafficLevel());
        map.put("trafficInfo", option.trafficInfo());
        map.put("algorithm", option.algorithm());
        map.put("legs", option.legs());
        return map;
    }

    /** Convenience wrapper so the service can degrade gracefully if a tool rejects the request. */
    public ToolResultDto failed(String tool, ApiException ex) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("reason", ex.getMessage());
        return new ToolResultDto(tool, "NOT_AUTHORIZED_OR_NOT_FOUND", ex.getMessage(), data);
    }
}
