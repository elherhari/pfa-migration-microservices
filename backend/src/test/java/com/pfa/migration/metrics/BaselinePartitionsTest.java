package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.BaselinePartitions.BaselineResult;
import com.pfa.migration.metrics.BaselinePartitions.Comparison;
import com.pfa.migration.metrics.BaselinePartitions.Evaluation;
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
 * Deux domaines identiques : c_i -> s_i (FIELD), s_i -> r_i (FIELD), r_i -> e_i (EXTENDS), i = 1, 2.
 * Coefficients : FIELD 3, EXTENDS 3, donc 6 arêtes de poids 3.
 *
 *  Découpage proposé {c1,s1,r1,e1} / {c2,s2,r2,e2} :
 *    cohésion 1 (9 / (9 + 0) pour chacun), couplage 1 (0 arête traversante), dépendances entre groupes
 *    1 (aucun lien, aucun cycle), cohérence 1 (2 chaînes, 2 couples, toutes dans un cluster) -> score 100
 *
 *  Baseline TECHNICAL : 4 clusters CONTROLLER / SERVICE / REPOSITORY / ENTITY
 *    cohésion 0 (Wint = 0 partout, Wext = 6, 12, 12, 6), couplage 1 - 6/6 = 0,
 *    dépendances : liens C->S, S->R, R->E = 3 sur 4 x 3 = 12 possibles, densité 0,25, aucun cycle :
 *      1/3 x 0,75 + 2/3 x 1 = 0,9166667 ; cohérence 0 (aucune chaîne dans un seul cluster)
 *    score = 20 x 0,9166667 + 20 x 0 = 18,3333333
 *
 *  Baseline MONOLITH : un cluster -> dégénéré, score null
 */
class BaselinePartitionsTest {

    private static final String[] LAYERS = {"c", "s", "r", "e"};

    private static List<GraphNode> nodes() {
        List<GraphNode> nodes = new ArrayList<>();
        for (int i = 1; i <= 2; i++) {
            nodes.add(node("c" + i, ClassType.CONTROLLER));
            nodes.add(node("s" + i, ClassType.SERVICE));
            nodes.add(node("r" + i, ClassType.REPOSITORY));
            nodes.add(node("e" + i, ClassType.ENTITY));
        }
        return nodes;
    }

    private static GraphNode node(String id, ClassType type) {
        return new GraphNode(id, id, "demo", type, 0, 0, 0, 0);
    }

    private static List<GraphEdge> edges() {
        List<GraphEdge> edges = new ArrayList<>();
        for (int i = 1; i <= 2; i++) {
            edges.add(new GraphEdge("c" + i, "s" + i, 0, Map.of("FIELD", 1)));
            edges.add(new GraphEdge("s" + i, "r" + i, 0, Map.of("FIELD", 1)));
            edges.add(new GraphEdge("r" + i, "e" + i, 0, Map.of("EXTENDS", 1)));
        }
        return edges;
    }

    private static GraphResult graph() {
        return graph(nodes(), edges());
    }

    private static GraphResult graph(List<GraphNode> nodes, List<GraphEdge> edges) {
        return new GraphResult("p", nodes.size(), edges.size(), 1, List.of(), List.of(), nodes, edges);
    }

    private static Partition proposed() {
        Map<String, String> m = new TreeMap<>();
        for (int i = 1; i <= 2; i++) {
            for (String layer : LAYERS) {
                m.put(layer + i, "D" + i);
            }
        }
        return Partition.of(m);
    }

    private static BaselineResult named(Comparison c, String name) {
        return c.baselines().stream().filter(b -> b.name().equals(name)).findFirst().orElseThrow();
    }

    private static Set<Set<String>> groups(Partition p) {
        Set<Set<String>> groups = new HashSet<>();
        for (String id : p.clusterIds()) {
            groups.add(new TreeSet<>(p.members(id)));
        }
        return groups;
    }

    // ------------------------------------------------------------------ valeurs faites à la main

    @Test
    void theProposedPartitionScoresOneHundredOnTheHandBuiltExample() {
        Evaluation e = BaselinePartitions.evaluate(graph(), proposed());

        assertEquals(1.0, e.cohesion().value(), 1e-9);
        assertEquals(1.0, e.coupling().value(), 1e-9);
        assertEquals(1.0, e.groupDependencies().value(), 1e-9);
        assertEquals(1.0, e.coherence().value(), 1e-9);
        assertEquals(100.0, e.score().total(), 1e-9);
    }

    @Test
    void technicalBaselineMatchesTheHandComputedValues() {
        Comparison c = BaselinePartitions.compare(graph(), proposed(), 5);
        BaselineResult t = named(c, "TECHNICAL");

        assertEquals(4, t.clusterCount());
        assertFalse(t.degenerate());
        assertTrue(t.comparableWeights());
        assertEquals(18.3333333333, t.score(), 1e-6);
        assertEquals(0.0, t.criteria().get(ScoreCalculator.COHESION), 1e-9);
        assertEquals(0.0, t.criteria().get(ScoreCalculator.COUPLING), 1e-9);
        assertEquals(0.9166666667, t.criteria().get(ScoreCalculator.GROUP_DEPENDENCIES), 1e-6);
        assertEquals(0.0, t.criteria().get(ScoreCalculator.FUNCTIONAL_COHERENCE), 1e-9);
        assertNull(t.mean());
        assertNull(t.shareBeaten());
    }

    @Test
    void technicalPartitionHasOneClusterPerLayer() {
        Partition p = BaselinePartitions.technical(proposed(), graph());
        assertEquals(Set.of(Set.of("c1", "c2"), Set.of("s1", "s2"), Set.of("r1", "r2"), Set.of("e1", "e2")),
                groups(p));
    }

    @Test
    void monolithIsDegenerateWithoutScoreButKeepsItsCriteriaVisible() {
        BaselineResult m = named(BaselinePartitions.compare(graph(), proposed(), 5), "MONOLITH");

        assertEquals(1, m.clusterCount());
        assertTrue(m.degenerate());
        assertNull(m.score());
        assertFalse(m.comparableWeights());
        assertEquals(1.0, m.criteria().get(ScoreCalculator.COHESION), 1e-9);
        assertFalse(m.criteria().containsKey(ScoreCalculator.GROUP_DEPENDENCIES), "non applicable avec 1 cluster");
    }

    // ------------------------------------------------------------------ même chemin pour tous

    @Test
    void theProposedPartitionGoesThroughTheSameEvaluationPathAsEveryBaseline() {
        GraphResult g = graph();
        Partition p = proposed();

        // composition manuelle des briques de la 5.2 + ScoreCalculator, sans passer par evaluate
        CoreEdges core = CoreEdges.build(g, p);
        Map<String, ClassType> types = new TreeMap<>();
        g.nodes().forEach(n -> types.put(n.id(), n.type()));
        ScoreCalculator.Result manual = ScoreCalculator.compute(CohesionMetric.compute(core),
                CouplingMetric.compute(core), GroupDependencyMetric.compute(core),
                FunctionalCoherenceMetric.compute(core, types), p.clusterCount());

        assertEquals(manual, BaselinePartitions.evaluate(g, p).score());
        assertEquals(manual, BaselinePartitions.compare(g, p, 3).proposed().score());
    }

    // ------------------------------------------------------------------ tirages aléatoires

    @Test
    void randomPartitionIsReproducibleAndKeepsTheClusterSizes() {
        Partition p = proposed();
        Set<Set<Set<String>>> distinct = new HashSet<>();
        for (int i = 0; i < 20; i++) {
            Partition a = BaselinePartitions.randomPartition(p, i);
            assertEquals(a, BaselinePartitions.randomPartition(p, i), "tirage " + i + " reproductible");
            assertEquals(p.classes(), a.classes(), "mêmes classes");
            assertEquals(p.clusterCount(), a.clusterCount());
            assertEquals(sizes(p), sizes(a), "mêmes tailles de clusters");
            distinct.add(groups(a));
        }
        assertTrue(distinct.size() > 1, "les tirages ne sont pas tous identiques");
    }

    private static List<Integer> sizes(Partition p) {
        List<Integer> sizes = new ArrayList<>();
        for (String id : p.clusterIds()) {
            sizes.add(p.members(id).size());
        }
        Collections.sort(sizes);
        return sizes;
    }

    @Test
    void drawNumberIUsesRandomSeed42PlusI() {
        Partition p = proposed();
        for (int i : new int[] {0, 1, 7}) {
            // reconstruction indépendante : classes triées, mélange Random(42 + i), tailles dans l'ordre des clusters
            List<String> classes = new ArrayList<>(p.classes());
            Collections.shuffle(classes, new Random(42L + i));
            Set<Set<String>> expected = new HashSet<>();
            int next = 0;
            for (String clusterId : p.clusterIds()) {
                Set<String> group = new TreeSet<>();
                for (int k = 0; k < p.members(clusterId).size(); k++) {
                    group.add(classes.get(next++));
                }
                expected.add(group);
            }
            assertEquals(expected, groups(BaselinePartitions.randomPartition(p, i)), "tirage " + i);
        }
    }

    @Test
    void randomStatisticsMatchAnIndependentRecomputation() {
        GraphResult g = graph();
        Partition p = proposed();
        int draws = 60;
        BaselineResult r = named(BaselinePartitions.compare(g, p, draws), "RANDOM");

        double sum = 0;
        double min = Double.MAX_VALUE;
        double max = -Double.MAX_VALUE;
        int below = 0;
        for (int i = 0; i < draws; i++) {
            double s = BaselinePartitions.evaluate(g, BaselinePartitions.randomPartition(p, i)).score().total();
            sum += s;
            min = Math.min(min, s);
            max = Math.max(max, s);
            if (s < 100.0) {
                below++;
            }
        }
        assertEquals(draws, r.drawsTotal().intValue());
        assertEquals(draws, r.drawsUsed().intValue());
        assertTrue(r.comparableWeights());
        assertEquals(sum / draws, r.mean(), 1e-9);
        assertEquals(sum / draws, r.score(), 1e-9);
        assertEquals(min, r.min(), 1e-9);
        assertEquals(max, r.max(), 1e-9);
        assertEquals((double) below / draws, r.shareBeaten(), 1e-9);
        assertTrue(r.min() <= r.mean() && r.mean() <= r.max());
        assertTrue(r.shareBeaten() >= 0 && r.shareBeaten() <= 1);
        assertEquals(4, r.criteria().size());
        assertEquals(2, r.clusterCount());
    }

    // ------------------------------------------------------------------ cas limites et reproductibilité

    @Test
    void aProposedMonolithGivesNoComparableBaselines() {
        Partition monolith = BaselinePartitions.monolith(proposed());
        Comparison c = BaselinePartitions.compare(graph(), monolith, 10);

        assertTrue(c.proposed().score().degenerate());
        assertNull(c.proposed().score().total());
        BaselineResult r = named(c, "RANDOM");
        assertTrue(r.degenerate());
        assertNull(r.score());
        assertNull(r.mean());
        assertNull(r.min());
        assertNull(r.max());
        assertNull(r.shareBeaten());
        assertEquals(0, r.drawsUsed().intValue());
        assertEquals(10, r.drawsTotal().intValue());
        assertFalse(r.comparableWeights());
    }

    @Test
    void resultDoesNotDependOnTheOrderOfNodesAndEdges() {
        Comparison reference = BaselinePartitions.compare(graph(), proposed(), 20);
        for (long seed = 0; seed < 10; seed++) {
            List<GraphNode> n = nodes();
            List<GraphEdge> e = edges();
            Collections.shuffle(n, new Random(seed));
            Collections.shuffle(e, new Random(seed));
            assertEquals(reference, BaselinePartitions.compare(graph(n, e), proposed(), 20), "seed " + seed);
        }
        assertEquals(reference, BaselinePartitions.compare(graph(), proposed(), 20), "deux exécutions");
    }

    @Test
    void aPartitionClassWithoutNodeIsAnError() {
        List<GraphNode> n = nodes();
        n.removeIf(x -> x.id().equals("e2"));
        assertThrows(IllegalArgumentException.class, () -> BaselinePartitions.evaluate(graph(n, edges()), proposed()));
    }

    @Test
    void technicalRejectsAClassThatIsNotACoreLayer() {
        List<GraphNode> n = nodes();
        n.set(0, node("c1", ClassType.DTO));
        assertThrows(IllegalArgumentException.class,
                () -> BaselinePartitions.technical(proposed(), graph(n, edges())));
    }

    @Test
    void invalidArgumentsAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> BaselinePartitions.compare(graph(), proposed(), 0));
        assertThrows(IllegalArgumentException.class, () -> BaselinePartitions.randomPartition(proposed(), -1));
    }
}
