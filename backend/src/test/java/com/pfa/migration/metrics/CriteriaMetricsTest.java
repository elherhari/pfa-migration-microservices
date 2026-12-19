package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

/**
 * Exemple fait main (poids = nombre de USAGE, donc weight(kinds) = w) :
 *  P = p1..p4 : 6 arêtes internes de poids 5 (total 30)
 *  Q = q1..q3 : 3 arêtes internes de poids 2 (total 6)
 *  R = r1, r2 : 1 arête interne de poids 3
 *  traversantes : p1->q1 (10) et r1->q2 (3)
 *  cohésion P = 30/40 = 0,75 ; Q = 6/19 ; R = 3/6 = 0,5 ; moyenne = 0,5219298
 *  couplage = 1 - 2/12 = 0,8333333
 *  dépendances : liens P->Q, R->Q ; n = 3 ; densité 2/6 ; aucun cycle -> 1/3 x 2/3 + 2/3 = 0,8888889
 *  avec q3->p4 en plus : densité 3/6 ; cycle {P,Q} (2 clusters sur 3) -> 1/3 x 0,5 + 2/3 x 1/3 = 0,3888889
 */
class CriteriaMetricsTest {

    private record E(String from, String to, int w) {
    }

    private static CoreEdges core(Map<String, String> clusters, List<E> edges) {
        List<GraphEdge> ge = new ArrayList<>();
        for (E e : edges) {
            ge.add(new GraphEdge(e.from(), e.to(), 0, Map.of("USAGE", e.w())));
        }
        GraphResult g = new GraphResult("p", 0, ge.size(), 1, List.of(), List.of(), List.of(), ge);
        return CoreEdges.build(g, Partition.of(clusters));
    }

    private static Map<String, String> exampleClusters() {
        Map<String, String> m = new TreeMap<>();
        for (String c : List.of("p1", "p2", "p3", "p4")) {
            m.put(c, "P");
        }
        for (String c : List.of("q1", "q2", "q3")) {
            m.put(c, "Q");
        }
        for (String c : List.of("r1", "r2")) {
            m.put(c, "R");
        }
        return m;
    }

    private static List<E> exampleEdges() {
        return new ArrayList<>(List.of(
                new E("p1", "p2", 5), new E("p2", "p3", 5), new E("p3", "p4", 5),
                new E("p1", "p3", 5), new E("p2", "p4", 5), new E("p1", "p4", 5),
                new E("q1", "q2", 2), new E("q2", "q3", 2), new E("q1", "q3", 2),
                new E("r1", "r2", 3),
                new E("p1", "q1", 10), new E("r1", "q2", 3)));
    }

    // ------------------------------------------------------------------ cohésion

    @Test
    void cohesionMatchesTheHandComputedExample() {
        CohesionMetric.Result r = CohesionMetric.compute(core(exampleClusters(), exampleEdges()));

        assertEquals(3, r.clusters().size());
        CohesionMetric.ClusterCohesion p = r.clusters().get(0);
        CohesionMetric.ClusterCohesion q = r.clusters().get(1);
        CohesionMetric.ClusterCohesion rr = r.clusters().get(2);
        assertEquals("P", p.clusterId());
        assertEquals(30.0, p.wInt(), 1e-9);
        assertEquals(10.0, p.wExt(), 1e-9);
        assertEquals(0.75, p.cohesion(), 1e-9);
        assertEquals(6.0, q.wInt(), 1e-9);
        assertEquals(13.0, q.wExt(), 1e-9, "p1->q1 (10) + r1->q2 (3) comptent pour Q");
        assertEquals(6.0 / 19.0, q.cohesion(), 1e-9);
        assertEquals(3.0, rr.wInt(), 1e-9);
        assertEquals(3.0, rr.wExt(), 1e-9);
        assertEquals(0.5, rr.cohesion(), 1e-9);
        assertEquals((0.75 + 6.0 / 19.0 + 0.5) / 3.0, r.value(), 1e-9);
        assertTrue(r.warnings().isEmpty());
    }

    @Test
    void clusterWithoutLinksIsExcludedFromTheAverageAndReported() {
        Map<String, String> clusters = new TreeMap<>(Map.of("a", "A", "b", "A", "z", "Z"));
        CohesionMetric.Result r = CohesionMetric.compute(core(clusters, List.of(new E("a", "b", 4))));

        assertEquals(1.0, r.value(), 1e-9, "seul A compte : 4 / (4 + 0)");
        assertNull(r.clusters().get(1).cohesion());
        assertEquals("Z", r.clusters().get(1).clusterId());
        assertEquals(1, r.warnings().size());
        assertTrue(r.warnings().get(0).contains("Z"));
    }

    @Test
    void cohesionIsNotApplicableWithoutEdges() {
        CohesionMetric.Result r = CohesionMetric.compute(core(Map.of("a", "A", "b", "B"), List.of()));
        assertNull(r.value());
        assertFalse(r.warnings().isEmpty());
    }

    // ------------------------------------------------------------------ couplage

    @Test
    void couplingMatchesTheHandComputedExample() {
        CouplingMetric.Result r = CouplingMetric.compute(core(exampleClusters(), exampleEdges()));
        assertEquals(12, r.totalEdges());
        assertEquals(2, r.crossEdges());
        assertEquals(1.0 - 2.0 / 12.0, r.value(), 1e-9);
    }

    @Test
    void couplingCountsEdgesNotWeights() {
        Map<String, String> clusters = Map.of("a", "A", "b", "A", "c", "B");
        List<E> edges = List.of(new E("a", "b", 1), new E("b", "a", 1), new E("a", "c", 100), new E("b", "c", 1));
        CouplingMetric.Result r = CouplingMetric.compute(core(clusters, edges));
        assertEquals(0.5, r.value(), 1e-9, "2 arêtes traversantes sur 4, quel que soit leur poids");
    }

    @Test
    void couplingIsNotApplicableWithoutEdges() {
        CouplingMetric.Result r = CouplingMetric.compute(core(Map.of("a", "A"), List.of()));
        assertNull(r.value());
        assertFalse(r.warnings().isEmpty());
    }

    // ------------------------------------------------------------------ dépendances entre groupes

    @Test
    void acyclicClusterGraph() {
        GroupDependencyMetric.Result r = GroupDependencyMetric.compute(core(exampleClusters(), exampleEdges()));

        assertEquals(2, r.links().size());
        assertEquals("P", r.links().get(0).from());
        assertEquals("Q", r.links().get(0).to());
        assertEquals(1, r.links().get(0).edgeCount());
        assertEquals(10.0, r.links().get(0).weight(), 1e-9);
        assertEquals(6, r.possibleLinks());
        assertEquals(1.0 / 3.0, r.density(), 1e-9);
        assertEquals(0, r.clustersInCycle());
        assertEquals(1.0 / 3.0 * (2.0 / 3.0) + 2.0 / 3.0, r.value(), 1e-9);
        assertTrue(r.cyclicGroups().isEmpty());
    }

    @Test
    void twoClustersInACycle() {
        List<E> edges = exampleEdges();
        edges.add(new E("q3", "p4", 1));
        GroupDependencyMetric.Result r = GroupDependencyMetric.compute(core(exampleClusters(), edges));

        assertEquals(3, r.links().size());
        assertEquals(0.5, r.density(), 1e-9);
        assertEquals(2, r.clustersInCycle());
        assertEquals(List.of(List.of("P", "Q")), r.cyclicGroups());
        assertEquals(1.0 / 3.0 * 0.5 + 2.0 / 3.0 * (1.0 / 3.0), r.value(), 1e-9);
    }

    @Test
    void threeClustersInACycle() {
        Map<String, String> clusters = Map.of("a", "A", "b", "B", "c", "C");
        List<E> edges = List.of(new E("a", "b", 1), new E("b", "c", 1), new E("c", "a", 1));
        GroupDependencyMetric.Result r = GroupDependencyMetric.compute(core(clusters, edges));

        assertEquals(3, r.clustersInCycle());
        assertEquals(List.of(List.of("A", "B", "C")), r.cyclicGroups());
        assertEquals(1.0 / 3.0 * 0.5, r.value(), 1e-9, "densité 3/6, tous en cycle");
    }

    @Test
    void isolatedClusterCountsInNAndIsReported() {
        Map<String, String> clusters = Map.of("a", "A", "b", "B", "z", "Z");
        GroupDependencyMetric.Result r = GroupDependencyMetric.compute(core(clusters, List.of(new E("a", "b", 1))));

        assertEquals(3, r.clusterCount());
        assertEquals(1.0 / 6.0, r.density(), 1e-9);
        assertEquals(1.0 / 3.0 * (5.0 / 6.0) + 2.0 / 3.0, r.value(), 1e-9);
        assertEquals(1, r.warnings().size());
        assertTrue(r.warnings().get(0).contains("Z"));
    }

    @Test
    void singleClusterIsNotApplicable() {
        GroupDependencyMetric.Result r = GroupDependencyMetric.compute(
                core(Map.of("a", "A", "b", "A"), List.of(new E("a", "b", 1))));
        assertNull(r.value());
        assertNull(r.density());
        assertEquals(0, r.possibleLinks());
    }

    // ------------------------------------------------------------------ reproductibilité et propriétés

    @Test
    void resultsDoNotDependOnEdgeOrder() {
        List<E> base = exampleEdges();
        base.add(new E("q3", "p4", 1));
        CoreEdges ref = core(exampleClusters(), base);
        for (long seed = 0; seed < 10; seed++) {
            List<E> shuffled = new ArrayList<>(base);
            Collections.shuffle(shuffled, new Random(seed));
            CoreEdges other = core(exampleClusters(), shuffled);
            assertEquals(CohesionMetric.compute(ref), CohesionMetric.compute(other), "cohésion, seed " + seed);
            assertEquals(CouplingMetric.compute(ref), CouplingMetric.compute(other), "couplage, seed " + seed);
            assertEquals(GroupDependencyMetric.compute(ref), GroupDependencyMetric.compute(other),
                    "dépendances, seed " + seed);
        }
    }

    @Test
    void randomGraphsKeepInvariantsAgainstAnIndependentRecomputation() {
        Random rnd = new Random(42);
        for (int t = 0; t < 100; t++) {
            int n = 2 + rnd.nextInt(11);
            int k = 1 + rnd.nextInt(4);
            Map<String, String> clusters = new TreeMap<>();
            for (int i = 0; i < n; i++) {
                clusters.put(String.format("n%02d", i), "K" + rnd.nextInt(k));
            }
            Set<String> used = new HashSet<>();
            List<E> edges = new ArrayList<>();
            int m = rnd.nextInt(n * 3);
            for (int i = 0; i < m; i++) {
                String a = String.format("n%02d", rnd.nextInt(n));
                String b = String.format("n%02d", rnd.nextInt(n));
                if (!a.equals(b) && used.add(a + ">" + b)) {
                    edges.add(new E(a, b, 1 + rnd.nextInt(5)));
                }
            }
            CoreEdges core = core(clusters, edges);

            // recalcul indépendant
            Map<String, Double> in = new TreeMap<>();
            Map<String, Double> out = new TreeMap<>();
            new TreeSet<>(clusters.values()).forEach(c -> {
                in.put(c, 0.0);
                out.put(c, 0.0);
            });
            int cross = 0;
            for (E e : edges) {
                String a = clusters.get(e.from());
                String b = clusters.get(e.to());
                if (a.equals(b)) {
                    in.merge(a, (double) e.w(), Double::sum);
                } else {
                    cross++;
                    out.merge(a, (double) e.w(), Double::sum);
                    out.merge(b, (double) e.w(), Double::sum);
                }
            }

            CohesionMetric.Result coh = CohesionMetric.compute(core);
            for (CohesionMetric.ClusterCohesion c : coh.clusters()) {
                assertEquals(in.get(c.clusterId()), c.wInt(), 1e-9, "Wint, t=" + t);
                assertEquals(out.get(c.clusterId()), c.wExt(), 1e-9, "Wext, t=" + t);
                if (c.cohesion() != null) {
                    assertTrue(c.cohesion() >= 0 && c.cohesion() <= 1, "cohésion dans [0,1], t=" + t);
                }
            }
            if (coh.value() != null) {
                assertTrue(coh.value() >= 0 && coh.value() <= 1, "t=" + t);
            }

            CouplingMetric.Result cp = CouplingMetric.compute(core);
            assertEquals(cross, cp.crossEdges(), "t=" + t);
            if (edges.isEmpty()) {
                assertNull(cp.value(), "t=" + t);
            } else {
                assertEquals(1.0 - (double) cross / edges.size(), cp.value(), 1e-9, "t=" + t);
            }

            GroupDependencyMetric.Result gd = GroupDependencyMetric.compute(core);
            if (new HashSet<>(clusters.values()).size() < 2) {
                assertNull(gd.value(), "t=" + t);
            } else {
                assertNotNull(gd.value(), "t=" + t);
                assertTrue(gd.value() >= -1e-9 && gd.value() <= 1 + 1e-9, "t=" + t);
            }
        }
    }
}