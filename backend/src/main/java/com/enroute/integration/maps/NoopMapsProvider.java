package com.enroute.integration.maps;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Default provider used when no routing service is configured. It never invents
 * data — every lookup returns empty so callers deliberately fall back to their own
 * offline estimation.
 */
@Component
@ConditionalOnProperty(name = "enroute.maps.provider", havingValue = "none", matchIfMissing = true)
public class NoopMapsProvider implements MapsProvider {

    @Override
    public String providerName() {
        return "none";
    }

    @Override
    public boolean available() {
        return false;
    }

    @Override
    public Optional<RouteEstimate> route(GeoPoint from, GeoPoint to) {
        return Optional.empty();
    }

    @Override
    public Optional<GeoPoint> geocode(String query) {
        return Optional.empty();
    }

    @Override
    public Optional<String> reverseGeocode(GeoPoint point) {
        return Optional.empty();
    }
}
