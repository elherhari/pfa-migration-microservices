package com.pfa.migration.clustering;

import com.pfa.migration.analysis.ClassType;
import java.util.List;

/** Modèles du résultat de GET /api/projects/{id}/clustering. */
public final class ClusteringModels {

    private ClusteringModels() {
    }

    /** Catégorie unique de chaque classe du projet. */
    public enum Category { CLUSTER_CORE, CLUSTER_SATELLITE, SHARED, ORPHAN, TRANSVERSAL, ENTRY_POINT }

    /**
     * @param clusterId  cluster d'appartenance (CLUSTER_CORE et CLUSTER_SATELLITE), sinon null
     * @param sharedWith clusters qui utilisent significativement la classe (SHARED), sinon vide
     */
    public record Placement(String id, String label, ClassType type, Category category,
                            String clusterId, List<String> sharedWith, String reason) {
    }

    /**
     * @param cyclicGroups groupes cycliques (membres CORE) contenus dans ce cluster
     */
    public record Cluster(String id, String suggestedName, List<String> coreClasses,
                          List<String> satellites, List<List<String>> cyclicGroups) {
    }

    /** Dépendance orientée Ci -> Cj : somme pondérée, nombre d'arêtes, exemples de paires de classes. */
    public record ClusterDependency(String from, String to, double weight, int edgeCount,
                                    List<String> examples) {
    }

    /** Répartition du poids total des arêtes orientées d'origine (intra + inter + hors clusters = total). */
    public record WeightTotals(double intra, double inter, double outside, double total) {
    }

    public record RefinementDecision(String cluster, String action, String target,
                                     double cohesion, double dominance, String reason) {
    }

    public record ClusteringResult(String projectId, double resolution, int nodeCount,
                                   List<Cluster> clusters,
                                   List<Placement> placements,
                                   List<Placement> sharedClasses,
                                   List<Placement> orphanClasses,
                                   List<Placement> transversalClasses,
                                   List<Placement> entryPoints,
                                   List<ClusterDependency> clusterDependencies,
                                   WeightTotals weights,
                                   List<RefinementDecision> refinementDecisions,
                                   double modularityLouvain,
                                   double modularityFinal,
                                   List<String> warnings) {
    }
}
