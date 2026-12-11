package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

/**
 * Scénario fait main :
 *  C1 = {c1, c2, c3, s1, s2, r1, e1} ; C2 = {r2}
 *  c1->s1 (FIELD) ; s1->r1 (FIELD) ; s1->r2 (PARAMETER) ; r1->e1 (EXTENDS) ; r2->e1 (EXTENDS)
 *  c2->s2 (FIELD) ; s2->r1 (FIELD) ; c3->r1 (USAGE : appel direct, pas une chaîne)
 *  chaînes : c1-s1-r1-e1 (même cluster), c1-s1-r2-e1 (r2 est dans C2), c2-s2-r1-e1 (même cluster)
 *  couples : (c1,e1) = 1/2 ; (c2,e1) = 1 ; cohérence = 0,75 ; 3 chaînes, 2 couples
 *  couverture : 2 contrôleurs sur 3 (c3 n'a aucune chaîne complète), 1 entité sur 1
 */
class FunctionalCoherenceTest {

    private record Edge(String from, String to, Map<String, Integer> kinds) {
    }

    private static Map<String, Integer> k(String nature) {
        return Map.of(nature, 1);
    }

    private static CoreEdges core(Map<String, String> clusters, List<Edge> edges) {
        List<GraphEdge> ge = new ArrayList<>();
        for (Edge e : edges) {
            ge.add(new GraphEdge(e.from(), e.to(), 0, e.kinds()));
        }
        GraphResult g = new GraphResult("p", 0, ge.size(), 1, List.of(), List.of(), List.of(), ge);
        return CoreEdges.build(g, Partition.of(clusters));
    }

    private static Map<String, String> clusters() {
        Map<String, String> m = new TreeMap<>();
        for (String c : List.of("c1", "c2", "c3", "s1", "s2", "r1", "e1")) {
            m.put(c, "C1");
        }
        m.put("r2", "C2");
        return m;
    }

    private static Map<String, ClassType> types() {
        Map<String, ClassType> t = new TreeMap<>();
        t.put("c1", ClassType.CONTROLLER);
        t.put("c2", ClassType.CONTROLLER);
        t.put("c3", ClassType.CONTROLLER);
        t.put("s1", ClassType.SERVICE);
        t.put("s2", ClassType.SERVICE);
        t.put("r1", ClassType.REPOSITORY);
        t.put("r2", ClassType.REPOSITORY);
        t.put("e1", ClassType.ENTITY);
        return t;
    }

    private static List<Edge> scenario(String repoToEntityNature, String c1ToS1Nature) {
        return new ArrayList<>(List.of(
                new Edge("c1", "s1", k(c1ToS1Nature)),
                new Edge("s1", "r1", k("FIELD")),
                new Edge("s1", "r2", k("PARAMETER")),
                new Edge("r1", "e1", k(repoToEntityNature)),
                new Edge("r2", "e1", k(repoToEntityNature)),
                new Edge("c2", "s2", k("FIELD")),
                new Edge("s2", "r1", k("FIELD")),
                new Edge("c3", "r1", k("USAGE"))));
    }

    @Test
    void chainsAreFoundWithTheExactNatures() {
        List<ChainFinder.Chain> chains = ChainFinder.find(core(clusters(), scenario("EXTENDS", "FIELD")), types());

        assertEquals(3, chains.size());
        assertEquals(List.of("c1>s1>r1>e1", "c1>s1>r2>e1", "c2>s2>r1>e1"),
                chains.stream().map(c -> c.controller() + ">" + c.service() + ">" + c.repository() + ">"
                        + c.entity()).toList());
        assertEquals(List.of(true, false, true), chains.stream().map(ChainFinder.Chain::sameCluster).toList());
    }

    @Test
    void repositoryToEntityWithoutExtendsIsNotAChain() {
        CoreEdges core = core(clusters(), scenario("RETURN_TYPE", "FIELD"));
        assertTrue(ChainFinder.find(core, types()).isEmpty());
        FunctionalCoherenceMetric.Result r = FunctionalCoherenceMetric.compute(core, types());
        assertNull(r.value());
        assertFalse(r.lowSample());
        assertFalse(r.warnings().isEmpty());
    }

    @Test
    void controllerToServiceWithUsageOnlyIsNotAChain() {
        List<ChainFinder.Chain> chains = ChainFinder.find(core(clusters(), scenario("EXTENDS", "USAGE")), types());
        assertEquals(1, chains.size());
        assertEquals("c2", chains.get(0).controller());
    }

    @Test
    void coherenceMatchesTheHandComputedExampleAndTwoRepositoriesGiveOneCouple() {
        FunctionalCoherenceMetric.Result r =
                FunctionalCoherenceMetric.compute(core(clusters(), scenario("EXTENDS", "FIELD")), types());

        assertEquals(3, r.chainCount());
        assertEquals(2, r.coupleCount(), "c1 a deux chaînes vers e1 : un seul couple");
        FunctionalCoherenceMetric.Couple c1e1 = r.couples().get(0);
        assertEquals("c1", c1e1.controller());
        assertEquals("e1", c1e1.entity());
        assertEquals(2, c1e1.chainCount());
        assertEquals(1, c1e1.consistentChains());
        assertEquals(0.5, c1e1.score(), 1e-9);
        assertEquals(1.0, r.couples().get(1).score(), 1e-9);
        assertEquals(0.75, r.value(), 1e-9);
        assertTrue(r.lowSample());
    }

    @Test
    void incompleteChainsAreNotPenalisedButLowerTheCoverage() {
        FunctionalCoherenceMetric.Result r =
                FunctionalCoherenceMetric.compute(core(clusters(), scenario("EXTENDS", "FIELD")), types());

        assertEquals(0.75, r.value(), 1e-9, "c3 appelle r1 directement : ni comptée ni sanctionnée");
        assertEquals(2, r.controllersInChains());
        assertEquals(3, r.controllerCount());
        assertEquals(1, r.entitiesInChains());
        assertEquals(1, r.entityCount());
    }

    @Test
    void lowSampleFlagIsTrueUpToFiveCouplesAndFalseAboveIt() {
        assertTrue(oneChainPerController(5).lowSample());
        assertEquals(5, oneChainPerController(5).coupleCount());
        assertFalse(oneChainPerController(6).lowSample());
        assertEquals(1.0, oneChainPerController(6).value(), 1e-9);
    }

    private static FunctionalCoherenceMetric.Result oneChainPerController(int n) {
        Map<String, String> clusters = new TreeMap<>();
        Map<String, ClassType> types = new TreeMap<>();
        List<Edge> edges = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            String c = "c" + i;
            String s = "s" + i;
            String r = "r" + i;
            String e = "e" + i;
            for (String id : List.of(c, s, r, e)) {
                clusters.put(id, "K");
            }
            types.put(c, ClassType.CONTROLLER);
            types.put(s, ClassType.SERVICE);
            types.put(r, ClassType.REPOSITORY);
            types.put(e, ClassType.ENTITY);
            edges.add(new Edge(c, s, k("FIELD")));
            edges.add(new Edge(s, r, k("FIELD")));
            edges.add(new Edge(r, e, k("EXTENDS")));
        }
        return FunctionalCoherenceMetric.compute(core(clusters, edges), types);
    }

    @Test
    void resultDoesNotDependOnEdgeOrder() {
        FunctionalCoherenceMetric.Result ref =
                FunctionalCoherenceMetric.compute(core(clusters(), scenario("EXTENDS", "FIELD")), types());
        for (long seed = 0; seed < 10; seed++) {
            List<Edge> shuffled = scenario("EXTENDS", "FIELD");
            Collections.shuffle(shuffled, new Random(seed));
            assertEquals(ref, FunctionalCoherenceMetric.compute(core(clusters(), shuffled), types()),
                    "seed " + seed);
        }
    }
}