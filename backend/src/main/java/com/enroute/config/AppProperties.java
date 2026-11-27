package com.enroute.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@Data
@ConfigurationProperties(prefix = "enroute")
public class AppProperties {
    private String publicBaseUrl = "http://localhost:8080";
    private Cors cors = new Cors();
    private Jwt jwt = new Jwt();
    private Storage storage = new Storage();
    private Verification verification = new Verification();
    private Redis redis = new Redis();
    private Pricing pricing = new Pricing();
    private Reliability reliability = new Reliability();
    private Cancellation cancellation = new Cancellation();
    private Tracking tracking = new Tracking();
    private Ai ai = new Ai();
    private Maps maps = new Maps();
    private Sms sms = new Sms();
    private Payments payments = new Payments();
    private Geo geo = new Geo();
    private Admin admin = new Admin();
    private Security security = new Security();
    private Rides rides = new Rides();
    private Route route = new Route();

    @Data public static class Cors { private String allowedOrigins = "http://localhost:5173"; }
    @Data public static class Jwt {
        private String secret;
        private Duration accessTtl = Duration.ofMinutes(15);
        private Duration refreshTtl = Duration.ofDays(7);
    }
    @Data public static class Storage { private String root = "./uploads"; }
    @Data public static class Verification { private boolean required = false; }
    @Data public static class Redis { private boolean enabled = false; }
    @Data public static class Pricing {
        private double perMile = 0.18;
        private double perMinute = 0.05;
        private double fuelPerMile = 0.12;
        private double minPrice = 0;
        private double maxPrice = 500;
        private double maxMultiplier = 1.8;
        private double minMultiplier = 0.6;
    }
    @Data public static class Reliability { private int minSamples = 3; }
    @Data public static class Cancellation {
        private int freeWindowHours = 24;
        private int latePassengerPercent = 50;
        private int driverCancelPercent = 100;
    }
    @Data public static class Tracking {
        private Duration locationTtl = Duration.ofMinutes(2);
        private Duration linkTtl = Duration.ofHours(12);
        private int retentionDays = 14;
        /** Minimum interval enforced between accepted driver location updates (rate limiting). */
        private Duration minUpdateInterval = Duration.ofSeconds(2);
        /** Maximum tolerated clock skew for client-supplied timestamps. */
        private Duration maxClockSkew = Duration.ofMinutes(5);
        /** Average speed (mph) used for the offline ETA estimate when no routing provider is configured. */
        private double averageMph = 35.0;
    }
    @Data public static class Ai {
        private String provider = "none";
        private String baseUrl = "https://api.openai.com/v1";
        private String apiKey = "";
        private String model = "gpt-4o-mini";
        private Duration timeout = Duration.ofSeconds(20);
    }
    @Data public static class Maps {
        private String provider = "none";
        private String osrmBaseUrl = "https://router.project-osrm.org";
        private String nominatimBaseUrl = "https://nominatim.openstreetmap.org";
        private String userAgent = "enroute-carpooling/1.0";
        private String trafficProvider = "none";
        private String trafficApiKey = "";
        private String trafficBaseUrl = "";
    }
    @Data public static class Sms {
        private String provider = "none";
        private String baseUrl = "";
        private String apiKey = "";
        private String from = "";
    }
    @Data public static class Payments {
        private String provider = "none";
        private String apiKey = "";
        private String baseUrl = "";
    }
    @Data public static class Geo { private boolean postgis = false; }
    @Data public static class Admin {
        private String email = "";
        private String password = "";
        private String name = "Enroute Admin";
    }
    @Data public static class Security {
        private int authRateLimitPerMinute = 20;
        private int aiRateLimitPerMinute = 30;
        private int uploadRateLimitPerMinute = 10;
    }
    @Data public static class Rides {
        private int autoCompleteHours = 6;
        /** How far ahead of departure a reminder notification is dispatched. */
        private Duration reminderLead = Duration.ofHours(1);
    }

    /**
     * Weights for the explainable route-scoring function. Each component is normalised
     * to a comparable cost before being combined, so the weights are the only tuning
     * knobs needed. They are exposed as configuration rather than hard-coded.
     */
    @Data public static class Route {
        private double timeWeight = 0.35;
        private double distanceWeight = 0.20;
        private double trafficWeight = 0.15;
        private double reliabilityWeight = 0.20;
        private double feedbackWeight = 0.10;
        private int maxAlternatives = 3;
        /** Epsilon (miles) and minimum points for the DBSCAN common-route clustering. */
        private double clusterEpsilonMiles = 25.0;
        private int clusterMinPoints = 2;
    }
}
