package com.pfa.migration.metrics;

import com.pfa.migration.clustering.EdgeWeightCalculator;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * E_core : arêtes orientées du graphe d'origine dont les DEUX extrémités sont dans la partition
 * (donc CLUSTER_CORE). Poids = EdgeWeightCalculator.weight(kinds), jamais GraphEdge.weight().
 */
public record CoreEdges(List<WeightedCoreEdge> edges, Partition partition) {

    public CoreEdges {
        edges = List.copyOf(edges);
    }

    public static CoreEdges build(GraphResult graph, Partition partition) {
        Set<String> seen = new HashSet<>();
        List<WeightedCoreEdge> result = new ArrayList<>();
        for (GraphEdge e : graph.edges()) {
            if (!seen.add(e.source() + "->" + e.target())) {
                throw new IllegalArgumentException("Arête dupliquée : " + e.source() + " -> " + e.target());
            }
            if (!partition.contains(e.source()) || !partition.contains(e.target())) {
                continue;
            }
            result.add(new WeightedCoreEdge(e.source(), e.target(),
                    EdgeWeightCalculator.weight(e.kinds()), e.kinds()));
        }
        result.sort(Comparator.comparing(WeightedCoreEdge::from).thenComparing(WeightedCoreEdge::to));
        return new CoreEdges(result, partition);
    }

    public int size() {
        return edges.size();
    }

    public double totalWeight() {
        double s = 0;
        for (WeightedCoreEdge e : edges) {
            s += e.weight();
        }
        return s;
    }

    public boolean isCross(WeightedCoreEdge e) {
        return !partition.clusterOf(e.from()).equals(partition.clusterOf(e.to()));
    }

    /** Arêtes dont les deux extrémités sont dans deux clusters différents. */
    public List<WeightedCoreEdge> crossEdges() {
        return edges.stream().filter(this::isCross).toList();
    }

    /** Arêtes dont les deux extrémités sont dans le même cluster. */
    public List<WeightedCoreEdge> internalEdges() {
        return edges.stream().filter(e -> !isCross(e)).toList();
    }
}
