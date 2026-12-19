package com.pfa.migration.metrics;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.ClassifiedEdge;
import com.pfa.migration.metrics.MetricsModels.Compartment;
import com.pfa.migration.metrics.MetricsModels.CompartmentBreakdown;
import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import com.pfa.migration.metrics.MetricsResult.BridgeSummary;
import com.pfa.migration.metrics.MetricsResult.ClusterMetric;
import com.pfa.migration.metrics.MetricsResult.EdgeBreakdown;
import com.pfa.migration.metrics.MetricsResult.EdgeShare;
import com.pfa.migration.metrics.MetricsResult.OutsideGroup;
import com.pfa.migration.metrics.MetricsResult.OutsideStats;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;

/**
 * Orchestration pure (sans Spring, sans disque) : réutilise les classes des étapes 5.1 à 5.3 et ne recalcule
 * aucune formule. Vérifie d'abord que le graphe et le clustering décrivent le même projet.
 */
public final class MetricsPipeline {

    public static final int BRIDGE_LIMIT = 5;
    public static final int MIN_TOUCHED_CLUSTERS = 2;
    private static final double TOLERANCE = 1e-6;

    private static final List<String> ASSUMPTIONS = List.of(
            "Le score est un indice structurel composite (cohésion, couplage, dépendances entre groupes, "
                    + "cohérence fonctionnelle) : ce n'est pas un pourcentage de justesse du découpage.",
            "Les poids nominaux 30/30/20/20 viennent du cahier des charges et ne sont pas calibrés.",
            "Seules les classes CLUSTER_CORE et leurs arêtes mutuelles sont notées ; SHARED, TRANSVERSAL, "
                    + "satellites, orphelines et point d'entrée sont décrits à part.",
            "Une dépendance entre deux clusters n'est pas un appel REST existant : c'est une dépendance à "
                    + "résoudre lors de la séparation (REST, événement, duplication ou bibliothèque).",
            "La cohérence fonctionnelle suppose une architecture Controller -> Service -> Repository -> Entity ; "
                    + "les chaînes incomplètes ne sont ni comptées ni pénalisées.",
            "Les baselines sont calculées avec les mêmes métriques ; aucune supériorité n'est supposée.",
            "L'analyse statique par nom ignore réflexion, JPQL et configuration.");

    private MetricsPipeline() {
    }

    public static MetricsResult run(GraphResult graph, ClusteringResult clustering) {
        Map<String, Placement> placements = checkConsistency(graph, clustering);
        Partition partition = Partition.fromClustering(clustering);
        Map<String, ClassType> types = new TreeMap<>();
        for (GraphNode n : graph.nodes()) {
            types.put(n.id(), n.type());
        }

        BaselinePartitions.Comparison comparison =
                BaselinePartitions.compare(graph, partition, BaselinePartitions.DEFAULT_DRAW_COUNT);
        BaselinePartitions.Evaluation ev = comparison.proposed();
        CoreEdges core = CoreEdges.build(graph, partition);
        CompartmentBreakdown breakdown = EdgeCompartments.classify(graph, clustering);

        List<ClusterMetric> clusters = clusterMetrics(clustering, ev.cohesion());

        Map<String, Integer> byTypePair = new TreeMap<>();
        for (WeightedCoreEdge e : core.crossEdges()) {
            byTypePair.merge(types.get(e.from()) + "->" + types.get(e.to()), 1, Integer::sum);
        }
        EdgeBreakdown edges = new EdgeBreakdown(breakdown.totals(), breakdown.totalEdges(),
                breakdown.totalWeight(), byTypePair);

        // Définition validée : touchedClusters >= 2, appliquée AVANT le classement et la limite.
        BridgeClassDetector.Result rawBridges =
                BridgeClassDetector.detect(core, graph.nodes(), Integer.MAX_VALUE);
        BridgeSummary bridges = selectBridges(rawBridges.bridges(), rawBridges.totalCrossEdges(), BRIDGE_LIMIT);

        check(partition, core, breakdown, ev, bridges);

        List<String> warnings = new ArrayList<>();
        ev.cohesion().warnings().forEach(w -> warnings.add("Cohésion : " + w));
        ev.coupling().warnings().forEach(w -> warnings.add("Couplage : " + w));
        ev.groupDependencies().warnings().forEach(w -> warnings.add("Dépendances : " + w));
        ev.coherence().warnings().forEach(w -> warnings.add("Cohérence : " + w));
        ev.score().warnings().forEach(w -> warnings.add("Score : " + w));
        clustering.warnings().forEach(w -> warnings.add("Clustering : " + w));
        if (bridges.candidateCount() > bridges.bridges().size()) {
            warnings.add("Ponts : liste limitée à " + bridges.bridges().size() + " sur "
                    + bridges.candidateCount() + " candidats");
        }

        return new MetricsResult(clustering.projectId(), clustering.resolution(), partition.clusterCount(),
                partition.classCount(), ev.score(), clusters, ev.coupling(), ev.groupDependencies(),
                ev.coherence(), edges, outside(breakdown, placements), bridges, comparison.baselines(),
                warnings, ASSUMPTIONS);
    }

    /** Filtre touchedClusters >= MIN_TOUCHED_CLUSTERS, trie (arêtes, poids, id), puis applique la limite. */
    static BridgeSummary selectBridges(List<BridgeClassDetector.BridgeClass> candidates, int totalCrossEdges,
                                       int limit) {
        if (limit < 1) {
            throw new IllegalArgumentException("limit doit être >= 1");
        }
        List<BridgeClassDetector.BridgeClass> filtered = new ArrayList<>();
        for (BridgeClassDetector.BridgeClass b : candidates) {
            if (b.touchedClusters() >= MIN_TOUCHED_CLUSTERS) {
                filtered.add(b);
            }
        }
        filtered.sort(Comparator.comparingInt(BridgeClassDetector.BridgeClass::externalEdgeCount).reversed()
                .thenComparing(Comparator.comparingDouble(BridgeClassDetector.BridgeClass::externalWeight)
                        .reversed())
                .thenComparing(BridgeClassDetector.BridgeClass::id));
        List<BridgeClassDetector.BridgeClass> kept =
                filtered.size() > limit ? filtered.subList(0, limit) : filtered;
        return new BridgeSummary(kept, filtered.size(), totalCrossEdges, MIN_TOUCHED_CLUSTERS);
    }

    // ------------------------------------------------------------------ cohérence graphe / clustering

    private static Map<String, Placement> checkConsistency(GraphResult graph, ClusteringResult clustering) {
        if (!Objects.equals(graph.projectId(), clustering.projectId())) {
            throw new IllegalStateException("Graphe et clustering de projets différents : "
                    + graph.projectId() + " / " + clustering.projectId());
        }
        Map<String, ClassType> types = new TreeMap<>();
        for (GraphNode n : graph.nodes()) {
            if (types.put(n.id(), n.type()) != null) {
                throw new IllegalStateException("Nœud dupliqué dans le graphe : " + n.id());
            }
        }
        Map<String, Placement> placements = new TreeMap<>();
        for (Placement p : clustering.placements()) {
            if (placements.put(p.id(), p) != null) {
                throw new IllegalStateException("Classe dupliquée dans le clustering : " + p.id());
            }
        }
        if (!types.keySet().equals(placements.keySet())) {
            throw new IllegalStateException("Le graphe et le clustering ne portent pas les mêmes classes");
        }
        for (Placement p : placements.values()) {
            if (types.get(p.id()) != p.type()) {
                throw new IllegalStateException("Type différent entre graphe et clustering : " + p.id());
            }
        }
        return placements;
    }

    private static List<ClusterMetric> clusterMetrics(ClusteringResult clustering, CohesionMetric.Result cohesion) {
        Map<String, Cluster> byId = new TreeMap<>();
        for (Cluster c : clustering.clusters()) {
            byId.put(c.id(), c);
        }
        if (byId.size() != cohesion.clusters().size()) {
            throw new IllegalStateException("Clusters du clustering et de la partition différents");
        }
        List<ClusterMetric> result = new ArrayList<>();
        for (CohesionMetric.ClusterCohesion cc : cohesion.clusters()) {
            Cluster c = byId.get(cc.clusterId());
            if (c == null || c.coreClasses().size() != cc.classCount()) {
                throw new IllegalStateException("Cluster incohérent : " + cc.clusterId());
            }
            result.add(new ClusterMetric(cc.clusterId(), c.suggestedName(), c.coreClasses().size(),
                    c.satellites().size(), cc.wInt(), cc.wExt(), cc.cohesion()));
        }
        return result;
    }

    // ------------------------------------------------------------------ statistiques hors score

    private static OutsideStats outside(CompartmentBreakdown b, Map<String, Placement> pl) {
        double[] cross = new double[2];
        for (ClassifiedEdge e : b.edges()) {
            if (e.compartment() != Compartment.SATELLITE) {
                continue;
            }
            String a = pl.get(e.from()).clusterId();
            String c = pl.get(e.to()).clusterId();
            if (a != null && c != null && !a.equals(c)) {
                cross[0]++;
                cross[1] += e.weight();
            }
        }
        return new OutsideStats(group(Compartment.SHARED, Category.SHARED, b, pl),
                group(Compartment.TRANSVERSAL, Category.TRANSVERSAL, b, pl),
                new EdgeShare((int) cross[0], cross[1]));
    }

    private static OutsideGroup group(Compartment comp, Category cat, CompartmentBreakdown b,
                                      Map<String, Placement> pl) {
        int classes = (int) pl.values().stream().filter(p -> p.category() == cat).count();
        Map<String, double[]> per = new TreeMap<>();
        double[] none = new double[2];
        int edges = 0;
        double weight = 0;
        for (ClassifiedEdge e : b.edges()) {
            if (e.compartment() != comp) {
                continue;
            }
            edges++;
            weight += e.weight();
            String cluster = pl.get(e.from()).clusterId();
            if (cluster == null) {
                cluster = pl.get(e.to()).clusterId();
            }
            double[] cell = cluster == null ? none : per.computeIfAbsent(cluster, k -> new double[2]);
            cell[0]++;
            cell[1] += e.weight();
        }
        Map<String, EdgeShare> perCluster = new TreeMap<>();
        per.forEach((k, v) -> perCluster.put(k, new EdgeShare((int) v[0], v[1])));
        return new OutsideGroup(classes, edges, weight, perCluster, new EdgeShare((int) none[0], none[1]));
    }

    // ------------------------------------------------------------------ invariants

    private static void check(Partition partition, CoreEdges core, CompartmentBreakdown breakdown,
                              BaselinePartitions.Evaluation ev, BridgeSummary bridges) {
        int coreCompartment = breakdown.totalsOf(Compartment.CORE_CORE).edgeCount();
        if (coreCompartment != core.size()) {
            throw new IllegalStateException("Arêtes CORE_CORE : " + coreCompartment + " != " + core.size());
        }
        if (Math.abs(breakdown.totalsOf(Compartment.CORE_CORE).weight() - core.totalWeight()) > TOLERANCE) {
            throw new IllegalStateException("Poids CORE_CORE incohérent");
        }
        if (ev.coupling().totalEdges() != core.size() || ev.coupling().crossEdges() != core.crossEdges().size()) {
            throw new IllegalStateException("Couplage incohérent avec les arêtes CORE");
        }
        int linkEdges = ev.groupDependencies().links().stream()
                .mapToInt(GroupDependencyMetric.ClusterLink::edgeCount).sum();
        if (linkEdges != core.crossEdges().size()) {
            throw new IllegalStateException("Graphe des clusters : " + linkEdges + " arêtes != "
                    + core.crossEdges().size());
        }
        int members = ev.cohesion().clusters().stream().mapToInt(CohesionMetric.ClusterCohesion::classCount).sum();
        if (members != partition.classCount()) {
            throw new IllegalStateException("Classes des clusters != classes de la partition");
        }
        for (BridgeClassDetector.BridgeClass br : bridges.bridges()) {
            if (br.touchedClusters() < MIN_TOUCHED_CLUSTERS) {
                throw new IllegalStateException("Pont touchant moins de 2 clusters : " + br.id());
            }
        }
    }
}
