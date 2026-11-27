package com.enroute.route.algorithm;

import java.util.ArrayList;
import java.util.List;
import java.util.function.ToDoubleFunction;

/**
 * Compact density-based spatial clustering (DBSCAN) used to detect common route
 * corridors from raw pickup/drop-off coordinates.
 *
 * <p>Unlike k-means it needs no preset cluster count and tolerates arbitrary
 * cluster shapes, which is what "common route" detection needs. The distance and
 * coordinate accessors are supplied by the caller so this class stays free of
 * geography assumptions (callers pass great-circle miles).
 */
public final class Dbscan {

    private Dbscan() {
    }

    /** A discovered cluster with its geographic centroid. */
    public record Cluster<T>(List<T> items, double centroidLat, double centroidLng) {
    }

    /** Caller-supplied distance function, expressed in the same unit as {@code epsilon}. */
    @FunctionalInterface
    public interface Distance<T> {
        double between(T a, T b);
    }

    /**
     * Runs DBSCAN.
     *
     * @param items      the points to cluster
     * @param distance   pairwise distance function
     * @param latitudeOf latitude accessor used to compute centroids
     * @param longitudeOf longitude accessor used to compute centroids
     * @param epsilon    neighbourhood radius (same unit as {@code distance})
     * @param minPoints  minimum neighbourhood size for a core point
     * @return the non-noise clusters, ordered by descending size
     */
    public static <T> List<Cluster<T>> cluster(List<T> items,
                                               Distance<T> distance,
                                               ToDoubleFunction<T> latitudeOf,
                                               ToDoubleFunction<T> longitudeOf,
                                               double epsilon,
                                               int minPoints) {
        int n = items.size();
        int[] labels = new int[n]; // 0 = unvisited, -1 = noise, >0 = cluster id
        int clusterId = 0;

        for (int i = 0; i < n; i++) {
            if (labels[i] != 0) {
                continue;
            }
            List<Integer> neighbours = neighbours(items, distance, epsilon, i);
            if (neighbours.size() < minPoints) {
                labels[i] = -1;
                continue;
            }
            clusterId++;
            labels[i] = clusterId;
            // Expand the cluster from the seed neighbourhood.
            List<Integer> seeds = new ArrayList<>(neighbours);
            for (int k = 0; k < seeds.size(); k++) {
                int current = seeds.get(k);
                if (labels[current] == -1) {
                    labels[current] = clusterId; // border point
                }
                if (labels[current] != 0) {
                    continue;
                }
                labels[current] = clusterId;
                List<Integer> currentNeighbours = neighbours(items, distance, epsilon, current);
                if (currentNeighbours.size() >= minPoints) {
                    seeds.addAll(currentNeighbours);
                }
            }
        }
        return collect(items, labels, clusterId, latitudeOf, longitudeOf);
    }

    private static <T> List<Integer> neighbours(List<T> items, Distance<T> distance,
                                                double epsilon, int index) {
        List<Integer> result = new ArrayList<>();
        for (int j = 0; j < items.size(); j++) {
            if (distance.between(items.get(index), items.get(j)) <= epsilon) {
                result.add(j);
            }
        }
        return result;
    }

    private static <T> List<Cluster<T>> collect(List<T> items, int[] labels, int clusterCount,
                                                ToDoubleFunction<T> latitudeOf,
                                                ToDoubleFunction<T> longitudeOf) {
        List<Cluster<T>> clusters = new ArrayList<>();
        for (int id = 1; id <= clusterCount; id++) {
            double sumLat = 0;
            double sumLng = 0;
            int count = 0;
            List<T> members = new ArrayList<>();
            for (int i = 0; i < labels.length; i++) {
                if (labels[i] == id) {
                    T item = items.get(i);
                    members.add(item);
                    sumLat += latitudeOf.applyAsDouble(item);
                    sumLng += longitudeOf.applyAsDouble(item);
                    count++;
                }
            }
            if (count > 0) {
                clusters.add(new Cluster<>(members, sumLat / count, sumLng / count));
            }
        }
        clusters.sort((a, b) -> Integer.compare(b.items().size(), a.items().size()));
        return clusters;
    }
}
