package com.enroute.route.algorithm;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Simple weighted directed graph used by the route recommendation engine.
 * Nodes are location labels (city / area names); edges carry the observable
 * travel cost plus denormalised metadata for scoring.
 */
public class WeightedGraph<N> {

    /** A directed edge with a positive weight plus travel metadata. */
    public record Edge<N>(N from, N to, double weight, double miles, double minutes,
                          BigDecimal price, UUID rideId) {
    }

    private final Map<N, List<Edge<N>>> adjacency = new HashMap<>();

    public void addNode(N node) {
        adjacency.computeIfAbsent(node, k -> new ArrayList<>());
    }

    public void addEdge(N from, N to, double weight, double miles, double minutes,
                        BigDecimal price, UUID rideId) {
        addNode(from);
        addNode(to);
        adjacency.get(from).add(new Edge<>(from, to, weight, miles, minutes, price, rideId));
    }

    public Set<N> nodes() {
        return new HashSet<>(adjacency.keySet());
    }

    public boolean hasNode(N node) {
        return adjacency.containsKey(node);
    }

    public List<Edge<N>> neighbors(N node) {
        return adjacency.getOrDefault(node, List.of());
    }
}
