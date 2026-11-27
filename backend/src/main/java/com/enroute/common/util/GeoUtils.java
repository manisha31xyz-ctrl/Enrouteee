package com.enroute.common.util;

/**
 * Small geospatial helpers (great-circle maths on the WGS-84 sphere).
 * Used as an offline fallback when no routing provider is configured.
 */
public final class GeoUtils {

    private static final double EARTH_RADIUS_MILES = 3958.7613;

    private GeoUtils() {
    }

    /** Haversine distance in miles between two lat/lng points. */
    public static double haversineMiles(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_MILES * c;
    }

    public static boolean isValidLatitude(Double lat) {
        return lat != null && lat >= -90.0 && lat <= 90.0;
    }

    public static boolean isValidLongitude(Double lng) {
        return lng != null && lng >= -180.0 && lng <= 180.0;
    }
}
