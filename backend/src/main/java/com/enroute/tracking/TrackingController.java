package com.enroute.tracking;

import com.enroute.common.web.MessageResponse;
import com.enroute.security.SecurityUtils;
import com.enroute.tracking.dto.LocationDto;
import com.enroute.tracking.dto.LocationUpdateRequest;
import com.enroute.tracking.dto.RideTrackingDto;
import com.enroute.tracking.dto.ShareLinkDto;
import com.enroute.tracking.dto.SharedTrackingDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/tracking")
@Tag(name = "Tracking", description = "Driver GPS updates, live ride tracking and temporary share links")
public class TrackingController {

    private final TrackingService trackingService;

    public TrackingController(TrackingService trackingService) {
        this.trackingService = trackingService;
    }

    @PostMapping("/rides/{rideId}/location")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Publish a driver GPS location (also broadcast over WebSocket /topic/ride/{rideId})")
    public LocationDto postLocation(@PathVariable UUID rideId,
                                    @Valid @RequestBody LocationUpdateRequest request) {
        return trackingService.recordDriverLocation(SecurityUtils.requireUserId(), rideId, request);
    }

    @GetMapping("/rides/{rideId}")
    @Operation(summary = "Live tracking state for the driver or a booked passenger")
    public RideTrackingDto tracking(@PathVariable UUID rideId) {
        return trackingService.participantTracking(SecurityUtils.requireUserId(), rideId);
    }

    @PostMapping("/rides/{rideId}/start")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Mark a ride as in progress (driver picks up passengers)")
    public RideTrackingDto start(@PathVariable UUID rideId) {
        return trackingService.startRide(SecurityUtils.requireUserId(), rideId);
    }

    @PostMapping("/rides/{rideId}/complete")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Mark a ride as completed; live tracking and share links are revoked")
    public RideTrackingDto complete(@PathVariable UUID rideId) {
        return trackingService.completeRide(SecurityUtils.requireUserId(), rideId);
    }

    @PostMapping("/rides/{rideId}/share")
    @Operation(summary = "Create (or rotate) a temporary tracking link for the ride")
    public ShareLinkDto share(@PathVariable UUID rideId) {
        return trackingService.createShareLink(SecurityUtils.requireUserId(), rideId);
    }

    @DeleteMapping("/rides/{rideId}/share")
    @Operation(summary = "Revoke the temporary tracking link for the ride")
    public MessageResponse revoke(@PathVariable UUID rideId) {
        trackingService.revokeShare(SecurityUtils.requireUserId(), rideId);
        return MessageResponse.of("Live tracking link revoked");
    }

    @GetMapping("/share/{token}")
    @Operation(summary = "Public read-only view through a temporary tracking link (no account required)")
    public SharedTrackingDto shared(@PathVariable String token) {
        return trackingService.sharedView(token);
    }
}
