package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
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
 * Cycle traversant une classe transversale : règles validées.
 * - cycle avec une classe transversale : aucune contraction, avertissement, CORE traitées séparément,
 *   satellites du cycle en affectation normale ;
 * - témoin sans classe transversale : CORE contractées, satellite forcé dans leur cluster.
 *
 * Les graphes sont synthétiques et construits ici : pas de fichier, pas d'état partagé,
 * donc aucune dépendance à l'ordre d'exécution des tests.
 *
 * Structure (poids des dépendances : FIELD x2 = 6, FIELD x3 = 9, FIELD x1 = 3, USAGE x1 = 1) :
 *   groupe X : X1, X2, X3 denses entre eux et fortement liés à A (poids 9) ;
 *   groupe Y : Y1, Y2, Y3 denses entre eux et plus faiblement liés à B (poids 3) ;
 *   lien A -> B très faible (1) ; B -> D ; Y1, Y2, Y3 -> D (D est surtout utilisé du côté de B).
 *   Scénario principal : cycle A -> B -> D -> T -> A, avec T de type SECURITY.
 *   Témoin : T retiré, cycle A -> B -> D -> A.
 */
class TransversalCycleScenarioTest {

    private static final String PKG = "demo.";
    private static final String A = PKG + "A";
    private static final String B = PKG + "B";
    private static final String D = PKG + "D";
    private static final String T = PKG + "T";
    private static final List<String> X_GROUP = List.of(PKG + "X1", PKG + "X2", PKG + "X3");
    private static final List<String> Y_GROUP = List.of(PKG + "Y1", PKG + "Y2", PKG + "Y3");

    private record Spec(String name, ClassType type) {
    }

    private record Dep(String from, String to, String kind, int count) {
    }

    // ------------------------------------------------------------------ scénario principal

    @Test
    void transversalCycleIsNotContractedAndCoreClassesStayIndividual() {
        ClusteringResult result = run(transversalCycleGraph());

        assertEquals(1.0, result.resolution(), 1e-12);
        Placement a = placement(result, A);
        Placement b = placement(result, B);
        assertEquals(Category.CLUSTER_CORE, a.category(), "A doit être une classe CORE en cluster");
        assertEquals(Category.CLUSTER_CORE, b.category(), "B doit être une classe CORE en cluster");
        assertNotEquals(a.clusterId(), b.clusterId(),
                "A et B ne doivent pas être contractées : chacune suit son propre domaine");
        for (String x : X_GROUP) {
            assertEquals(a.clusterId(), clusterOf(result, x), x + " doit rester avec A");
        }
        for (String y : Y_GROUP) {
            assertEquals(b.clusterId(), clusterOf(result, y), y + " doit rester avec B");
        }
        assertFalse(result.warnings().isEmpty(),
                "un cycle contenant une classe transversale doit produire un avertissement");
    }

    @Test
    void satelliteOfTransversalCycleKeepsItsNormalAssignment() {
        ClusteringResult result = run(transversalCycleGraph());

        Placement a = placement(result, A);
        Placement b = placement(result, B);
        Placement d = placement(result, D);
        assertEquals(Category.CLUSTER_SATELLITE, d.category(),
                "D est très majoritairement utilisé par un seul cluster : il doit y être rattaché");
        // Utilisé par Y1..Y3 et B : l'affectation normale le place du côté de B.
        // Un rattachement forcé l'aurait placé avec A (plus petit identifiant CORE du cycle).
        assertEquals(b.clusterId(), d.clusterId(), "D doit suivre ses utilisateurs, donc le cluster de B");
        assertNotEquals(a.clusterId(), d.clusterId(), "D ne doit pas être forcé dans le cluster de A");
        assertFalse(reasonOf(d).toLowerCase().contains("cycle"),
                "la raison ne doit pas parler d'un rattachement forcé par le cycle : " + reasonOf(d));
    }

    @Test
    void transversalClassIsOutsideEveryCluster() {
        ClusteringResult result = run(transversalCycleGraph());

        Placement t = placement(result, T);
        assertEquals(Category.TRANSVERSAL, t.category(), "T (sécurité) doit être transversale");
        assertNull(t.clusterId(), "T ne doit appartenir à aucun cluster");
        for (Cluster c : result.clusters()) {
            assertFalse(c.coreClasses().contains(T) || c.satellites().contains(T),
                    "T ne doit figurer dans aucun cluster : " + c.id());
        }
    }

    @Test
    void everyClassAppearsExactlyOnceInTheTransversalScenario() {
        GraphResult graph = transversalCycleGraph();
        assertEachClassExactlyOnce(graph, run(graph));
    }

    // ------------------------------------------------------------------ témoin

    @Test
    void controlWithoutTransversalClassContractsCoreClassesAndForcesTheSatellite() {
        ClusteringResult result = run(controlGraph());

        Placement a = placement(result, A);
        Placement b = placement(result, B);
        Placement d = placement(result, D);
        assertEquals(Category.CLUSTER_CORE, a.category());
        assertEquals(Category.CLUSTER_CORE, b.category());
        assertEquals(a.clusterId(), b.clusterId(),
                "le cycle A, B, D ne contient que des classes du projet : A et B doivent être contractées");

        // Condition qui rend le forçage observable : le groupe Y, principal utilisateur de D,
        // reste dans un autre cluster que A et B. Sans forçage, D serait donc affecté ailleurs
        // ou partagé (utilisé à la fois par le cluster de A/B et par celui de Y).
        String yCluster = clusterOf(result, Y_GROUP.get(0));
        for (String y : Y_GROUP) {
            assertEquals(yCluster, clusterOf(result, y), y + " doit rester avec le groupe Y");
        }
        assertNotEquals(a.clusterId(), yCluster, "précondition du témoin : le groupe Y est dans un autre cluster");

        assertEquals(Category.CLUSTER_SATELLITE, d.category(),
                "D est forcé dans le cluster du cycle, il ne peut pas être partagé");
        assertEquals(a.clusterId(), d.clusterId(), "D doit être forcé dans le cluster de A et B");
        assertTrue(reasonOf(d).toLowerCase().contains("cycle"),
                "la raison doit indiquer l'appartenance à un cycle : " + reasonOf(d));
    }

    @Test
    void everyClassAppearsExactlyOnceInTheControlScenario() {
        GraphResult graph = controlGraph();
        assertEachClassExactlyOnce(graph, run(graph));
    }

    // ------------------------------------------------------------------ déterminisme

    @Test
    void resultsDoNotDependOnInputOrderOrOnRepetition() {
        for (GraphResult graph : List.of(transversalCycleGraph(), controlGraph())) {
            Map<String, String> reference = projection(run(graph));

            assertEquals(reference, projection(run(graph)), "deux exécutions successives doivent être identiques");
            assertEquals(reference, projection(run(reordered(graph, 0))), "ordre inversé");
            for (long seed = 1; seed <= 10; seed++) {
                assertEquals(reference, projection(run(reordered(graph, seed))), "mélange " + seed);
            }
        }
    }

    // ------------------------------------------------------------------ appel du vrai pipeline

    private static ClusteringResult run(GraphResult graph) {
        return ClusteringPipeline.run(graph, Set.of(), ClusteringParameters.withResolution(1.0));
    }

    // ------------------------------------------------------------------ vérifications communes

    private static void assertEachClassExactlyOnce(GraphResult graph, ClusteringResult result) {
        Set<String> expected = new TreeSet<>();
        graph.nodes().forEach(n -> expected.add(n.id()));

        List<String> ids = new ArrayList<>();
        result.placements().forEach(p -> ids.add(p.id()));
        assertEquals(graph.nodeCount(), ids.size(), "une ligne par classe, sans doublon ni oubli");
        assertEquals(expected, new TreeSet<>(ids), "les classes du résultat doivent être celles du graphe");

        Map<String, String> clusterOfMember = new HashMap<>();
        for (Cluster c : result.clusters()) {
            List<String> members = new ArrayList<>(c.coreClasses());
            members.addAll(c.satellites());
            for (String m : members) {
                assertNull(clusterOfMember.put(m, c.id()), m + " apparaît dans deux clusters");
            }
        }
        for (Placement p : result.placements()) {
            switch (p.category()) {
                case CLUSTER_CORE -> {
                    String c = clusterOfMember.get(p.id());
                    assertEquals(p.clusterId(), c, p.id() + " : cluster du placement et du cluster incohérents");
                    assertTrue(clusterById(result, c).coreClasses().contains(p.id()),
                            p.id() + " doit être dans coreClasses");
                }
                case CLUSTER_SATELLITE -> {
                    String c = clusterOfMember.get(p.id());
                    assertEquals(p.clusterId(), c, p.id() + " : cluster du placement et du cluster incohérents");
                    assertTrue(clusterById(result, c).satellites().contains(p.id()),
                            p.id() + " doit être dans satellites");
                }
                default -> assertFalse(clusterOfMember.containsKey(p.id()),
                        p.id() + " (" + p.category() + ") ne doit être dans aucun cluster");
            }
        }
    }

    private static Placement placement(ClusteringResult result, String id) {
        return result.placements().stream().filter(p -> p.id().equals(id)).findFirst()
                .orElseThrow(() -> new AssertionError("classe absente du résultat : " + id));
    }

    private static String clusterOf(ClusteringResult result, String id) {
        return placement(result, id).clusterId();
    }

    private static Cluster clusterById(ClusteringResult result, String clusterId) {
        return result.clusters().stream().filter(c -> c.id().equals(clusterId)).findFirst()
                .orElseThrow(() -> new AssertionError("cluster absent : " + clusterId));
    }

    private static String reasonOf(Placement p) {
        return p.reason() == null ? "" : p.reason();
    }

    /** Projection indépendante de l'ordre des listes : classe -> catégorie, cluster, clusters partagés. */
    private static Map<String, String> projection(ClusteringResult result) {
        Map<String, String> m = new TreeMap<>();
        for (Placement p : result.placements()) {
            List<String> shared = p.sharedWith() == null ? List.of() : new ArrayList<>(p.sharedWith());
            Collections.sort(shared);
            m.put(p.id(), p.category() + "|" + p.clusterId() + "|" + shared);
        }
        return m;
    }

    // ------------------------------------------------------------------ construction des graphes

    private static final List<Spec> BASE_CLASSES = List.of(
            new Spec("A", ClassType.SERVICE), new Spec("B", ClassType.SERVICE),
            new Spec("X1", ClassType.ENTITY), new Spec("X2", ClassType.REPOSITORY), new Spec("X3", ClassType.ENTITY),
            new Spec("Y1", ClassType.ENTITY), new Spec("Y2", ClassType.REPOSITORY), new Spec("Y3", ClassType.ENTITY),
            new Spec("D", ClassType.DTO));

    private static List<Dep> baseDependencies() {
        return new ArrayList<>(List.of(
                // groupe X : dense, fortement lié à A
                new Dep("X1", "X2", "FIELD", 2), new Dep("X2", "X3", "FIELD", 2), new Dep("X1", "X3", "FIELD", 2),
                new Dep("X1", "A", "FIELD", 3), new Dep("X2", "A", "FIELD", 3), new Dep("X3", "A", "FIELD", 3),
                // groupe Y : dense, plus faiblement lié à B
                new Dep("Y1", "Y2", "FIELD", 2), new Dep("Y2", "Y3", "FIELD", 2), new Dep("Y1", "Y3", "FIELD", 2),
                new Dep("Y1", "B", "FIELD", 1), new Dep("Y2", "B", "FIELD", 1), new Dep("Y3", "B", "FIELD", 1),
                // lien très faible entre les deux domaines, et le DTO surtout utilisé du côté de B
                new Dep("A", "B", "USAGE", 1), new Dep("B", "D", "FIELD", 1),
                new Dep("Y1", "D", "FIELD", 1), new Dep("Y2", "D", "FIELD", 1), new Dep("Y3", "D", "FIELD", 1)));
    }

    /** Cycle A -> B -> D -> T -> A, avec T de type SECURITY. */
    private static GraphResult transversalCycleGraph() {
        List<Spec> specs = new ArrayList<>(BASE_CLASSES);
        specs.add(new Spec("T", ClassType.SECURITY));
        List<Dep> deps = baseDependencies();
        deps.add(new Dep("D", "T", "FIELD", 1));
        deps.add(new Dep("T", "A", "FIELD", 1));
        return graph(specs, deps, List.of(List.of(A, B, D, T)));
    }

    /** Témoin : même graphe sans T ; cycle A -> B -> D -> A. */
    private static GraphResult controlGraph() {
        List<Dep> deps = baseDependencies();
        deps.add(new Dep("D", "A", "FIELD", 1));
        return graph(BASE_CLASSES, deps, List.of(List.of(A, B, D)));
    }

    /**
     * Construit le GraphResult et vérifie que les groupes cycliques annoncés sont exactement
     * ceux qui découlent des dépendances : une erreur de fixture fait échouer le test clairement.
     */
    private static GraphResult graph(List<Spec> specs, List<Dep> deps, List<List<String>> expectedCycles) {
        assertEquals(expectedCycles, stronglyConnectedGroups(specs, deps),
                "fixture : les groupes cycliques ne correspondent pas aux dépendances");

        List<GraphEdge> edges = new ArrayList<>();
        for (Dep d : deps) {
            edges.add(new GraphEdge(PKG + d.from(), PKG + d.to(), d.count(), Map.of(d.kind(), d.count())));
        }
        List<GraphNode> nodes = new ArrayList<>();
        for (Spec s : specs) {
            int in = 0;
            int out = 0;
            double wIn = 0;
            double wOut = 0;
            for (Dep d : deps) {
                if (d.to().equals(s.name())) {
                    in++;
                    wIn += d.count();
                }
                if (d.from().equals(s.name())) {
                    out++;
                    wOut += d.count();
                }
            }
            nodes.add(new GraphNode(PKG + s.name(), s.name(), "demo", s.type(), in, out, wIn, wOut));
        }
        // Un seul bloc connexe dans les deux scénarios, aucune classe isolée.
        return new GraphResult("scenario", nodes.size(), edges.size(), 1, expectedCycles, List.of(), nodes, edges);
    }

    /** Même graphe, nœuds et arêtes dans un autre ordre (déterministe pour une graine donnée). */
    private static GraphResult reordered(GraphResult g, long seed) {
        List<GraphNode> nodes = new ArrayList<>(g.nodes());
        List<GraphEdge> edges = new ArrayList<>(g.edges());
        if (seed == 0) {
            Collections.reverse(nodes);
            Collections.reverse(edges);
        } else {
            Collections.shuffle(nodes, new Random(seed));
            Collections.shuffle(edges, new Random(seed * 31 + 7));
        }
        return new GraphResult(g.projectId(), g.nodeCount(), g.edgeCount(), g.weaklyConnectedComponents(),
                g.cyclicGroups(), g.isolatedNodes(), nodes, edges);
    }

    // ------------------------------------------------------------------ composantes fortement connexes

    private static List<List<String>> stronglyConnectedGroups(List<Spec> specs, List<Dep> deps) {
        Map<String, List<String>> out = new TreeMap<>();
        Map<String, List<String>> in = new TreeMap<>();
        for (Spec s : specs) {
            out.put(PKG + s.name(), new ArrayList<>());
            in.put(PKG + s.name(), new ArrayList<>());
        }
        for (Dep d : deps) {
            out.get(PKG + d.from()).add(PKG + d.to());
            in.get(PKG + d.to()).add(PKG + d.from());
        }
        List<String> order = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String n : out.keySet()) {
            visit(n, out, seen, order);
        }
        Collections.reverse(order);
        seen.clear();
        List<List<String>> groups = new ArrayList<>();
        for (String n : order) {
            if (!seen.contains(n)) {
                List<String> component = new ArrayList<>();
                visit(n, in, seen, component);
                if (component.size() > 1) {
                    Collections.sort(component);
                    groups.add(component);
                }
            }
        }
        groups.sort(Comparator.comparing(g -> g.get(0)));
        return groups;
    }

    private static void visit(String node, Map<String, List<String>> graph, Set<String> seen, List<String> sink) {
        if (!seen.add(node)) {
            return;
        }
        for (String next : graph.get(node)) {
            visit(next, graph, seen, sink);
        }
        sink.add(node);
    }
}