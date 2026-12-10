package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import org.jgrapht.alg.clustering.UndirectedModularityMeasurer;
import org.jgrapht.graph.DefaultWeightedEdge;
import org.jgrapht.graph.SimpleWeightedGraph;
import org.junit.jupiter.api.Test;

class LouvainClusteringTest {

    // Scénario : le cycle A<->B relie deux zones fortement liées à X et à Y.
    private static final List<String> CORE = List.of("A", "B", "X", "Y", "Z", "W");
    private static final List<List<String>> CYCLES = List.of(List.of("A", "B"));
    private static final List<WeightedEdge> EDGES = List.of(
            new WeightedEdge("A", "B", 1), new WeightedEdge("B", "A", 1),
            new WeightedEdge("A", "X", 20), new WeightedEdge("X", "A", 20),
            new WeightedEdge("B", "Y", 20), new WeightedEdge("Y", "B", 20),
            new WeightedEdge("X", "Y", 1),
            new WeightedEdge("Z", "W", 9), new WeightedEdge("W", "Z", 9),
            new WeightedEdge("Z", "A", 1));

    private List<Set<String>> run(List<WeightedEdge> edges) {
        CycleContractor.Contraction c = CycleContractor.contract(CORE, CYCLES, edges);
        return c.expand(LouvainClusterer.cluster(c.graph(), 1.0).communities());
    }

    @Test
    void twoDenseGroupsAreSeparated() {
        WeightedUndirectedGraph g = new WeightedUndirectedGraph();
        g.addEdge("A", "B", 5);
        g.addEdge("B", "C", 5);
        g.addEdge("A", "C", 5);
        g.addEdge("D", "E", 5);
        g.addEdge("E", "F", 5);
        g.addEdge("D", "F", 5);
        g.addEdge("C", "D", 1);

        LouvainClusterer.Result r = LouvainClusterer.cluster(g, 1.0);

        assertEquals(2, r.communities().size());
        assertEquals(Set.of("A", "B", "C"), r.communities().get(0));
        assertEquals(Set.of("D", "E", "F"), r.communities().get(1));
        assertTrue(r.modularity() > 0.3);
    }

    @Test
    void cyclicGroupMembersStayTogetherEvenWhenPulledApart() {
        List<Set<String>> parts = run(EDGES);
        assertTrue(parts.stream().anyMatch(p -> p.contains("A") && p.contains("B")));
    }

    @Test
    void everyClassBelongsToExactlyOneCluster() {
        List<Set<String>> parts = run(EDGES);
        Set<String> seen = new HashSet<>();
        int total = 0;
        for (Set<String> p : parts) {
            total += p.size();
            seen.addAll(p);
        }
        assertEquals(CORE.size(), total);
        assertEquals(new HashSet<>(CORE), seen);
    }

    @Test
    void resultDoesNotDependOnEdgeOrder() {
        List<Set<String>> reference = run(EDGES);
        for (int seed = 0; seed < 20; seed++) {
            List<WeightedEdge> shuffled = new ArrayList<>(EDGES);
            Collections.shuffle(shuffled, new Random(seed));
            assertEquals(reference, run(shuffled), "seed " + seed);
        }
    }

    @Test
    void contractedModularityEqualsModularityOnOriginalGraph() {
        CycleContractor.Contraction c = CycleContractor.contract(CORE, CYCLES, EDGES);
        LouvainClusterer.Result r = LouvainClusterer.cluster(c.graph(), 1.0);

        WeightedUndirectedGraph original = new WeightedUndirectedGraph();
        CORE.forEach(original::addNode);
        EDGES.forEach(e -> original.addEdge(e.from(), e.to(), e.weight()));

        double q = LouvainClusterer.modularity(original, c.expand(r.communities()), 1.0);
        assertEquals(r.modularity(), q, 1e-9);
    }

    @Test
    void modularityMatchesJGraphTMeasurer() {
        SimpleWeightedGraph<String, DefaultWeightedEdge> jg =
                new SimpleWeightedGraph<>(DefaultWeightedEdge.class);
        CORE.forEach(jg::addVertex);
        for (WeightedEdge e : EDGES) {
            DefaultWeightedEdge existing = jg.getEdge(e.from(), e.to());
            if (existing == null) {
                DefaultWeightedEdge created = jg.addEdge(e.from(), e.to());
                jg.setEdgeWeight(created, e.weight());
            } else {
                jg.setEdgeWeight(existing, jg.getEdgeWeight(existing) + e.weight());
            }
        }
        CycleContractor.Contraction c = CycleContractor.contract(CORE, CYCLES, EDGES);
        LouvainClusterer.Result r = LouvainClusterer.cluster(c.graph(), 1.0);
        List<Set<String>> parts = c.expand(r.communities());

        double reference = new UndirectedModularityMeasurer<>(jg).modularity(parts);
        assertEquals(reference, r.modularity(), 1e-9);
    }

    @Test
    void randomGraphsKeepInvariants() {
        Random rnd = new Random(42);
        for (int t = 0; t < 100; t++) {
            int n = 2 + rnd.nextInt(25);
            WeightedUndirectedGraph g = new WeightedUndirectedGraph();
            for (int i = 0; i < n; i++) {
                g.addNode(String.format("n%02d", i));
            }
            int edges = rnd.nextInt(n * 3);
            for (int i = 0; i < edges; i++) {
                g.addEdge(String.format("n%02d", rnd.nextInt(n)),
                        String.format("n%02d", rnd.nextInt(n)), 1 + rnd.nextInt(6));
            }
            LouvainClusterer.Result r1 = LouvainClusterer.cluster(g, 1.0);
            LouvainClusterer.Result r2 = LouvainClusterer.cluster(g, 1.0);

            Set<String> seen = new HashSet<>();
            int total = 0;
            for (Set<String> p : r1.communities()) {
                total += p.size();
                seen.addAll(p);
            }
            assertEquals(n, total, "t=" + t);
            assertEquals(n, seen.size(), "t=" + t);
            assertEquals(r1.communities(), r2.communities(), "t=" + t);
            assertTrue(r1.modularity() >= -1e-9, "t=" + t);
        }
    }

    @Test
    void emptyAndEdgelessGraphsAreHandled() {
        assertTrue(LouvainClusterer.cluster(new WeightedUndirectedGraph(), 1.0).communities().isEmpty());
        WeightedUndirectedGraph g = new WeightedUndirectedGraph();
        g.addNode("a");
        g.addNode("b");
        assertEquals(2, LouvainClusterer.cluster(g, 1.0).communities().size());
    }
}