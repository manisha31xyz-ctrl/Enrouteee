package com.enroute.route.algorithm;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.function.Predicate;
import java.util.function.ToDoubleBiFunction;

/**
 * Dijkstra and A* shortest-path implementations over {@link WeightedGraph}.
 *
 * <p>Weights must be non-negative. A* degrades gracefully to Dijkstra when the
 * supplied heuristic returns zero (e.g. when coordinates are unavailable).
 */
public final class ShortestPath {

    private ShortestPath() {
    }

    /** A resolved path: ordered nodes, the edges traversed, and the summed weight. */
    public record Path<N>(List<N> nodes, List<WeightedGraph.Edge<N>> edges, double totalWeight) {
        public boolean found() {
            return !nodes.isEmpty();
        }

        public static <N> Path<N> empty() {
            return new Path<>(List.of(), List.of(), Double.POSITIVE_INFINITY);
        }
    }

    public static <N> Path<N> dijkstra(WeightedGraph<N> graph, N source, N target) {
        return search(graph, source, target, (a, b) -> 0.0, edge -> true);
    }

    public static <N> Path<N> aStar(WeightedGraph<N> graph, N source, N target,
                                    ToDoubleBiFunction<N, N> heuristic) {
        return search(graph, source, target, heuristic, edge -> true);
    }

    /** Dijkstra restricted to edges accepted by {@code allowed} (used to build alternatives). */
    public static <N> Path<N> dijkstra(WeightedGraph<N> graph, N source, N target,
                                       Predicate<WeightedGraph.Edge<N>> allowed) {
        return search(graph, source, target, (a, b) -> 0.0, allowed);
    }

    /** A* restricted to edges accepted by {@code allowed} (used to build alternatives). */
    public static <N> Path<N> aStar(WeightedGraph<N> graph, N source, N target,
                                    ToDoubleBiFunction<N, N> heuristic,
                                    Predicate<WeightedGraph.Edge<N>> allowed) {
        return search(graph, source, target, heuristic, allowed);
    }

    private static <N> Path<N> search(WeightedGraph<N> graph, N source, N target,
                                      ToDoubleBiFunction<N, N> heuristic,
                                      Predicate<WeightedGraph.Edge<N>> allowed) {
        if (!graph.hasNode(source) || !graph.hasNode(target)) {
            return Path.empty();
        }
        Map<N, Double> dist = new HashMap<>();
        Map<N, WeightedGraph.Edge<N>> prevEdge = new HashMap<>();
        Map<N, N> prevNode = new HashMap<>();
        PriorityQueue<NodeScore<N>> queue = new PriorityQueue<>(Comparator.comparingDouble(NodeScore::score));
        dist.put(source, 0.0);
        queue.add(new NodeScore<>(source, 0.0));

        while (!queue.isEmpty()) {
            NodeScore<N> current = queue.poll();
            N node = current.node();
            if (node.equals(target)) {
                break;
            }
            double best = dist.getOrDefault(node, Double.POSITIVE_INFINITY);
            if (current.score() > best + 1e-9) {
                continue;
            }
            for (WeightedGraph.Edge<N> edge : graph.neighbors(node)) {
                if (!allowed.test(edge)) {
                    continue;
                }
                double candidate = best + edge.weight();
                N next = edge.to();
                if (candidate + 1e-9 < dist.getOrDefault(next, Double.POSITIVE_INFINITY)) {
                    dist.put(next, candidate);
                    prevEdge.put(next, edge);
                    prevNode.put(next, node);
                    double priority = candidate + Math.max(0.0, heuristic.applyAsDouble(next, target));
                    queue.add(new NodeScore<>(next, priority));
                }
            }
        }

        if (!dist.containsKey(target)) {
            return Path.empty();
        }
        List<N> nodes = new ArrayList<>();
        List<WeightedGraph.Edge<N>> edges = new ArrayList<>();
        N cursor = target;
        nodes.add(cursor);
        while (!cursor.equals(source)) {
            WeightedGraph.Edge<N> edge = prevEdge.get(cursor);
            if (edge == null) {
                return Path.empty();
            }
            edges.add(0, edge);
            cursor = prevNode.get(cursor);
            nodes.add(0, cursor);
        }
        return new Path<>(nodes, edges, dist.get(target));
    }

    private record NodeScore<N>(N node, double score) {
    }
}
