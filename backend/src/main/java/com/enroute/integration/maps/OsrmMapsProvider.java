package com.enroute.integration.maps;

import com.enroute.config.AppProperties;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.Optional;

/**
 * OpenStreetMap-based routing adapter backed by OSRM (routing) and Nominatim
 * (geocoding). Activated with {@code enroute.maps.provider=osrm}.
 *
 * <p>All network calls are fail-safe: on any error the method returns
 * {@link Optional#empty()} and logs a warning, so the caller falls back to offline
 * estimation instead of fabricating provider data.
 */
@Component
@ConditionalOnProperty(name = "enroute.maps.provider", havingValue = "osrm")
public class OsrmMapsProvider implements MapsProvider {

    private static final Logger log = LoggerFactory.getLogger(OsrmMapsProvider.class);
    private static final double METERS_PER_MILE = 1609.344;

    private final AppProperties properties;
    private final RestClient osrm;
    private final RestClient nominatim;

    public OsrmMapsProvider(AppProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(4));
        factory.setReadTimeout(Duration.ofSeconds(8));
        String userAgent = properties.getMaps().getUserAgent();
        this.osrm = RestClient.builder()
                .baseUrl(properties.getMaps().getOsrmBaseUrl())
                .requestFactory(factory)
                .defaultHeader("User-Agent", userAgent)
                .build();
        this.nominatim = RestClient.builder()
                .baseUrl(properties.getMaps().getNominatimBaseUrl())
                .requestFactory(factory)
                .defaultHeader("User-Agent", userAgent)
                .build();
    }

    @Override
    public String providerName() {
        return "osrm";
    }

    @Override
    public boolean available() {
        return properties.getMaps().getOsrmBaseUrl() != null && !properties.getMaps().getOsrmBaseUrl().isBlank();
    }

    @Override
    public Optional<RouteEstimate> route(GeoPoint from, GeoPoint to) {
        if (!available()) {
            return Optional.empty();
        }
        try {
            String path = String.format("/route/v1/driving/%f,%f;%f,%f?overview=false",
                    from.lng(), from.lat(), to.lng(), to.lat());
            JsonNode body = osrm.get().uri(path).retrieve().body(JsonNode.class);
            if (body == null || !body.has("routes") || body.get("routes").isEmpty()) {
                return Optional.empty();
            }
            JsonNode route = body.get("routes").get(0);
            double miles = route.get("distance").asDouble() / METERS_PER_MILE;
            double minutes = route.get("duration").asDouble() / 60.0;
            return Optional.of(new RouteEstimate(miles, minutes, "osrm"));
        } catch (RuntimeException ex) {
            log.warn("OSRM route lookup failed: {}", ex.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public Optional<GeoPoint> geocode(String query) {
        if (query == null || query.isBlank()) {
            return Optional.empty();
        }
        try {
            JsonNode body = nominatim.get()
                    .uri(uri -> uri.path("/search")
                            .queryParam("q", query)
                            .queryParam("format", "json")
                            .queryParam("limit", 1)
                            .build())
                    .retrieve().body(JsonNode.class);
            if (body == null || !body.isArray() || body.isEmpty()) {
                return Optional.empty();
            }
            JsonNode first = body.get(0);
            return Optional.of(new GeoPoint(first.get("lat").asDouble(), first.get("lon").asDouble()));
        } catch (RuntimeException ex) {
            log.warn("Nominatim geocode failed: {}", ex.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public Optional<String> reverseGeocode(GeoPoint point) {
        try {
            JsonNode body = nominatim.get()
                    .uri(uri -> uri.path("/reverse")
                            .queryParam("lat", point.lat())
                            .queryParam("lon", point.lng())
                            .queryParam("format", "json")
                            .build())
                    .retrieve().body(JsonNode.class);
            if (body == null || !body.has("display_name")) {
                return Optional.empty();
            }
            return Optional.of(body.get("display_name").asText());
        } catch (RuntimeException ex) {
            log.warn("Nominatim reverse geocode failed: {}", ex.getMessage());
            return Optional.empty();
        }
    }
}
