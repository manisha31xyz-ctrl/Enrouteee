package com.enroute.integration.maps;

import java.util.Optional;

/**
 * Abstraction over map / routing providers (OSRM, Google Maps, ...). Implementations
 * report {@link #available()} so callers can fall back to offline great-circle maths
 * rather than silently fabricating provider data.
 */
public interface MapsProvider {

    String providerName();

    boolean available();

    Optional<RouteEstimate> route(GeoPoint from, GeoPoint to);

    Optional<GeoPoint> geocode(String query);

    Optional<String> reverseGeocode(GeoPoint point);
}
