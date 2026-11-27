package com.enroute.route;

import com.enroute.ai.reliability.ReliabilityService;
import com.enroute.ai.reliability.dto.ReliabilityDto;
import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.util.GeoUtils;
import com.enroute.config.AppProperties;
import com.enroute.integration.maps.MapsProvider;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.route.algorithm.Dbscan;
import com.enroute.route.algorithm.ShortestPath;
import com.enroute.route.algorithm.WeightedGraph;
import com.enroute.route.dto.CommonRouteDto;
import com.enroute.route.dto.RouteFeedbackDto;
import com.enroute.route.dto.RouteFeedbackRequest;
import com.enroute.route.dto.RouteHotspotDto;
import com.enroute.route.dto.RouteLegDto;
import com.enroute.route.dto.RouteOptionDto;
import com.enroute.route.dto.RoutePlanRequest;
import com.enroute.route.dto.RoutePlanResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Explainable route recommendation engine.
 *
 * <p>Scheduled rides are modelled as weighted edges in a directed graph whose nodes are
 * location labels. A {@code weight} combines travel time, distance, traffic conditions,
 * driver reliability and historical route feedback using the configurable weights from
 * {@link AppProperties.Route}. Dijkstra finds the best path, and alternatives are produced
 * by re-running the search with each used edge banned (a lightweight k-shortest-paths).
 * A* is used when coordinates are available for an admissible straight-line heuristic.
 *
 * <p>Everything is transparent: the response carries the score breakdown, the algorithm
 * used and an explicit {@code dataQuality} marker. No traffic or provider data is invented —
 * when no provider is configured the engine says so.
 */
@Service
public class RouteService {

    private static final double AVERAGE_MPH = 45.0;
    private static final double MINUTES_NORMALIZER = 60.0;
    private static final double MILES_NORMALIZER = 100.0;
    private static final double NEUTRAL_FEEDBACK = 0.70;
    private static final int MAX_RIDES_FOR_GRAPH = 500;

    private final RideRepository rides;
    private final BookingRepository bookings;
    private final RouteFeedbackRepository feedback;
    private final ReliabilityService reliability;
    private final MapsProvider maps;
    private final AppProperties properties;

    public RouteService(RideRepository rides,
                        BookingRepository bookings,
                        RouteFeedbackRepository feedback,
                        ReliabilityService reliability,
                        MapsProvider maps,
                        AppProperties properties) {
        this.rides = rides;
        this.bookings = bookings;
        this.feedback = feedback;
        this.reliability = reliability;
        this.maps = maps;
        this.properties = properties;
    }

    // ------------------------------------------------------------------ planning

    @Transactional(readOnly = true)
    public RoutePlanResponse plan(RoutePlanRequest request) {
        String originKey = normalize(request.origin());
        String destinationKey = normalize(request.destination());
        if (originKey.equals(destinationKey)) {
            throw ApiException.badRequest("Origin and destination must be different");
        }
        OffsetDateTime departureAfter = request.departureAfter() != null
                ? request.departureAfter() : OffsetDateTime.now(ZoneOffset.UTC);

        List<Ride> candidates = rides.findByStatusAndDepartureTimeAfter(RideStatus.SCHEDULED, departureAfter);
        if (candidates.size() > MAX_RIDES_FOR_GRAPH) {
            candidates = candidates.stream()
                    .sorted((a, b) -> a.getDepartureTime().compareTo(b.getDepartureTime()))
                    .limit(MAX_RIDES_FOR_GRAPH)
                    .toList();
        }

        GraphBundle bundle = buildGraph(candidates);
        WeightedGraph<String> graph = bundle.graph();

        if (!graph.hasNode(originKey) || !graph.hasNode(destinationKey)) {
            return notConnected(request, originKey, destinationKey,
                    "No scheduled ride connects these locations in the requested window.");
        }

        boolean coordsAvailable = bundle.coords().containsKey(originKey) && bundle.coords().containsKey(destinationKey);
        String algorithm = coordsAvailable ? "A_STAR" : "DIJKSTRA";

        ShortestPath.Path<String> best = search(graph, originKey, destinationKey, bundle.coords(), coordsAvailable);
        if (!best.found()) {
            return notConnected(request, originKey, destinationKey,
                    "No connected sequence of rides links these locations.");
        }

        int maxAlternatives = request.maxAlternatives() != null
                ? Math.max(0, Math.min(request.maxAlternatives(), 6))
                : properties.getRoute().getMaxAlternatives();

        List<Candidate> ranking = new ArrayList<>();
        ranking.add(new Candidate(best, algorithm));

        Set<String> seen = new HashSet<>();
        seen.add(signature(best));

        if (maxAlternatives > 0) {
            for (WeightedGraph.Edge<String> used : best.edges()) {
                if (ranking.size() > maxAlternatives) {
                    break;
                }
                ShortestPath.Path<String> alternative = search(graph, originKey, destinationKey,
                        bundle.coords(), coordsAvailable, used);
                if (!alternative.found()) {
                    continue;
                }
                String sig = signature(alternative);
                if (seen.add(sig)) {
                    ranking.add(new Candidate(alternative, algorithm));
                }
            }
        }

        double bestWeight = ranking.stream().mapToDouble(c -> c.path().totalWeight()).min().orElse(1.0);
        List<RouteOptionDto> options = new ArrayList<>();
        for (int i = 0; i < ranking.size(); i++) {
            Candidate candidate = ranking.get(i);
            options.add(toOption(bundle, candidate, bestWeight, i == 0));
        }
        // Re-sort alternatives by weight (the banned-edge searches are not ordered).
        RouteOptionDto recommended = options.get(0);
        List<RouteOptionDto> alternatives = options.subList(1, options.size()).stream()
                .sorted((a, b) -> Double.compare(b.score(), a.score()))
                .toList();

        String quality = maps.available()
                ? "ROUTING_PROVIDER:" + maps.providerName()
                : "OFFLINE_DECLARED_RIDE_DATA";
        String explanation = String.format(
                "Recommended using %s over %d scheduled ride segment(s). Cost combines time (%.0f%%), distance (%.0f%%), "
                        + "traffic (%.0f%%), driver reliability (%.0f%%) and historical feedback (%.0f%%). "
                        + "%d candidate route(s) evaluated. Traffic reflects driver-reported conditions only — "
                        + "no real-time traffic feed is configured.",
                algorithm.replace('_', ' '),
                candidates.size(),
                properties.getRoute().getTimeWeight() * 100,
                properties.getRoute().getDistanceWeight() * 100,
                properties.getRoute().getTrafficWeight() * 100,
                properties.getRoute().getReliabilityWeight() * 100,
                properties.getRoute().getFeedbackWeight() * 100,
                options.size());

        return new RoutePlanResponse(request.origin(), request.destination(), recommended, alternatives,
                quality, explanation, OffsetDateTime.now(ZoneOffset.UTC));
    }

    private RoutePlanResponse notConnected(RoutePlanRequest request, String originKey, String destinationKey,
                                           String reason) {
        return new RoutePlanResponse(request.origin(), request.destination(), null, List.of(),
                maps.available() ? "ROUTING_PROVIDER:" + maps.providerName() : "OFFLINE_DECLARED_RIDE_DATA",
                reason, OffsetDateTime.now(ZoneOffset.UTC));
    }

    private ShortestPath.Path<String> search(WeightedGraph<String> graph, String origin, String destination,
                                             Map<String, double[]> coords, boolean coordsAvailable) {
        return search(graph, origin, destination, coords, coordsAvailable, null);
    }

    private ShortestPath.Path<String> search(WeightedGraph<String> graph, String origin, String destination,
                                             Map<String, double[]> coords, boolean coordsAvailable,
                                             WeightedGraph.Edge<String> banned) {
        if (coordsAvailable) {
            return ShortestPath.aStar(graph, origin, destination,
                    (node, target) -> heuristic(coords, node, target),
                    edge -> banned == null || !edge.equals(banned));
        }
        return ShortestPath.dijkstra(graph, origin, destination,
                edge -> banned == null || !edge.equals(banned));
    }

    /**
     * Admissible A* heuristic: the minimum possible cost to reach the target assuming a
     * straight line at highway speed with zero traffic, no reliability penalty and perfect
     * feedback. Scaling by the cheapest per-unit weights keeps it a lower bound.
     */
    private double heuristic(Map<String, double[]> coords, String node, String target) {
        double[] a = coords.get(node);
        double[] b = coords.get(target);
        if (a == null || b == null) {
            return 0.0;
        }
        double miles = GeoUtils.haversineMiles(a[0], a[1], b[0], b[1]);
        double minTimeComponent = properties.getRoute().getTimeWeight() * (miles / AVERAGE_MPH);
        double minDistanceComponent = properties.getRoute().getDistanceWeight() * (miles / MILES_NORMALIZER);
        return minTimeComponent + minDistanceComponent;
    }

    // ------------------------------------------------------------------ graph

    private GraphBundle buildGraph(List<Ride> sourceRides) {
        WeightedGraph<String> graph = new WeightedGraph<>();
        Map<String, double[]> coords = new HashMap<>();
        Map<UUID, Ride> rideById = new HashMap<>();
        Map<UUID, ReliabilityDto> reliabilityByDriver = new HashMap<>();
        Map<UUID, Double> feedbackByRide = new HashMap<>();

        for (Ride ride : sourceRides) {
            String from = normalize(ride.getOrigin());
            String to = normalize(ride.getDestination());
            graph.addNode(from);
            graph.addNode(to);
            registerCoord(coords, from, ride.getOriginLat(), ride.getOriginLng());
            registerCoord(coords, to, ride.getDestLat(), ride.getDestLng());
            rideById.put(ride.getId(), ride);

            ReliabilityDto reliabilityDto = reliabilityByDriver
                    .computeIfAbsent(ride.getDriverId(), this::safeReliability);
            double reliabilityScore = reliabilityDto.score() != null
                    ? reliabilityDto.score().doubleValue() : NEUTRAL_FEEDBACK;
            double feedbackNorm = feedbackByRide
                    .computeIfAbsent(ride.getId(), this::feedbackNorm);

            double weight = edgeWeight(ride, reliabilityScore, feedbackNorm);
            double miles = miles(ride);
            double minutes = minutes(ride, miles);
            graph.addEdge(from, to, weight, miles, minutes, ride.getPricePerSeat(), ride.getId());
        }
        return new GraphBundle(graph, coords, rideById, reliabilityByDriver, feedbackByRide);
    }

    private void registerCoord(Map<String, double[]> coords, String key, Double lat, Double lng) {
        if (GeoUtils.isValidLatitude(lat) && GeoUtils.isValidLongitude(lng)) {
            coords.putIfAbsent(key, new double[]{lat, lng});
        }
    }

    private double edgeWeight(Ride ride, double reliabilityScore, double feedbackNorm) {
        AppProperties.Route cfg = properties.getRoute();
        double miles = miles(ride);
        double minutes = minutes(ride, miles);
        double trafficPenalty = trafficPenalty(ride.getTrafficSource());
        return cfg.getTimeWeight() * (minutes / MINUTES_NORMALIZER)
                + cfg.getDistanceWeight() * (miles / MILES_NORMALIZER)
                + cfg.getTrafficWeight() * trafficPenalty
                + cfg.getReliabilityWeight() * (1.0 - clamp01(reliabilityScore))
                + cfg.getFeedbackWeight() * (1.0 - clamp01(feedbackNorm));
    }

    private double miles(Ride ride) {
        if (ride.getDistanceMiles() != null) {
            return ride.getDistanceMiles();
        }
        if (GeoUtils.isValidLatitude(ride.getOriginLat()) && GeoUtils.isValidLongitude(ride.getOriginLng())
                && GeoUtils.isValidLatitude(ride.getDestLat()) && GeoUtils.isValidLongitude(ride.getDestLng())) {
            return GeoUtils.haversineMiles(ride.getOriginLat(), ride.getOriginLng(),
                    ride.getDestLat(), ride.getDestLng());
        }
        return 0.0;
    }

    private double minutes(Ride ride, double miles) {
        if (ride.getDurationMinutes() != null) {
            return ride.getDurationMinutes();
        }
        return miles > 0 ? miles / AVERAGE_MPH * 60.0 : 0.0;
    }

    private ReliabilityDto safeReliability(UUID driverId) {
        try {
            return reliability.peek(driverId);
        } catch (RuntimeException ex) {
            return new ReliabilityDto(driverId, BigDecimal.valueOf(NEUTRAL_FEEDBACK),
                    "INSUFFICIENT_HISTORY", 0, List.of(), ReliabilityService.METHOD,
                    "Reliability could not be computed; neutral default applied.");
        }
    }

    private double feedbackNorm(UUID rideId) {
        Double average = feedback.averageRatingForRide(rideId);
        return average != null ? clamp01(average / 5.0) : NEUTRAL_FEEDBACK;
    }

    private static double trafficPenalty(String source) {
        if (!StringUtils.hasText(source)) {
            return 0.0;
        }
        String value = source.toLowerCase(Locale.ROOT);
        if (value.contains("heavy") || value.contains("jam") || value.contains("congest") || value.contains("severe")) {
            return 0.5;
        }
        if (value.contains("moderate") || value.contains("medium") || value.contains("slow")) {
            return 0.25;
        }
        return 0.0;
    }

    private static String trafficLevel(String source) {
        if (!StringUtils.hasText(source)) {
            return "UNKNOWN";
        }
        String value = source.toLowerCase(Locale.ROOT);
        if (value.contains("heavy") || value.contains("jam") || value.contains("congest") || value.contains("severe")) {
            return "HEAVY";
        }
        if (value.contains("moderate") || value.contains("medium") || value.contains("slow")) {
            return "MODERATE";
        }
        if (value.contains("light") || value.contains("free") || value.contains("clear")) {
            return "LIGHT";
        }
        return "UNKNOWN";
    }

    // ------------------------------------------------------------------ option mapping

    private RouteOptionDto toOption(GraphBundle bundle, Candidate candidate, double bestWeight, boolean recommended) {
        List<RouteLegDto> legs = new ArrayList<>();
        double totalMiles = 0;
        int totalMinutes = 0;
        BigDecimal totalPrice = BigDecimal.ZERO;
        List<String> legTraffic = new ArrayList<>();
        double weightSum = 0;
        int reportedTrafficLegs = 0;

        for (WeightedGraph.Edge<String> edge : candidate.path().edges()) {
            Ride ride = bundle.rideById().get(edge.rideId());
            if (ride == null) {
                continue;
            }
            ReliabilityDto reliabilityDto = bundle.reliability().get(ride.getDriverId());
            BigDecimal relScore = reliabilityDto != null ? reliabilityDto.score() : null;
            Double rideFeedback = feedback.averageRatingForRide(ride.getId());
            if (StringUtils.hasText(ride.getTrafficSource())) {
                reportedTrafficLegs++;
            }
            legTraffic.add(trafficLevel(ride.getTrafficSource()));

            legs.add(new RouteLegDto(
                    ride.getId(),
                    ride.getDriverId(),
                    ride.getOrigin(),
                    ride.getDestination(),
                    ride.getDepartureTime(),
                    arrival(ride, edge.minutes()),
                    edge.minutes() > 0 ? Integer.valueOf((int) Math.round(edge.minutes())) : null,
                    edge.miles() > 0 ? Double.valueOf(round1(edge.miles())) : null,
                    edge.price(),
                    relScore,
                    reliabilityDto != null ? reliabilityDto.category() : null,
                    ride.getTrafficSource(),
                    rideFeedback));

            totalMiles += edge.miles();
            totalMinutes += (int) Math.round(edge.minutes());
            totalPrice = totalPrice.add(edge.price() == null ? BigDecimal.ZERO : edge.price());
            weightSum += edge.weight();
        }

        double score = weightSum <= 0 ? 100.0 : Math.min(100.0, bestWeight / weightSum * 100.0);
        score = round1(score);

        String routeTrafficLevel = combineTraffic(legTraffic);
        String trafficInfo = reportedTrafficLegs == 0
                ? "No traffic information available for this route; no real-time traffic provider is configured."
                : reportedTrafficLegs + " of " + legs.size() + " leg(s) carry driver-reported traffic conditions.";

        String breakdown = String.format(Locale.ROOT,
                "time %.0f min (w %.2f), distance %.1f mi (w %.2f), traffic %s (w %.2f), "
                        + "reliability component (w %.2f), feedback component (w %.2f)",
                (double) totalMinutes,
                properties.getRoute().getTimeWeight(),
                totalMiles,
                properties.getRoute().getDistanceWeight(),
                routeTrafficLevel,
                properties.getRoute().getTrafficWeight(),
                properties.getRoute().getReliabilityWeight(),
                properties.getRoute().getFeedbackWeight());

        return new RouteOptionDto(
                legs,
                round1(totalMiles),
                totalMinutes,
                totalPrice.setScale(2, RoundingMode.HALF_UP),
                score,
                breakdown,
                recommended,
                routeTrafficLevel,
                trafficInfo,
                candidate.algorithm());
    }

    private OffsetDateTime arrival(Ride ride, double minutes) {
        if (ride.getArrivalTime() != null) {
            return ride.getArrivalTime();
        }
        if (ride.getDepartureTime() != null && minutes > 0) {
            return ride.getDepartureTime().plusMinutes((long) Math.round(minutes));
        }
        return null;
    }

    private static String combineTraffic(List<String> levels) {
        if (levels.isEmpty()) {
            return "UNKNOWN";
        }
        if (levels.contains("HEAVY")) {
            return "HEAVY";
        }
        if (levels.contains("MODERATE")) {
            return "MODERATE";
        }
        boolean anyKnown = levels.stream().anyMatch(l -> !"UNKNOWN".equals(l));
        return anyKnown ? "LIGHT" : "UNKNOWN";
    }

    private static String signature(ShortestPath.Path<String> path) {
        StringBuilder sb = new StringBuilder();
        for (WeightedGraph.Edge<String> edge : path.edges()) {
            sb.append(edge.rideId() != null ? edge.rideId().toString() : edge.from() + ">" + edge.to()).append('|');
        }
        return sb.toString();
    }

    // ------------------------------------------------------------------ common routes & hotspots

    @Transactional(readOnly = true)
    public List<CommonRouteDto> commonRoutes(int limit) {
        int size = Math.max(1, Math.min(limit, 50));
        return rides.findCommonRouteStats(PageRequest.of(0, size)).stream()
                .map(row -> new CommonRouteDto(
                        (String) row[0],
                        (String) row[1],
                        ((Number) row[2]).longValue(),
                        (BigDecimal) row[3],
                        row[4] != null ? round1(((Number) row[4]).doubleValue()) : null))
                .toList();
    }

    /**
     * Groups scheduled rides into geographic hotspots using DBSCAN over pickup coordinates.
     * Requires rides to carry coordinates; rides without them are ignored rather than guessed.
     */
    @Transactional(readOnly = true)
    public List<RouteHotspotDto> hotspots(int limit) {
        List<Ride> scheduled = rides.findByStatusAndDepartureTimeAfter(RideStatus.SCHEDULED,
                OffsetDateTime.now(ZoneOffset.UTC));
        List<Pickup> points = scheduled.stream()
                .filter(r -> GeoUtils.isValidLatitude(r.getOriginLat()) && GeoUtils.isValidLongitude(r.getOriginLng()))
                .map(r -> new Pickup(r.getOriginLat(), r.getOriginLng(), r.getOrigin()))
                .toList();

        AppProperties.Route cfg = properties.getRoute();
        List<Dbscan.Cluster<Pickup>> clusters = Dbscan.cluster(points,
                (a, b) -> GeoUtils.haversineMiles(a.lat(), a.lng(), b.lat(), b.lng()),
                Pickup::lat, Pickup::lng,
                cfg.getClusterEpsilonMiles(), cfg.getClusterMinPoints());

        int size = Math.max(1, Math.min(limit, 50));
        return clusters.stream().limit(size).map(cluster -> {
            Set<String> distinct = new LinkedHashSet<>();
            Map<String, Integer> frequency = new HashMap<>();
            for (Pickup pickup : cluster.items()) {
                distinct.add(pickup.location());
                frequency.merge(pickup.location(), 1, Integer::sum);
            }
            String label = frequency.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse("Hotspot");
            return new RouteHotspotDto(label, round4(cluster.centroidLat()), round4(cluster.centroidLng()),
                    cluster.items().size(), List.copyOf(distinct));
        }).toList();
    }

    // ------------------------------------------------------------------ feedback

    @Transactional
    public RouteFeedbackDto submitFeedback(UUID userId, RouteFeedbackRequest request) {
        Ride ride = rides.findById(request.rideId())
                .orElseThrow(() -> ApiException.notFound("Ride not found"));

        boolean isDriver = ride.getDriverId().equals(userId);
        boolean isPassenger = bookings.findByRideId(ride.getId()).stream()
                .anyMatch(b -> b.getPassengerId().equals(userId));
        if (!isDriver && !isPassenger) {
            throw ApiException.forbidden("You can only leave feedback for rides you took part in");
        }
        if (feedback.existsByRideIdAndUserId(ride.getId(), userId)) {
            throw ApiException.conflict("You have already submitted feedback for this ride");
        }

        RouteFeedback entity = new RouteFeedback();
        entity.setRideId(ride.getId());
        entity.setUserId(userId);
        entity.setRating(request.rating());
        entity.setComment(request.comment() == null ? null : request.comment().trim());
        feedback.save(entity);
        return toFeedbackDto(entity);
    }

    @Transactional(readOnly = true)
    public List<RouteFeedbackDto> feedbackForRide(UUID rideId) {
        if (!rides.existsById(rideId)) {
            throw ApiException.notFound("Ride not found");
        }
        return feedback.findByRideIdOrderByCreatedAtDesc(rideId).stream()
                .map(this::toFeedbackDto)
                .toList();
    }

    private RouteFeedbackDto toFeedbackDto(RouteFeedback entity) {
        return new RouteFeedbackDto(entity.getId(), entity.getRideId(), entity.getUserId(),
                entity.getRating(), entity.getComment(), entity.getCreatedAt());
    }

    // ------------------------------------------------------------------ helpers

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    private static double clamp01(double value) {
        return Math.max(0.0, Math.min(1.0, value));
    }

    private static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private static double round4(double value) {
        return Math.round(value * 10000.0) / 10000.0;
    }

    private record Candidate(ShortestPath.Path<String> path, String algorithm) {
    }

    private record GraphBundle(WeightedGraph<String> graph,
                               Map<String, double[]> coords,
                               Map<UUID, Ride> rideById,
                               Map<UUID, ReliabilityDto> reliability,
                               Map<UUID, Double> feedback) {
    }

    private record Pickup(double lat, double lng, String location) {
    }
}
