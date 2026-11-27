package com.enroute.tracking;

import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Authorizes STOMP {@code SUBSCRIBE} frames. A simple broker would otherwise let any
 * connected client listen to {@code /topic/ride/{id}} for every ride, so ride topics are
 * gated to the ride's driver and booked passengers.
 */
@Component
public class TrackingSubscriptionAuthorizer {

    static final String RIDE_TOPIC_PREFIX = "/topic/ride/";

    private final TrackingService trackingService;

    public TrackingSubscriptionAuthorizer(TrackingService trackingService) {
        this.trackingService = trackingService;
    }

    public boolean canSubscribe(String userId, String destination) {
        if (destination == null || !destination.startsWith(RIDE_TOPIC_PREFIX)) {
            // Non-ride destinations (e.g. per-user queues) are handled by the broker.
            return true;
        }
        String rest = destination.substring(RIDE_TOPIC_PREFIX.length());
        int slash = rest.indexOf('/');
        String idPart = slash >= 0 ? rest.substring(0, slash) : rest;
        try {
            return trackingService.isParticipant(UUID.fromString(userId), UUID.fromString(idPart));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
