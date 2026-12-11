package com.pfa.migration.metrics;

import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import java.util.Collections;
import java.util.Map;
import java.util.Objects;
import java.util.SortedMap;
import java.util.SortedSet;
import java.util.TreeMap;
import java.util.TreeSet;

/** Affectation classe -> cluster, pour les seules classes CLUSTER_CORE. Immuable, ordre trié. */
public final class Partition {

    private final SortedMap<String, String> clusterByClass;

    private Partition(SortedMap<String, String> clusterByClass) {
        this.clusterByClass = Collections.unmodifiableSortedMap(clusterByClass);
    }

    public static Partition of(Map<String, String> clusterByClass) {
        SortedMap<String, String> copy = new TreeMap<>();
        for (Map.Entry<String, String> e : clusterByClass.entrySet()) {
            if (e.getKey() == null || e.getValue() == null) {
                throw new IllegalArgumentException("Classe ou cluster null dans la partition");
            }
            copy.put(e.getKey(), e.getValue());
        }
        return new Partition(copy);
    }

    /** Ne retient que les placements CLUSTER_CORE. Un doublon ou un cluster absent est une erreur. */
    public static Partition fromClustering(ClusteringResult clustering) {
        SortedMap<String, String> map = new TreeMap<>();
        for (Placement p : clustering.placements()) {
            if (p.category() != Category.CLUSTER_CORE) {
                continue;
            }
            if (p.clusterId() == null) {
                throw new IllegalArgumentException("CLUSTER_CORE sans cluster : " + p.id());
            }
            if (map.put(p.id(), p.clusterId()) != null) {
                throw new IllegalArgumentException("Classe présente deux fois : " + p.id());
            }
        }
        return new Partition(map);
    }

    public boolean contains(String classId) {
        return clusterByClass.containsKey(classId);
    }

    public String clusterOf(String classId) {
        String c = clusterByClass.get(classId);
        if (c == null) {
            throw new IllegalArgumentException("Classe absente de la partition : " + classId);
        }
        return c;
    }

    public SortedSet<String> classes() {
        return Collections.unmodifiableSortedSet(new TreeSet<>(clusterByClass.keySet()));
    }

    public SortedSet<String> clusterIds() {
        return Collections.unmodifiableSortedSet(new TreeSet<>(clusterByClass.values()));
    }

    public SortedSet<String> members(String clusterId) {
        SortedSet<String> s = new TreeSet<>();
        clusterByClass.forEach((cls, cl) -> {
            if (cl.equals(clusterId)) {
                s.add(cls);
            }
        });
        return Collections.unmodifiableSortedSet(s);
    }

    public int classCount() {
        return clusterByClass.size();
    }

    public int clusterCount() {
        return clusterIds().size();
    }

    /** Vue triée classe -> cluster (non modifiable). */
    public SortedMap<String, String> asMap() {
        return clusterByClass;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Partition other && clusterByClass.equals(other.clusterByClass);
    }

    @Override
    public int hashCode() {
        return Objects.hash(clusterByClass);
    }

    @Override
    public String toString() {
        return "Partition" + clusterByClass;
    }
}
