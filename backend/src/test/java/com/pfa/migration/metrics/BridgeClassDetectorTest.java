package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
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
 *  clusters : A = {a1, a2, a3}, B = {b1, b2}, C = {c1}
 *  arêtes traversantes (5) : a1->b1 (2), a1->b2 (3), a1->c1 (1), a2->b1 (4), b2->c1 (5)
 *  arête interne : a2->a3 (7)
 *  a1 : 3 arêtes, poids 6, touche B et C   | a2 : 1 arête (pas un pont)
 *  b1 : 2 arêtes, poids 6, touche A        | b2 : 2 arêtes, poids 8, touche A et C
 *  c1 : 2 arêtes, poids 6, touche A et B   | a3 : aucune
 *  classement : a1 (3), b2 (2, poids 8), b1 (2, poids 6, id b1), c1 (2, poids 6, id c1)
 */
class BridgeClassDetectorTest {

    private record E(String from, String to, int w) {
    }

    private static final List<E> EDGES = List.of(
            new E("a1", "b1", 2), new E("a1", "b2", 3), new E("a1", "c1", 1),
            new E("a2", "b1", 4), new E("b2", "c1", 5), new E("a2", "a3", 7));

    private static Map<String, String> clusters() {
        Map<String, String> m = new TreeMap<>();
        m.put("a1", "A");
        m.put("a2", "A");
        m.put("a3", "A");
        m.put("b1", "B");
        m.put("b2", "B");
        m.put("c1", "C");
        return m;
    }

    private static Map<String, ClassType> types() {
        Map<String, ClassType> t = new TreeMap<>();
        t.put("a1", ClassType.CONTROLLER);
        t.put("a2", ClassType.SERVICE);
        t.put("a3", ClassType.REPOSITORY);
        t.put("b1", ClassType.ENTITY);
        t.put("b2", ClassType.SERVICE);
        t.put("c1", ClassType.ENTITY);
        return t;
    }

    private static GraphResult graph(Map<String, ClassType> types, List<E> edges, Random shuffle) {
        List<GraphNode> nodes = new ArrayList<>();
        types.forEach((id, t) -> nodes.add(new GraphNode(id, "L" + id, "demo", t, 0, 0, 0, 0)));
        List<GraphEdge> ge = new ArrayList<>();
        for (E e : edges) {
            ge.add(new GraphEdge(e.from(), e.to(), 0, Map.of("USAGE", e.w())));
        }
        if (shuffle != null) {
            Collections.shuffle(nodes, shuffle);
            Collections.shuffle(ge, shuffle);
        }
        return new GraphResult("p", nodes.size(), ge.size(), 1, List.of(), List.of(), nodes, ge);
    }

    private static BridgeClassDetector.Result detect(GraphResult g, Map<String, String> clusters, int limit) {
        return BridgeClassDetector.detect(CoreEdges.build(g, Partition.of(clusters)), g.nodes(), limit);
    }

    @Test
    void bridgesAreRankedAndMeasuredAsComputedByHand() {
        BridgeClassDetector.Result r = detect(graph(types(), EDGES, null), clusters(), 10);

        assertEquals(5, r.totalCrossEdges());
        assertEquals(4, r.candidateCount());
        assertEquals(List.of("a1", "b2", "b1", "c1"),
                r.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList());

        BridgeClassDetector.BridgeClass a1 = r.bridges().get(0);
        assertEquals("La1", a1.label());
        assertEquals(ClassType.CONTROLLER, a1.type());
        assertEquals("A", a1.clusterId());
        assertEquals(3, a1.externalEdgeCount());
        assertEquals(6.0, a1.externalWeight(), 1e-9);
        assertEquals(2, a1.touchedClusters());
        assertEquals(3.0 / 5.0, a1.crossEdgeShare(), 1e-9);

        BridgeClassDetector.BridgeClass b2 = r.bridges().get(1);
        assertEquals(ClassType.SERVICE, b2.type());
        assertEquals(2, b2.externalEdgeCount());
        assertEquals(8.0, b2.externalWeight(), 1e-9);
        assertEquals(2, b2.touchedClusters());

        BridgeClassDetector.BridgeClass b1 = r.bridges().get(2);
        assertEquals(ClassType.ENTITY, b1.type());
        assertEquals(6.0, b1.externalWeight(), 1e-9);
        assertEquals(1, b1.touchedClusters(), "b1 n'est lié qu'au cluster A");
    }

    @Test
    void tiesAreBrokenByWeightThenById() {
        BridgeClassDetector.Result r = detect(graph(types(), EDGES, null), clusters(), 10);
        // b1 et c1 : 2 arêtes et poids 6 ; b2 : 2 arêtes et poids 8 passe devant ; b1 avant c1 par identifiant
        assertEquals("b2", r.bridges().get(1).id());
        assertEquals("b1", r.bridges().get(2).id());
        assertEquals("c1", r.bridges().get(3).id());
    }

    @Test
    void limitTruncatesButCandidateCountStillShowsTheTruncation() {
        BridgeClassDetector.Result r = detect(graph(types(), EDGES, null), clusters(), 2);
        assertEquals(List.of("a1", "b2"), r.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList());
        assertEquals(4, r.candidateCount());
        assertThrows(IllegalArgumentException.class, () -> detect(graph(types(), EDGES, null), clusters(), 0));
    }

    @Test
    void aClassWithASingleCrossEdgeIsNotABridge() {
        BridgeClassDetector.Result r = detect(graph(types(), List.of(new E("a1", "b1", 5)), null), clusters(), 10);
        assertEquals(1, r.totalCrossEdges());
        assertTrue(r.bridges().isEmpty());
        assertEquals(0, r.candidateCount());
    }

    @Test
    void noEdgesGiveNoBridge() {
        BridgeClassDetector.Result r = detect(graph(types(), List.of(), null), clusters(), 5);
        assertEquals(0, r.totalCrossEdges());
        assertTrue(r.bridges().isEmpty());
    }

    @Test
    void rankingDoesNotDependOnClassTypesOrNames() {
        Map<String, ClassType> allEntities = new TreeMap<>();
        types().keySet().forEach(id -> allEntities.put(id, ClassType.ENTITY));
        BridgeClassDetector.Result original = detect(graph(types(), EDGES, null), clusters(), 10);
        BridgeClassDetector.Result swapped = detect(graph(allEntities, EDGES, null), clusters(), 10);

        assertEquals(original.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList(),
                swapped.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList());
        assertTrue(swapped.bridges().stream().allMatch(b -> b.type() == ClassType.ENTITY),
                "le type est reporté tel quel, il n'influence pas la détection");
    }

    @Test
    void resultDoesNotDependOnInputOrder() {
        BridgeClassDetector.Result ref = detect(graph(types(), EDGES, null), clusters(), 10);
        for (long seed = 0; seed < 10; seed++) {
            assertEquals(ref, detect(graph(types(), EDGES, new Random(seed)), clusters(), 10), "seed " + seed);
        }
    }

    @Test
    void aPartitionClassWithoutNodeIsAnErrorNotSilentlyIgnored() {
        Map<String, ClassType> missing = types();
        missing.remove("c1");
        GraphResult g = graph(missing, List.of(new E("a1", "b1", 1)), null);
        assertThrows(IllegalArgumentException.class,
                () -> BridgeClassDetector.detect(CoreEdges.build(g, Partition.of(clusters())), g.nodes(), 5));
    }

    @Test
    void randomGraphsAgainstAnIndependentRecomputation() {
        Random rnd = new Random(11);
        for (int t = 0; t < 100; t++) {
            int n = 3 + rnd.nextInt(10);
            Map<String, String> cl = new TreeMap<>();
            Map<String, ClassType> ty = new TreeMap<>();
            ClassType[] all = {ClassType.CONTROLLER, ClassType.SERVICE, ClassType.REPOSITORY, ClassType.ENTITY};
            int k = 2 + rnd.nextInt(3);
            for (int i = 0; i < n; i++) {
                String id = String.format("n%02d", i);
                cl.put(id, "K" + rnd.nextInt(k));
                ty.put(id, all[rnd.nextInt(4)]);
            }
            List<E> edges = new ArrayList<>();
            Set<String> used = new HashSet<>();
            for (int i = 0; i < n * 3; i++) {
                String a = String.format("n%02d", rnd.nextInt(n));
                String b = String.format("n%02d", rnd.nextInt(n));
                if (!a.equals(b) && used.add(a + ">" + b)) {
                    edges.add(new E(a, b, 1 + rnd.nextInt(5)));
                }
            }
            BridgeClassDetector.Result r = detect(graph(ty, edges, null), cl, 1000);

            // recalcul indépendant
            Map<String, int[]> count = new HashMap<>();
            Map<String, double[]> weight = new HashMap<>();
            Map<String, Set<String>> touched = new HashMap<>();
            int cross = 0;
            for (E e : edges) {
                if (cl.get(e.from()).equals(cl.get(e.to()))) {
                    continue;
                }
                cross++;
                for (String[] side : new String[][] {{e.from(), e.to()}, {e.to(), e.from()}}) {
                    count.computeIfAbsent(side[0], x -> new int[1])[0]++;
                    weight.computeIfAbsent(side[0], x -> new double[1])[0] += e.w();
                    touched.computeIfAbsent(side[0], x -> new TreeSet<>()).add(cl.get(side[1]));
                }
            }
            List<String> expected = new ArrayList<>();
            for (Map.Entry<String, int[]> en : count.entrySet()) {
                if (en.getValue()[0] >= 2) {
                    expected.add(en.getKey());
                }
            }
            expected.sort(Comparator.<String>comparingInt(id -> -count.get(id)[0])
                    .thenComparingDouble(id -> -weight.get(id)[0]).thenComparing(id -> id));

            assertEquals(cross, r.totalCrossEdges(), "t=" + t);
            assertEquals(expected, r.bridges().stream().map(BridgeClassDetector.BridgeClass::id).toList(), "t=" + t);
            for (BridgeClassDetector.BridgeClass b : r.bridges()) {
                assertEquals(count.get(b.id())[0], b.externalEdgeCount(), "t=" + t);
                assertEquals(weight.get(b.id())[0], b.externalWeight(), 1e-9, "t=" + t);
                assertEquals(touched.get(b.id()).size(), b.touchedClusters(), "t=" + t);
                assertEquals((double) count.get(b.id())[0] / cross, b.crossEdgeShare(), 1e-9, "t=" + t);
                assertEquals(ty.get(b.id()), b.type(), "t=" + t);
            }
        }
    }
}
