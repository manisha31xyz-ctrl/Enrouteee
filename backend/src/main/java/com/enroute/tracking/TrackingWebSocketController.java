package com.enroute.tracking;

import com.enroute.tracking.dto.LocationUpdateRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;
import java.util.UUID;

/**
 * STOMP entry point for high-frequency driver location streaming.
 *
 * <p>Drivers publish to {@code /app/ride/{rideId}/location}; the service validates
 * ownership, coordinates, timestamps and the per-ride rate limit, persists the update and
 * broadcasts it to {@code /topic/ride/{rideId}} (subscription to which is itself
 * authorized). Failures are routed back to the caller on {@code /user/queue/errors}
 * instead of failing silently.
 */
@Controller
public class TrackingWebSocketController {

    private static final Logger log = LoggerFactory.getLogger(TrackingWebSocketController.class);

    private final TrackingService trackingService;
    private final SimpMessagingTemplate messaging;

    public TrackingWebSocketController(TrackingService trackingService, SimpMessagingTemplate messaging) {
        this.trackingService = trackingService;
        this.messaging = messaging;
    }

    @MessageMapping("/ride/{rideId}/location")
    public void location(@DestinationVariable UUID rideId, LocationUpdateRequest request, Principal principal) {
        if (principal == null || request == null) {
            return;
        }
        try {
            trackingService.recordDriverLocation(UUID.fromString(principal.getName()), rideId, request);
        } catch (RuntimeException ex) {
            log.debug("Rejected WebSocket location update for ride {}: {}", rideId, ex.getMessage());
            messaging.convertAndSendToUser(principal.getName(), "/queue/errors",
                    Map.of("rideId", rideId.toString(), "error", ex.getMessage() == null ? "Invalid update" : ex.getMessage()));
        }
    }
}
