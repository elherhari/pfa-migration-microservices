package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.clustering.ClusteringModels.WeightTotals;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.Compartment;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.junit.jupiter.api.Test;

/**
 * Scénario fait main (poids brut des arêtes = 0 : tout calcul qui l'utiliserait serait faux).
 * Clusters : K1 {c1 s1 r1 e1 + satellite d}, K2 {c2 s2 r2 e2}, K3 {x}. sh = SHARED, t = SECURITY, ep = entrée.
 *
 *  arête          kinds                  poids  compartiment
 *  c1->s1         FIELD:1                3      CORE
 *  s1->r1         FIELD:1                3      CORE
 *  r1->e1         EXTENDS:1              3      CORE
 *  c2->s2         FIELD:1                3      CORE
 *  s2->r2         FIELD:1                3      CORE
 *  r2->e2         EXTENDS:1              3      CORE
 *  s1->r2         FIELD:1,PARAMETER:1    5      CORE traversante K1->K2
 *  s1->x          USAGE:1                1      CORE traversante K1->K3
 *  r2->x          USAGE:2                2      CORE traversante K2->K3
 *  d->s1          FIELD:1                3      SATELLITE (même cluster)
 *  d->e2          USAGE:1                1      SATELLITE (K1 vers K2)
 *  c1->sh         USAGE:2                2      SHARED (cluster K1)
 *  t->sh          FIELD:1                3      TRANSVERSAL (sans cluster)
 *  t->c2          FIELD:1                3      TRANSVERSAL (cluster K2)
 *  ep->c1         USAGE:1                1      ENTRY_POINT
 *  Total : 15 arêtes, poids 39 ; CORE : 9 arêtes, poids 26, dont 3 traversantes.
 *
 *  cohésion : K1 9/15 = 0,6 ; K2 9/16 = 0,5625 ; K3 0/3 = 0 ; moyenne 0,3875
 *  couplage : 1 - 3/9 = 0,6666667
 *  dépendances : liens K1->K2, K1->K3, K2->K3 ; n=3 ; densité 0,5 ; aucun cycle -> 1/3 x 0,5 + 2/3 = 0,8333333
 *  chaînes : c1-s1-r1-e1 (K1), c1-s1-r2-e2 (mixte), c2-s2-r2-e2 (K2) -> couples 1, 0, 1 -> 0,6666667
 *  score = 30 x 0,3875 + 30 x 0,6666667 + 20 x 0,8333333 + 20 x 0,6666667 = 61,625
 */
class MetricsPipelineTest {

    private static final String P = "demo.";

    private record N(String name, ClassType type, Category cat, String cluster) {
    }

    private record Ed(String from, String to, Map<String, Integer> kinds) {
    }

    private static final List<N> NODES = List.of(
            new N("c1", ClassType.CONTROLLER, Category.CLUSTER_CORE, "K1"),
            new N("s1", ClassType.SERVICE, Category.CLUSTER_CORE, "K1"),
            new N("r1", ClassType.REPOSITORY, Category.CLUSTER_CORE, "K1"),
            new N("e1", ClassType.ENTITY, Category.CLUSTER_CORE, "K1"),
            new N("c2", ClassType.CONTROLLER, Category.CLUSTER_CORE, "K2"),
            new N("s2", ClassType.SERVICE, Category.CLUSTER_CORE, "K2"),
            new N("r2", ClassType.REPOSITORY, Category.CLUSTER_CORE, "K2"),
            new N("e2", ClassType.ENTITY, Category.CLUSTER_CORE, "K2"),
            new N("x", ClassType.ENTITY, Category.CLUSTER_CORE, "K3"),
            new N("d", ClassType.DTO, Category.CLUSTER_SATELLITE, "K1"),
            new N("sh", ClassType.DTO, Category.SHARED, null),
            new N("t", ClassType.SECURITY, Category.TRANSVERSAL, null),
            new N("ep", ClassType.OTHER, Category.ENTRY_POINT, null));

    private static List<Ed> edges(Map<String, Integer> repoToEntity) {
        return new ArrayList<>(List.of(
                new Ed("c1", "s1", Map.of("FIELD", 1)), new Ed("s1", "r1", Map.of("FIELD", 1)),
                new Ed("r1", "e1", repoToEntity), new Ed("c2", "s2", Map.of("FIELD", 1)),
                new Ed("s2", "r2", Map.of("FIELD", 1)), new Ed("r2", "e2", repoToEntity),
                new Ed("s1", "r2", Map.of("FIELD", 1, "PARAMETER", 1)),
                new Ed("s1", "x", Map.of("USAGE", 1)), new Ed("r2", "x", Map.of("USAGE", 2)),
                new Ed("d", "s1", Map.of("FIELD", 1)), new Ed("d", "e2", Map.of("USAGE", 1)),
                new Ed("c1", "sh", Map.of("USAGE", 2)), new Ed("t", "sh", Map.of("FIELD", 1)),
                new Ed("t", "c2", Map.of("FIELD", 1)), new Ed("ep", "c1", Map.of("USAGE", 1))));
    }

    private static GraphResult graph(List<Ed> eds) {
        List<GraphNode> nodes = new ArrayList<>();
        for (N n : NODES) {
            nodes.add(new GraphNode(P + n.name(), n.name(), "demo", n.type(), 0, 0, 0, 0));
        }
        List<GraphEdge> ge = new ArrayList<>();
        for (Ed e : eds) {
            ge.add(new GraphEdge(P + e.from(), P + e.to(), 0, e.kinds()));
        }
        return new GraphResult("p", nodes.size(), ge.size(), 1, List.of(), List.of(), nodes, ge);
    }

    private static ClusteringResult clustering() {
        List<Placement> pl = new ArrayList<>();
        for (N n : NODES) {
            pl.add(new Placement(P + n.name(), n.name(), n.type(), n.cat(), n.cluster(), List.of(), ""));
        }
        List<Cluster> clusters = List.of(
                new Cluster("K1", "K1", List.of(P + "c1", P + "s1", P + "r1", P + "e1"), List.of(P + "d"), List.of()),
                new Cluster("K2", "K2", List.of(P + "c2", P + "s2", P + "r2", P + "e2"), List.of(), List.of()),
                new Cluster("K3", "K3", List.of(P + "x"), List.of(), List.of()));
        return new ClusteringResult("p", 1.0, pl.size(), clusters, pl, List.of(), List.of(), List.of(),
                List.of(), List.of(), new WeightTotals(0, 0, 0, 0), List.of(), 0.0, 0.0, List.of());
    }

    private static ScoreCalculator.Criterion criterion(MetricsResult r, String key) {
        return r.score().criteria().stream().filter(c -> c.key().equals(key)).findFirst().orElseThrow();
    }

    private static MetricsResult run() {
        return MetricsPipeline.run(graph(edges(Map.of("EXTENDS", 1))), clustering());
    }

    @Test
    void criteriaAndScoreMatchTheHandComputedValues() {
        MetricsResult r = run();

        assertEquals(3, r.clusterCount());
        assertEquals(9, r.coreClassCount());
        assertEquals(0.6, r.clusters().get(0).cohesion(), 1e-9);
        assertEquals(9.0, r.clusters().get(0).wInt(), 1e-9);
        assertEquals(6.0, r.clusters().get(0).wExt(), 1e-9);
        assertEquals(0.5625, r.clusters().get(1).cohesion(), 1e-9);
        assertEquals(0.0, r.clusters().get(2).cohesion(), 1e-9);
        assertEquals(0.3875, criterion(r, ScoreCalculator.COHESION).value(), 1e-9);
        assertEquals(2.0 / 3.0, criterion(r, ScoreCalculator.COUPLING).value(), 1e-9);
        assertEquals(5.0 / 6.0, criterion(r, ScoreCalculator.GROUP_DEPENDENCIES).value(), 1e-9);
        assertEquals(2.0 / 3.0, criterion(r, ScoreCalculator.FUNCTIONAL_COHERENCE).value(), 1e-9);
        assertEquals(61.625, r.score().total(), 1e-9);

        double recomputed = 0;
        for (ScoreCalculator.Criterion c : r.score().criteria()) {
            recomputed += c.appliedWeight() * c.value();
        }
        assertEquals(recomputed, r.score().total(), 1e-9, "score = somme(poids appliqué x valeur)");
        assertEquals(100.0, r.score().appliedWeights().values().stream().mapToDouble(Double::doubleValue).sum(), 1e-9);
    }

    @Test
    void coherenceDetailAndCoverage() {
        FunctionalCoherenceMetric.Result c = run().coherence();
        assertEquals(3, c.chainCount());
        assertEquals(3, c.coupleCount());
        assertTrue(c.lowSample());
        assertEquals(2, c.controllersInChains());
        assertEquals(2, c.controllerCount());
        assertEquals(2, c.entitiesInChains());
        assertEquals(3, c.entityCount());
    }

    @Test
    void compartmentsAndCrossEdgesByTypePair() {
        MetricsResult r = run();
        assertEquals(15, r.edges().totalEdges());
        assertEquals(39.0, r.edges().totalWeight(), 1e-9);
        for (var t : r.edges().compartments()) {
            switch (t.compartment()) {
                case CORE_CORE -> assertTotals(t, 9, 26.0);
                case SATELLITE -> assertTotals(t, 2, 4.0);
                case SHARED -> assertTotals(t, 1, 2.0);
                case TRANSVERSAL -> assertTotals(t, 2, 6.0);
                case ENTRY_POINT -> assertTotals(t, 1, 1.0);
                case ORPHAN -> assertTotals(t, 0, 0.0);
            }
        }
        assertEquals(Map.of("SERVICE->REPOSITORY", 1, "SERVICE->ENTITY", 1, "REPOSITORY->ENTITY", 1),
                r.edges().crossEdgesByTypePair());
    }

    private static void assertTotals(MetricsModels.CompartmentTotals t, int count, double weight) {
        assertEquals(count, t.edgeCount(), "arêtes " + t.compartment());
        assertEquals(weight, t.weight(), 1e-9, "poids " + t.compartment());
    }

    @Test
    void outsideStatisticsAreSeparatedAndConserved() {
        MetricsResult.OutsideStats o = run().outside();
        assertEquals(1, o.shared().classCount());
        assertEquals(1, o.shared().edgeCount());
        assertEquals(2.0, o.shared().weight(), 1e-9);
        assertEquals(1, o.shared().perCluster().get("K1").edgeCount());
        assertEquals(0, o.shared().unattributed().edgeCount());
        assertEquals(1, o.transversal().classCount());
        assertEquals(2, o.transversal().edgeCount());
        assertEquals(6.0, o.transversal().weight(), 1e-9);
        assertEquals(1, o.transversal().perCluster().get("K2").edgeCount());
        assertEquals(1, o.transversal().unattributed().edgeCount());
        assertEquals(3.0, o.transversal().unattributed().weight(), 1e-9);
        assertEquals(1, o.satelliteCrossCluster().edgeCount());
        assertEquals(1.0, o.satelliteCrossCluster().weight(), 1e-9);
    }

    @Test
    void bridgesTouchAtLeastTwoClusters() {
        MetricsResult.BridgeSummary b = run().bridges();
        assertEquals(3, b.totalCrossEdges());
        assertEquals(List.of(P + "r2", P + "s1", P + "x"),
                b.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList());
        assertTrue(b.bridges().stream().allMatch(x -> x.touchedClusters() >= 2));
        assertEquals(ClassType.REPOSITORY, b.bridges().get(0).type());
    }

    @Test
    void bridgeFilterIsAppliedBeforeTheLimit() {
        List<BridgeClassDetector.BridgeClass> in = new ArrayList<>();
        // deux classes très liées mais à UN SEUL autre cluster : elles passeraient en tête sans le filtre
        in.add(bridge("a1", 9, 90, 1));
        in.add(bridge("a2", 9, 80, 1));
        for (int i = 1; i <= 6; i++) {
            in.add(bridge("b" + i, 3, 10 - i, 2));
        }
        MetricsResult.BridgeSummary s = MetricsPipeline.selectBridges(in, 20, 5);

        assertEquals(6, s.candidateCount());
        assertEquals(List.of("b1", "b2", "b3", "b4", "b5"),
                s.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList());
    }

    private static BridgeClassDetector.BridgeClass bridge(String id, int edges, double weight, int touched) {
        return new BridgeClassDetector.BridgeClass(id, id, ClassType.SERVICE, "K1", edges, weight, touched, 0.1);
    }

    @Test
    void notApplicableCriterionIsNullNeverZeroAndWeightsAreRenormalised() {
        // r->e en FIELD (poids 3 comme EXTENDS) : aucune chaîne complète, les autres valeurs ne changent pas
        MetricsResult r = MetricsPipeline.run(graph(edges(Map.of("FIELD", 1))), clustering());

        ScoreCalculator.Criterion coherence = criterion(r, ScoreCalculator.FUNCTIONAL_COHERENCE);
        assertFalse(coherence.applicable());
        assertNull(coherence.value());
        assertNull(coherence.appliedWeight());
        assertEquals(37.5, criterion(r, ScoreCalculator.COHESION).appliedWeight(), 1e-9);
        assertEquals(25.0, criterion(r, ScoreCalculator.GROUP_DEPENDENCIES).appliedWeight(), 1e-9);
        double expected = 37.5 * 0.3875 + 37.5 * (2.0 / 3.0) + 25.0 * (5.0 / 6.0);
        assertEquals(expected, r.score().total(), 1e-9);
        assertFalse(r.score().appliedWeights().containsKey(ScoreCalculator.FUNCTIONAL_COHERENCE));
    }

    @Test
    void baselinesAreComputedWithoutAnySuperiorityAssumption() {
        MetricsResult r = run();
        assertEquals(List.of("MONOLITH", "TECHNICAL", "RANDOM"),
                r.baselines().stream().map(BaselinePartitions.BaselineResult::name).toList());
        BaselinePartitions.BaselineResult mono = r.baselines().get(0);
        assertTrue(mono.degenerate());
        assertNull(mono.score(), "un monolithe n'a pas de score");
        assertEquals(4, r.baselines().get(1).clusterCount());
        assertEquals(100, r.baselines().get(2).drawsTotal());
        assertEquals(r.baselines(), run().baselines(), "tirages aléatoires reproductibles (graine fixe)");
    }

    @Test
    void resultDoesNotDependOnInputOrder() {
        MetricsResult reference = run();
        for (long seed = 0; seed < 10; seed++) {
            GraphResult g = graph(edges(Map.of("EXTENDS", 1)));
            List<GraphNode> nodes = new ArrayList<>(g.nodes());
            List<GraphEdge> ge = new ArrayList<>(g.edges());
            Collections.shuffle(nodes, new Random(seed));
            Collections.shuffle(ge, new Random(seed + 100));
            GraphResult shuffled = new GraphResult(g.projectId(), g.nodeCount(), g.edgeCount(),
                    g.weaklyConnectedComponents(), g.cyclicGroups(), g.isolatedNodes(), nodes, ge);
            assertEquals(reference, MetricsPipeline.run(shuffled, clustering()), "seed " + seed);
        }
    }

    @Test
    void inconsistentGraphAndClusteringAreRejected() {
        ClusteringResult c = clustering();
        GraphResult g = graph(edges(Map.of("EXTENDS", 1)));

        GraphResult otherProject = new GraphResult("autre", g.nodeCount(), g.edgeCount(), 1, List.of(),
                List.of(), g.nodes(), g.edges());
        assertThrows(IllegalStateException.class, () -> MetricsPipeline.run(otherProject, c));

        List<GraphNode> missing = new ArrayList<>(g.nodes());
        missing.removeIf(n -> n.id().equals(P + "x"));
        GraphResult withoutX = new GraphResult("p", missing.size(), 0, 1, List.of(), List.of(), missing, List.of());
        assertThrows(IllegalStateException.class, () -> MetricsPipeline.run(withoutX, c));

        List<GraphNode> retyped = new ArrayList<>(g.nodes());
        GraphNode first = retyped.get(0);
        retyped.set(0, new GraphNode(first.id(), first.label(), "demo", ClassType.SERVICE, 0, 0, 0, 0));
        GraphResult wrongType = new GraphResult("p", retyped.size(), 0, 1, List.of(), List.of(), retyped, List.of());
        assertThrows(IllegalStateException.class, () -> MetricsPipeline.run(wrongType, c));
    }
}
