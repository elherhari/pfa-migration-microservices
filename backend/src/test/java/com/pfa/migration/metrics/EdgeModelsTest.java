package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.clustering.ClusteringModels.WeightTotals;
import com.pfa.migration.clustering.EdgeWeightCalculator;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.Compartment;
import com.pfa.migration.metrics.MetricsModels.CompartmentBreakdown;
import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.junit.jupiter.api.Test;

/**
 * Graphe synthétique de 11 arêtes (valeurs calculées à la main, voir le tableau ci-dessous).
 * Poids = coefficients FIELD 3, EXTENDS 3, PARAMETER 2, USAGE 1 ; le poids brut de GraphEdge est
 * volontairement faux (999) sur l'arête S1 -> R1 pour prouver qu'il n'est jamais utilisé.
 *
 *  #  arête        kinds                   poids  compartiment attendu
 *  1  C1 -> S1     FIELD:1                 3      CORE_CORE (interne C1)
 *  2  S1 -> R1     FIELD:1, PARAMETER:1    5      CORE_CORE (traversante C1->C2)
 *  3  R1 -> E1     EXTENDS:1               3      CORE_CORE (interne C2)
 *  4  D  -> S1     FIELD:1                 3      SATELLITE
 *  5  C1 -> SH     USAGE:2                 2      SHARED
 *  6  T  -> SH     FIELD:1                 3      TRANSVERSAL (bat SHARED)
 *  7  EP -> C1     USAGE:1                 1      ENTRY_POINT
 *  8  O  -> E1     USAGE:1                 1      ORPHAN
 *  9  D  -> T      FIELD:1                 3      TRANSVERSAL (bat SATELLITE)
 * 10  O  -> D      USAGE:1                 1      SATELLITE (bat ORPHAN)
 * 11  EP -> O      USAGE:1                 1      ORPHAN (bat ENTRY_POINT)
 */
class EdgeModelsTest {

    private static final String C1 = "demo.C1";
    private static final String S1 = "demo.S1";
    private static final String R1 = "demo.R1";
    private static final String E1 = "demo.E1";
    private static final String D = "demo.D";
    private static final String SH = "demo.SH";
    private static final String T = "demo.T";
    private static final String EP = "demo.EP";
    private static final String O = "demo.O";

    private static GraphEdge edge(String from, String to, double raw, Map<String, Integer> kinds) {
        return new GraphEdge(from, to, raw, kinds);
    }

    private static GraphNode node(String id, ClassType type) {
        return new GraphNode(id, id.substring(id.lastIndexOf('.') + 1), "demo", type, 0, 0, 0, 0);
    }

    private static List<GraphEdge> edges() {
        return new ArrayList<>(List.of(
                edge(C1, S1, 1, Map.of("FIELD", 1)),
                edge(S1, R1, 999, Map.of("FIELD", 1, "PARAMETER", 1)),
                edge(R1, E1, 1, Map.of("EXTENDS", 1)),
                edge(D, S1, 1, Map.of("FIELD", 1)),
                edge(C1, SH, 2, Map.of("USAGE", 2)),
                edge(T, SH, 1, Map.of("FIELD", 1)),
                edge(EP, C1, 1, Map.of("USAGE", 1)),
                edge(O, E1, 1, Map.of("USAGE", 1)),
                edge(D, T, 1, Map.of("FIELD", 1)),
                edge(O, D, 1, Map.of("USAGE", 1)),
                edge(EP, O, 1, Map.of("USAGE", 1))));
    }

    private static GraphResult graph(List<GraphEdge> edges) {
        List<GraphNode> nodes = List.of(
                node(C1, ClassType.CONTROLLER), node(S1, ClassType.SERVICE),
                node(R1, ClassType.REPOSITORY), node(E1, ClassType.ENTITY),
                node(D, ClassType.DTO), node(SH, ClassType.DTO), node(T, ClassType.SECURITY),
                node(EP, ClassType.OTHER), node(O, ClassType.DTO));
        return new GraphResult("p", nodes.size(), edges.size(), 1, List.of(), List.of(), nodes, edges);
    }

    private static Placement placement(String id, ClassType type, Category cat, String cluster) {
        return new Placement(id, id.substring(id.lastIndexOf('.') + 1), type, cat, cluster, List.of(), "");
    }

    private static ClusteringResult clustering() {
        List<Placement> placements = List.of(
                placement(C1, ClassType.CONTROLLER, Category.CLUSTER_CORE, "C1"),
                placement(S1, ClassType.SERVICE, Category.CLUSTER_CORE, "C1"),
                placement(R1, ClassType.REPOSITORY, Category.CLUSTER_CORE, "C2"),
                placement(E1, ClassType.ENTITY, Category.CLUSTER_CORE, "C2"),
                placement(D, ClassType.DTO, Category.CLUSTER_SATELLITE, "C1"),
                placement(SH, ClassType.DTO, Category.SHARED, null),
                placement(T, ClassType.SECURITY, Category.TRANSVERSAL, null),
                placement(EP, ClassType.OTHER, Category.ENTRY_POINT, null),
                placement(O, ClassType.DTO, Category.ORPHAN, null));
        List<Cluster> clusters = List.of(
                new Cluster("C1", "C1", List.of(C1, S1), List.of(D), List.of()),
                new Cluster("C2", "C2", List.of(R1, E1), List.of(), List.of()));
        return new ClusteringResult("p", 1.0, placements.size(), clusters, placements,
                List.of(), List.of(), List.of(), List.of(), List.of(),
                new WeightTotals(0, 0, 0, 0), List.of(), 0.0, 0.0, List.of());
    }

    // ------------------------------------------------------------------ Partition

    @Test
    void partitionKeepsOnlyClusterCoreClasses() {
        Partition p = Partition.fromClustering(clustering());

        assertEquals(4, p.classCount());
        assertEquals(2, p.clusterCount());
        assertEquals(java.util.Set.of(C1, S1, R1, E1), p.classes());
        assertEquals("C1", p.clusterOf(S1));
        assertEquals("C2", p.clusterOf(E1));
        assertFalse(p.contains(D), "un satellite n'est pas dans la partition");
        assertFalse(p.contains(T));
        assertEquals(java.util.Set.of(C1, S1), p.members("C1"));
    }

    @Test
    void partitionRejectsInvalidInput() {
        Map<String, String> withNull = new java.util.HashMap<>();
        withNull.put("a", null);
        assertThrows(IllegalArgumentException.class, () -> Partition.of(withNull));
        assertThrows(IllegalArgumentException.class, () -> Partition.of(Map.of("a", "C1")).clusterOf("b"));
    }

    @Test
    void partitionIsImmutable() {
        Partition p = Partition.of(Map.of("a", "C1"));
        assertThrows(UnsupportedOperationException.class, () -> p.asMap().put("b", "C2"));
        assertThrows(UnsupportedOperationException.class, () -> p.classes().add("b"));
    }

    // ------------------------------------------------------------------ CoreEdges

    @Test
    void coreEdgesKeepOnlyCoreToCoreEdges() {
        CoreEdges core = CoreEdges.build(graph(edges()), Partition.fromClustering(clustering()));

        assertEquals(3, core.size());
        assertEquals(List.of(C1 + "->" + S1, R1 + "->" + E1, S1 + "->" + R1),
                core.edges().stream().map(e -> e.from() + "->" + e.to()).toList());
        assertEquals(1, core.crossEdges().size());
        assertEquals(2, core.internalEdges().size());
        assertEquals(S1, core.crossEdges().get(0).from());
    }

    @Test
    void coreEdgesUseWeightedKindsNeverTheRawGraphWeight() {
        CoreEdges core = CoreEdges.build(graph(edges()), Partition.fromClustering(clustering()));

        WeightedCoreEdge cross = core.crossEdges().get(0);
        assertEquals(5.0, cross.weight(), 1e-9, "FIELD 3 + PARAMETER 2, pas le poids brut 999");
        assertEquals(11.0, core.totalWeight(), 1e-9);
        // Cohérence avec la méthode de l'étape 4
        assertEquals(EdgeWeightCalculator.weight(Map.of("FIELD", 1, "PARAMETER", 1)), cross.weight(), 1e-9);
    }

    @Test
    void duplicateEdgesAreRejected() {
        List<GraphEdge> dup = edges();
        dup.add(edge(C1, S1, 1, Map.of("USAGE", 1)));
        assertThrows(IllegalArgumentException.class,
                () -> CoreEdges.build(graph(dup), Partition.fromClustering(clustering())));
    }

    @Test
    void edgeWithNullKindsHasZeroWeight() {
        GraphResult g = graph(List.of(edge(C1, S1, 7, null)));
        CoreEdges core = CoreEdges.build(g, Partition.fromClustering(clustering()));
        assertEquals(1, core.size());
        assertEquals(0.0, core.edges().get(0).weight(), 1e-9);
    }

    // ------------------------------------------------------------------ EdgeCompartments

    @Test
    void compartmentTotalsMatchTheHandComputedValues() {
        CompartmentBreakdown b = EdgeCompartments.classify(graph(edges()), clustering());

        assertEquals(11, b.totalEdges());
        assertEquals(26.0, b.totalWeight(), 1e-9);

        assertTotals(b, Compartment.TRANSVERSAL, 2, 6.0);
        assertTotals(b, Compartment.SHARED, 1, 2.0);
        assertTotals(b, Compartment.SATELLITE, 2, 4.0);
        assertTotals(b, Compartment.ORPHAN, 2, 2.0);
        assertTotals(b, Compartment.ENTRY_POINT, 1, 1.0);
        assertTotals(b, Compartment.CORE_CORE, 3, 11.0);
    }

    private static void assertTotals(CompartmentBreakdown b, Compartment c, int count, double weight) {
        assertEquals(count, b.totalsOf(c).edgeCount(), "arêtes " + c);
        assertEquals(weight, b.totalsOf(c).weight(), 1e-9, "poids " + c);
    }

    @Test
    void priorityDecidesWhenTheTwoEndsDiffer() {
        CompartmentBreakdown b = EdgeCompartments.classify(graph(edges()), clustering());

        assertEquals(Compartment.TRANSVERSAL, compartment(b, T, SH));
        assertEquals(Compartment.TRANSVERSAL, compartment(b, D, T));
        assertEquals(Compartment.SATELLITE, compartment(b, O, D));
        assertEquals(Compartment.ORPHAN, compartment(b, EP, O));
        assertEquals(Compartment.ENTRY_POINT, compartment(b, EP, C1));
        assertEquals(Compartment.SATELLITE, compartment(b, D, S1), "satellite -> CORE n'est pas CORE_CORE");
    }

    private static Compartment compartment(CompartmentBreakdown b, String from, String to) {
        return b.edges().stream().filter(e -> e.from().equals(from) && e.to().equals(to))
                .findFirst().orElseThrow().compartment();
    }

    @Test
    void edgesAndWeightsAreConserved() {
        GraphResult g = graph(edges());
        CompartmentBreakdown b = EdgeCompartments.classify(g, clustering());

        // Recalcul indépendant du total, sans passer par EdgeCompartments
        double expected = 0;
        for (GraphEdge e : g.edges()) {
            expected += EdgeWeightCalculator.weight(e.kinds());
        }
        assertEquals(g.edges().size(), b.totals().stream().mapToInt(t -> t.edgeCount()).sum());
        assertEquals(expected, b.totals().stream().mapToDouble(t -> t.weight()).sum(), 1e-9);
        assertEquals(expected, b.totalWeight(), 1e-9);
    }

    @Test
    void everyCompartmentIsListedInPriorityOrderEvenWhenEmpty() {
        GraphResult g = graph(List.of(edge(C1, S1, 1, Map.of("FIELD", 1))));
        CompartmentBreakdown b = EdgeCompartments.classify(g, clustering());

        assertEquals(List.of(Compartment.values()),
                b.totals().stream().map(t -> t.compartment()).toList());
        assertTotals(b, Compartment.TRANSVERSAL, 0, 0.0);
        assertTotals(b, Compartment.CORE_CORE, 1, 3.0);
    }

    @Test
    void coreCoreCompartmentMatchesCoreEdges() {
        GraphResult g = graph(edges());
        CompartmentBreakdown b = EdgeCompartments.classify(g, clustering());
        CoreEdges core = CoreEdges.build(g, Partition.fromClustering(clustering()));

        assertEquals(core.size(), b.totalsOf(Compartment.CORE_CORE).edgeCount());
        assertEquals(core.totalWeight(), b.totalsOf(Compartment.CORE_CORE).weight(), 1e-9);
    }

    @Test
    void unknownEndpointIsRejected() {
        GraphResult g = graph(List.of(edge(C1, "demo.Ghost", 1, Map.of("FIELD", 1))));
        assertThrows(IllegalArgumentException.class, () -> EdgeCompartments.classify(g, clustering()));
    }

    @Test
    void resultDoesNotDependOnInputEdgeOrder() {
        CompartmentBreakdown reference = EdgeCompartments.classify(graph(edges()), clustering());
        for (long seed = 0; seed < 10; seed++) {
            List<GraphEdge> shuffled = edges();
            Collections.shuffle(shuffled, new Random(seed));
            assertEquals(reference, EdgeCompartments.classify(graph(shuffled), clustering()), "seed " + seed);
            assertEquals(CoreEdges.build(graph(edges()), Partition.fromClustering(clustering())),
                    CoreEdges.build(graph(shuffled), Partition.fromClustering(clustering())), "seed " + seed);
        }
        assertTrue(reference.edges().size() == 11);
    }
}
