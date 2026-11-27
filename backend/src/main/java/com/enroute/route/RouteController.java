package com.enroute.route;

import com.enroute.route.dto.CommonRouteDto;
import com.enroute.route.dto.RouteFeedbackDto;
import com.enroute.route.dto.RouteFeedbackRequest;
import com.enroute.route.dto.RouteHotspotDto;
import com.enroute.route.dto.RoutePlanRequest;
import com.enroute.route.dto.RoutePlanResponse;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/routes")
@Tag(name = "Routes", description = "Route optimization, common-route detection and route feedback")
public class RouteController {

    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    @PostMapping("/plan")
    @Operation(summary = "Recommend a route (with alternatives) between two locations")
    public RoutePlanResponse plan(@Valid @RequestBody RoutePlanRequest request) {
        return routeService.plan(request);
    }

    @GetMapping("/common")
    @Operation(summary = "Detect the most common origin → destination routes")
    public List<CommonRouteDto> commonRoutes(@RequestParam(defaultValue = "10") int limit) {
        return routeService.commonRoutes(limit);
    }

    @GetMapping("/hotspots")
    @Operation(summary = "Detect geographic pickup hotspots using DBSCAN clustering")
    public List<RouteHotspotDto> hotspots(@RequestParam(defaultValue = "10") int limit) {
        return routeService.hotspots(limit);
    }

    @PostMapping("/feedback")
    @Operation(summary = "Submit feedback about a ride's route")
    public RouteFeedbackDto submitFeedback(@Valid @RequestBody RouteFeedbackRequest request) {
        return routeService.submitFeedback(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/rides/{rideId}/feedback")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List route feedback submitted for a ride")
    public List<RouteFeedbackDto> feedbackForRide(@PathVariable UUID rideId) {
        return routeService.feedbackForRide(rideId);
    }
}
