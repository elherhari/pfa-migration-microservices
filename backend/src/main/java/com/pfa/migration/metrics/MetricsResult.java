package com.pfa.migration.metrics;

import com.pfa.migration.metrics.BaselinePartitions.BaselineResult;
import com.pfa.migration.metrics.MetricsModels.CompartmentTotals;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Réponse de GET /api/projects/{id}/metrics. Les valeurs non applicables sont null (jamais NaN, jamais 0) ;
 * l'applicabilité est portée par score().criteria()[i].applicable.
 */
public record MetricsResult(String projectId, double resolution, int clusterCount, int coreClassCount,
                            ScoreCalculator.Result score, List<ClusterMetric> clusters,
                            CouplingMetric.Result coupling, GroupDependencyMetric.Result clusterGraph,
                            FunctionalCoherenceMetric.Result coherence, EdgeBreakdown edges,
                            OutsideStats outside, BridgeSummary bridges, List<BaselineResult> baselines,
                            List<String> warnings, List<String> assumptions) {

    public MetricsResult {
        clusters = List.copyOf(clusters);
        baselines = List.copyOf(baselines);
        warnings = List.copyOf(warnings);
        assumptions = List.copyOf(assumptions);
    }

    public record ClusterMetric(String clusterId, String name, int coreClassCount, int satelliteCount,
                                double wInt, double wExt, Double cohesion) {
    }

    /** crossEdgesByTypePair : arêtes CORE-CORE traversantes par couple de types, ex. "SERVICE->ENTITY". */
    public record EdgeBreakdown(List<CompartmentTotals> compartments, int totalEdges, double totalWeight,
                                Map<String, Integer> crossEdgesByTypePair) {
        public EdgeBreakdown {
            compartments = List.copyOf(compartments);
            crossEdgesByTypePair = Collections.unmodifiableMap(new TreeMap<>(crossEdgesByTypePair));
        }
    }

    public record EdgeShare(int edgeCount, double weight) {
    }

    /** unattributed : arêtes dont l'autre extrémité n'a aucun cluster (ex. JwtFilter -> JwtUtil). */
    public record OutsideGroup(int classCount, int edgeCount, double weight, Map<String, EdgeShare> perCluster,
                               EdgeShare unattributed) {
        public OutsideGroup {
            perCluster = Collections.unmodifiableMap(new TreeMap<>(perCluster));
        }
    }

    /** satelliteCrossCluster : arêtes de compartiment SATELLITE dont les deux extrémités sont dans deux clusters. */
    public record OutsideStats(OutsideGroup shared, OutsideGroup transversal, EdgeShare satelliteCrossCluster) {
    }

    /** Ponts : classes CORE touchant au moins minTouchedClusters clusters distincts. */
    public record BridgeSummary(List<BridgeClassDetector.BridgeClass> bridges, int candidateCount,
                                int totalCrossEdges, int minTouchedClusters) {
        public BridgeSummary {
            bridges = List.copyOf(bridges);
        }
    }
}
