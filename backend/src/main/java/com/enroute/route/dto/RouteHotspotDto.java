package com.enroute.route.dto;

import java.util.List;

/**
 * A geographic hotspot discovered by DBSCAN clustering of ride pickup points.
 * {@code label} is a human-readable hint taken from the most common location name
 * inside the cluster.
 */
public record RouteHotspotDto(
        String label,
        double centroidLat,
        double centroidLng,
        int rideCount,
        List<String> memberLocations) {
}
