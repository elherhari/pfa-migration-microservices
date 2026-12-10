package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

class RefinementTest {

    private WeightedUndirectedGraph graph(Object... triples) {
        WeightedUndirectedGraph g = new WeightedUndirectedGraph();
        for (int i = 0; i < triples.length; i += 3) {
            g.addEdge((String) triples[i], (String) triples[i + 1], ((Number) triples[i + 2]).doubleValue());
        }
        return g;
    }

    private List<Set<String>> big() {
        return List.of(new TreeSet<>(List.of("A", "B", "C")), new TreeSet<>(List.of("D", "E", "F")));
    }

    @Test
    void weakSmallClusterLinkedToOneNeighbourIsMerged() {
        WeightedUndirectedGraph g = graph("A", "B", 9, "B", "C", 9, "A", "C", 9,
                "D", "E", 9, "E", "F", 9, "D", "F", 9, "X", "A", 6, "X", "D", 1);
        List<Set<String>> in = List.of(big().get(0), big().get(1), new TreeSet<>(List.of("X")));

        ClusterRefiner.Result r = ClusterRefiner.refine(g, in, 3, 0.5, 0.6);

        assertEquals(2, r.clusters().size());
        assertTrue(r.clusters().get(0).contains("X"));
        assertEquals(ClusterRefiner.Action.MERGED, r.decisions().get(0).action());
        assertEquals("A", r.decisions().get(0).target());
    }

    @Test
    void smallClusterSplitBetweenTwoNeighboursIsKept() {
        WeightedUndirectedGraph g = graph("A", "B", 9, "B", "C", 9, "A", "C", 9,
                "D", "E", 9, "E", "F", 9, "D", "F", 9, "X", "A", 5, "X", "D", 5);
        List<Set<String>> in = List.of(big().get(0), big().get(1), new TreeSet<>(List.of("X")));

        ClusterRefiner.Result r = ClusterRefiner.refine(g, in, 3, 0.5, 0.6);

        assertEquals(3, r.clusters().size());
        assertEquals(ClusterRefiner.Action.KEPT, r.decisions().get(0).action());
    }

    @Test
    void smallButCohesiveClusterIsKept() {
        WeightedUndirectedGraph g = graph("A", "B", 9, "B", "C", 9, "A", "C", 9,
                "X", "Y", 10, "X", "A", 1);
        List<Set<String>> in = List.of(new TreeSet<>(List.of("A", "B", "C")), new TreeSet<>(List.of("X", "Y")));

        ClusterRefiner.Result r = ClusterRefiner.refine(g, in, 3, 0.5, 0.6);

        assertEquals(2, r.clusters().size());
        assertTrue(r.decisions().get(0).cohesion() > 0.5);
    }

    @Test
    void refinementKeepsEveryClassOnceAndIsReproducible() {
        WeightedUndirectedGraph g = graph("A", "B", 9, "B", "C", 9, "A", "C", 9, "X", "A", 6, "Y", "B", 6);
        List<Set<String>> in = List.of(new TreeSet<>(List.of("A", "B", "C")),
                new TreeSet<>(List.of("X")), new TreeSet<>(List.of("Y")));

        ClusterRefiner.Result r1 = ClusterRefiner.refine(g, in, 3, 0.5, 0.6);
        ClusterRefiner.Result r2 = ClusterRefiner.refine(g, in, 3, 0.5, 0.6);

        Set<String> seen = new HashSet<>();
        r1.clusters().forEach(seen::addAll);
        assertEquals(Set.of("A", "B", "C", "X", "Y"), seen);
        assertEquals(r1, r2);
    }

    // --- DTO et classes transverses ---

    private final List<Set<String>> clusters = List.of(
            new TreeSet<>(List.of("RdvService", "Rdv")), new TreeSet<>(List.of("EmpService", "Emp")));

    @Test
    void dtoUsedMostlyByOneClusterIsAttached() {
        List<WeightedEdge> edges = List.of(
                new WeightedEdge("RdvService", "RdvDTO", 9), new WeightedEdge("Rdv", "RdvDTO", 3),
                new WeightedEdge("EmpService", "RdvDTO", 1));

        SatelliteAssigner.Assignment a = SatelliteAssigner.assign(
                clusters, List.of("RdvDTO"), List.of(), edges, 0.25).get(0);

        assertEquals(SatelliteAssigner.Kind.ATTACHED, a.kind());
        assertEquals(0, a.clusterIndex());
    }

    @Test
    void dtoUsedSignificantlyByTwoClustersIsShared() {
        List<WeightedEdge> edges = List.of(
                new WeightedEdge("RdvService", "CommonDTO", 6), new WeightedEdge("EmpService", "CommonDTO", 5));

        SatelliteAssigner.Assignment a = SatelliteAssigner.assign(
                clusters, List.of("CommonDTO"), List.of(), edges, 0.25).get(0);

        assertEquals(SatelliteAssigner.Kind.SHARED, a.kind());
        assertEquals(List.of(0, 1), a.sharedWith());
        assertNull(a.clusterIndex());
    }

    @Test
    void unusedSatelliteIsOrphanAndTechnicalClassIsTransversal() {
        List<WeightedEdge> edges = List.of(new WeightedEdge("JwtFilter", "RdvService", 2));

        List<SatelliteAssigner.Assignment> out = SatelliteAssigner.assign(
                clusters, List.of("LostDTO"), List.of("JwtFilter"), edges, 0.25);

        assertEquals(SatelliteAssigner.Kind.ORPHAN, out.get(0).kind());
        assertEquals(SatelliteAssigner.Kind.TRANSVERSAL, out.get(1).kind());
        assertEquals(2.0, out.get(1).usage().get(0));
    }
}