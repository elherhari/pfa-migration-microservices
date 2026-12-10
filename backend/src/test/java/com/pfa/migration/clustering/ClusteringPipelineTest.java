package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.ClusterDependency;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

/** Tests du pipeline sur des graphes synthétiques (aucun accès disque). */
class ClusteringPipelineTest {

    private static final Set<String> NO_ADVICE = Set.of();

    // ------------------------------------------------------------------ constructeur de graphes

    /** Construit un GraphResult cohérent (degrés, groupes cycliques) à partir de nœuds et d'arêtes. */
    private static final class G {
        final Map<String, ClassType> types = new LinkedHashMap<>();
        final Map<String, GraphEdge> edges = new LinkedHashMap<>();

        G node(String label, ClassType type) {
            types.put(label, type);
            return this;
        }

        G edge(String from, String to, Map<String, Integer> kinds) {
            double raw = kinds.values().stream().mapToInt(Integer::intValue).sum();
            return edgeRaw(from, to, raw, kinds);
        }

        G edgeRaw(String from, String to, double raw, Map<String, Integer> kinds) {
            edges.put(from + ">" + to, new GraphEdge(id(from), id(to), raw, kinds));
            return this;
        }

        GraphResult build() {
            return build(null);
        }

        GraphResult build(Random shuffle) {
            Map<String, Integer> in = new TreeMap<>();
            Map<String, Integer> out = new TreeMap<>();
            for (GraphEdge e : edges.values()) {
                out.merge(e.source(), 1, Integer::sum);
                in.merge(e.target(), 1, Integer::sum);
            }
            List<GraphNode> nodes = new ArrayList<>();
            for (Map.Entry<String, ClassType> t : types.entrySet()) {
                String id = id(t.getKey());
                nodes.add(new GraphNode(id, t.getKey(), "demo", t.getValue(),
                        in.getOrDefault(id, 0), out.getOrDefault(id, 0), 0, 0));
            }
            List<GraphEdge> edgeList = new ArrayList<>(edges.values());
            List<List<String>> groups = cyclicGroups(nodes, edgeList);
            if (shuffle != null) {
                Collections.shuffle(nodes, shuffle);
                Collections.shuffle(edgeList, shuffle);
                Collections.shuffle(groups, shuffle);
                groups.forEach(g -> Collections.shuffle(g, shuffle));
            }
            return new GraphResult("p", nodes.size(), edgeList.size(), 1, groups, List.of(), nodes, edgeList);
        }
    }

    private static String id(String label) {
        return "demo." + label;
    }

    private static Map<String, Integer> k(Object... pairs) {
        Map<String, Integer> m = new TreeMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            m.put((String) pairs[i], (Integer) pairs[i + 1]);
        }
        return m;
    }

    /** Composantes fortement connexes (taille > 1) par accessibilité mutuelle : suffisant pour de petits graphes. */
    private static List<List<String>> cyclicGroups(List<GraphNode> nodes, List<GraphEdge> edges) {
        Map<String, Set<String>> adj = new TreeMap<>();
        nodes.forEach(n -> adj.put(n.id(), new TreeSet<>()));
        edges.forEach(e -> adj.get(e.source()).add(e.target()));
        Map<String, Set<String>> reach = new TreeMap<>();
        for (String s : adj.keySet()) {
            Set<String> seen = new TreeSet<>();
            List<String> stack = new ArrayList<>(adj.get(s));
            while (!stack.isEmpty()) {
                String x = stack.remove(stack.size() - 1);
                if (seen.add(x)) {
                    stack.addAll(adj.get(x));
                }
            }
            reach.put(s, seen);
        }
        List<List<String>> groups = new ArrayList<>();
        Set<String> done = new TreeSet<>();
        for (String s : adj.keySet()) {
            if (done.contains(s)) {
                continue;
            }
            List<String> group = new ArrayList<>();
            for (String t : adj.keySet()) {
                if (s.equals(t) || (reach.get(s).contains(t) && reach.get(t).contains(s))) {
                    group.add(t);
                }
            }
            done.addAll(group);
            if (group.size() > 1) {
                groups.add(group);
            }
        }
        return groups;
    }

    // ------------------------------------------------------------------ scénario « mini Gestion RDV »

    private G miniRdv() {
        G g = new G()
                .node("RdvController", ClassType.CONTROLLER).node("RdvService", ClassType.SERVICE)
                .node("RdvRepository", ClassType.REPOSITORY).node("Rdv", ClassType.ENTITY)
                .node("Notification", ClassType.ENTITY).node("RdvDTO", ClassType.DTO)
                .node("EmpController", ClassType.CONTROLLER).node("EmpService", ClassType.SERVICE)
                .node("EmpRepository", ClassType.REPOSITORY).node("Employe", ClassType.ENTITY)
                .node("Disponibilite", ClassType.ENTITY).node("EmpDTO", ClassType.DTO)
                .node("CommonDTO", ClassType.DTO)
                .node("ResourceNotFoundException", ClassType.EXCEPTION)
                .node("GlobalExceptionHandler", ClassType.EXCEPTION)
                .node("SecurityConfig", ClassType.CONFIGURATION).node("JwtFilter", ClassType.SECURITY)
                .node("JwtUtil", ClassType.SECURITY).node("BackendApplication", ClassType.OTHER);
        // groupe Rendez-vous
        g.edge("RdvController", "RdvService", k("FIELD", 1, "PARAMETER", 3))
                .edge("RdvService", "RdvRepository", k("FIELD", 1, "LOCAL_VARIABLE", 2))
                .edge("RdvService", "Rdv", k("PARAMETER", 3, "LOCAL_VARIABLE", 3))
                .edge("RdvRepository", "Rdv", k("USAGE", 2))
                .edge("RdvService", "Notification", k("INSTANTIATION", 2))
                .edge("Rdv", "Notification", k("FIELD", 1)).edge("Notification", "Rdv", k("FIELD", 1))
                .edge("RdvService", "RdvDTO", k("RETURN_TYPE", 2, "PARAMETER", 1))
                .edge("RdvController", "RdvDTO", k("PARAMETER", 2))
                .edge("RdvService", "ResourceNotFoundException", k("INSTANTIATION", 3))
                .edge("RdvService", "CommonDTO", k("PARAMETER", 1));
        // groupe Employés
        g.edge("EmpController", "EmpService", k("FIELD", 1, "PARAMETER", 3))
                .edge("EmpService", "EmpRepository", k("FIELD", 1, "LOCAL_VARIABLE", 2))
                .edge("EmpService", "Employe", k("PARAMETER", 3, "LOCAL_VARIABLE", 3))
                .edge("EmpRepository", "Employe", k("USAGE", 2))
                .edge("EmpService", "Disponibilite", k("INSTANTIATION", 2))
                .edge("Employe", "Disponibilite", k("FIELD", 1)).edge("Disponibilite", "Employe", k("FIELD", 1))
                .edge("EmpService", "EmpDTO", k("RETURN_TYPE", 2, "PARAMETER", 1))
                .edge("EmpController", "EmpDTO", k("PARAMETER", 2))
                .edge("EmpService", "CommonDTO", k("PARAMETER", 1));
        // lien faible entre les deux groupes, et classes techniques
        g.edge("RdvService", "Employe", k("USAGE", 1))
                .edge("GlobalExceptionHandler", "ResourceNotFoundException", k("USAGE", 1))
                .edge("SecurityConfig", "JwtFilter", k("FIELD", 1)).edge("JwtFilter", "JwtUtil", k("FIELD", 1));
        return g;
    }

    private static Map<String, Placement> byLabel(ClusteringResult r) {
        Map<String, Placement> m = new TreeMap<>();
        r.placements().forEach(p -> m.put(p.label(), p));
        return m;
    }

    private static double independentTotal(GraphResult g) {
        double s = 0;
        for (GraphEdge e : g.edges()) {
            s += EdgeWeightCalculator.weight(e.kinds());
        }
        return s;
    }

    // ------------------------------------------------------------------ tests

    @Test
    void partitionIsCompleteWithoutDuplicates() {
        GraphResult g = miniRdv().build();
        ClusteringResult r = ClusteringPipeline.run(g, NO_ADVICE, ClusteringParameters.defaults());

        Set<String> ids = new HashSet<>();
        r.placements().forEach(p -> assertTrue(ids.add(p.id()), "doublon " + p.id()));
        assertEquals(g.nodes().size(), r.placements().size());
        assertEquals(r.nodeCount(), ids.size());
        Set<String> expected = new HashSet<>();
        g.nodes().forEach(n -> expected.add(n.id()));
        assertEquals(expected, ids);
    }

    @Test
    void cyclicEntitiesStayTogetherAndDomainsAreSeparated() {
        ClusteringResult r = ClusteringPipeline.run(miniRdv().build(), NO_ADVICE, ClusteringParameters.defaults());
        Map<String, Placement> p = byLabel(r);

        assertEquals(p.get("Rdv").clusterId(), p.get("Notification").clusterId());
        assertEquals(p.get("Employe").clusterId(), p.get("Disponibilite").clusterId());
        assertFalse(p.get("RdvService").clusterId().equals(p.get("EmpService").clusterId()),
                "les deux domaines devraient être séparés : " + r.clusters());
    }

    @Test
    void dtoIsAttachedToItsMainUserAndSharedDtoIsDetected() {
        ClusteringResult r = ClusteringPipeline.run(miniRdv().build(), NO_ADVICE, ClusteringParameters.defaults());
        Map<String, Placement> p = byLabel(r);

        assertEquals(Category.CLUSTER_SATELLITE, p.get("RdvDTO").category());
        assertEquals(p.get("Rdv").clusterId(), p.get("RdvDTO").clusterId());
        assertEquals(Category.CLUSTER_SATELLITE, p.get("EmpDTO").category());
        assertEquals(p.get("Employe").clusterId(), p.get("EmpDTO").clusterId());
        assertEquals(Category.SHARED, p.get("CommonDTO").category());
        assertEquals(null, p.get("CommonDTO").clusterId());
        assertEquals(2, p.get("CommonDTO").sharedWith().size());
    }

    @Test
    void businessExceptionIsASatelliteNotATechnicalClass() {
        ClusteringResult r = ClusteringPipeline.run(miniRdv().build(), NO_ADVICE, ClusteringParameters.defaults());
        Map<String, Placement> p = byLabel(r);

        Category cat = p.get("ResourceNotFoundException").category();
        assertTrue(cat == Category.CLUSTER_SATELLITE || cat == Category.SHARED || cat == Category.ORPHAN,
                "catégorie inattendue : " + cat);
        assertEquals(Category.CLUSTER_SATELLITE, cat);
        assertEquals(p.get("RdvService").clusterId(), p.get("ResourceNotFoundException").clusterId());
        assertEquals(Category.TRANSVERSAL, p.get("GlobalExceptionHandler").category());
    }

    @Test
    void adviceClassNamedLikeAnExceptionStaysTransversal() {
        G g = miniRdv().node("LegacyAdviceException", ClassType.EXCEPTION)
                .edge("RdvService", "LegacyAdviceException", k("USAGE", 3));
        Set<String> advice = Set.of(id("LegacyAdviceException"));

        ClusteringResult withAdvice = ClusteringPipeline.run(g.build(), advice, ClusteringParameters.defaults());
        ClusteringResult without = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        assertEquals(Category.TRANSVERSAL, byLabel(withAdvice).get("LegacyAdviceException").category());
        assertEquals(Category.CLUSTER_SATELLITE, byLabel(without).get("LegacyAdviceException").category());
    }

    @Test
    void technicalClassesAndEntryPointAreOutsideClusters() {
        ClusteringResult r = ClusteringPipeline.run(miniRdv().build(), NO_ADVICE, ClusteringParameters.defaults());
        Map<String, Placement> p = byLabel(r);

        for (String name : List.of("SecurityConfig", "JwtFilter", "JwtUtil")) {
            assertEquals(Category.TRANSVERSAL, p.get(name).category(), name);
            assertEquals(null, p.get(name).clusterId(), name);
        }
        assertEquals(Category.ENTRY_POINT, p.get("BackendApplication").category());
        assertEquals(1, r.entryPoints().size());
        assertTrue(r.transversalClasses().size() >= 4);
    }

    @Test
    void weightsComeFromCoefficientsNotFromTheRawEdgeWeight() {
        // GraphEdge.weight vaut 999 volontairement : seul weight(kinds) doit compter.
        G g = new G().node("A", ClassType.SERVICE).node("B", ClassType.REPOSITORY)
                .edgeRaw("A", "B", 999.0, k("FIELD", 1));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        double expected = EdgeWeightCalculator.weight(k("FIELD", 1));
        assertEquals(expected, r.weights().total(), 1e-12);
        assertTrue(Math.abs(r.weights().total() - 999.0) > 1.0);
        assertTrue(expected != 1.0, "FIELD doit avoir un coefficient différent du poids brut (1)");
    }

    @Test
    void weightsAreConservedAcrossCompartments() {
        GraphResult g = miniRdv().build();
        ClusteringResult r = ClusteringPipeline.run(g, NO_ADVICE, ClusteringParameters.defaults());

        assertEquals(independentTotal(g), r.weights().total(), 1e-9);
        assertEquals(r.weights().total(),
                r.weights().intra() + r.weights().inter() + r.weights().outside(), 1e-9);
        double interSum = r.clusterDependencies().stream().mapToDouble(ClusterDependency::weight).sum();
        assertEquals(r.weights().inter(), interSum, 1e-9);
        assertTrue(r.weights().outside() > 0, "les liens vers les classes transversales / partagées sont hors clusters");
    }

    @Test
    void interClusterDependenciesFollowTheOriginalDirection() {
        for (boolean forward : new boolean[] {true, false}) {
            G g = new G()
                    .node("A1", ClassType.SERVICE).node("A2", ClassType.SERVICE).node("A3", ClassType.SERVICE)
                    .node("B1", ClassType.SERVICE).node("B2", ClassType.SERVICE).node("B3", ClassType.SERVICE)
                    .edge("A1", "A2", k("FIELD", 3)).edge("A1", "A3", k("FIELD", 3)).edge("A2", "A3", k("FIELD", 3))
                    .edge("B1", "B2", k("FIELD", 3)).edge("B1", "B3", k("FIELD", 3)).edge("B2", "B3", k("FIELD", 3));
            if (forward) {
                g.edge("A1", "B1", k("USAGE", 1));
            } else {
                g.edge("B1", "A1", k("USAGE", 1));
            }
            ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

            assertEquals(2, r.clusters().size());
            assertEquals(1, r.clusterDependencies().size());
            ClusterDependency d = r.clusterDependencies().get(0);
            assertEquals(forward ? "C1" : "C2", d.from());
            assertEquals(forward ? "C2" : "C1", d.to());
            assertEquals(EdgeWeightCalculator.weight(k("USAGE", 1)), d.weight(), 1e-12);
            assertEquals(1, d.edgeCount());
        }
    }

    @Test
    void refinementCountsClustersInRealClassesNotContractedNodes() {
        // {A, B, C} : A et B forment un cycle ; 3 classes réelles, mais 2 nœuds après contraction.
        G g = new G()
                .node("A", ClassType.SERVICE).node("B", ClassType.SERVICE).node("C", ClassType.SERVICE)
                .node("D", ClassType.SERVICE).node("E", ClassType.SERVICE).node("F", ClassType.SERVICE)
                .edge("A", "B", k("FIELD", 2)).edge("B", "A", k("FIELD", 2))
                .edge("A", "C", k("FIELD", 2)).edge("B", "C", k("FIELD", 2))
                .edge("D", "E", k("FIELD", 3)).edge("D", "F", k("FIELD", 3)).edge("E", "F", k("FIELD", 3))
                .edge("C", "D", k("USAGE", 1));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        assertEquals(2, r.clusters().size());
        assertTrue(r.refinementDecisions().isEmpty(), "aucun petit cluster : " + r.refinementDecisions());
        Map<String, Placement> p = byLabel(r);
        assertEquals(p.get("A").clusterId(), p.get("B").clusterId());
    }

    @Test
    void coreCycleIsNeverSplitEvenWhenPulledInTwoDirections() {
        G g = new G().node("A", ClassType.SERVICE).node("B", ClassType.SERVICE)
                .node("X", ClassType.SERVICE).node("Y", ClassType.SERVICE)
                .edge("A", "B", k("USAGE", 1)).edge("B", "A", k("USAGE", 1))
                .edge("A", "X", k("FIELD", 6)).edge("B", "Y", k("FIELD", 6));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        Map<String, Placement> p = byLabel(r);
        assertEquals(p.get("A").clusterId(), p.get("B").clusterId());
        assertEquals(1, r.clusters().get(0).cyclicGroups().size() + (r.clusters().size() > 1
                ? r.clusters().get(1).cyclicGroups().size() : 0));
    }

    @Test
    void cycleThroughATransversalClassIsNotContractedAndRaisesAWarning() {
        G g = new G().node("A", ClassType.SERVICE).node("B", ClassType.SERVICE).node("T", ClassType.SECURITY)
                .node("X", ClassType.SERVICE).node("Y", ClassType.SERVICE)
                .edge("A", "B", k("USAGE", 1)).edge("B", "A", k("USAGE", 1))
                .edge("A", "T", k("USAGE", 1)).edge("T", "A", k("USAGE", 1))
                .edge("A", "X", k("FIELD", 6)).edge("B", "Y", k("FIELD", 6));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        Map<String, Placement> p = byLabel(r);
        assertFalse(p.get("A").clusterId().equals(p.get("B").clusterId()),
                "aucune contraction : A et B suivent leurs voisins respectifs");
        assertEquals(Category.TRANSVERSAL, p.get("T").category());
        assertEquals(1, r.warnings().size());
        assertTrue(r.warnings().get(0).contains("transversale"), r.warnings().get(0));
        assertTrue(r.clusters().stream().allMatch(c -> c.cyclicGroups().isEmpty()));
    }

    @Test
    void satelliteMemberOfACycleIsForcedIntoTheCoreCluster() {
        // RdvDTO est lié à Rdv par un cycle, mais utilisé surtout par l'autre domaine : il ne peut pas être « partagé ».
        G g = new G()
                .node("RdvService", ClassType.SERVICE).node("RdvRepository", ClassType.REPOSITORY)
                .node("Rdv", ClassType.ENTITY).node("RdvDTO", ClassType.DTO)
                .node("OtherService", ClassType.SERVICE).node("OtherRepository", ClassType.REPOSITORY)
                .node("Other", ClassType.ENTITY)
                .edge("RdvService", "RdvRepository", k("FIELD", 2)).edge("RdvService", "Rdv", k("FIELD", 2))
                .edge("RdvRepository", "Rdv", k("FIELD", 2))
                .edge("Rdv", "RdvDTO", k("FIELD", 1)).edge("RdvDTO", "Rdv", k("FIELD", 1))
                .edge("OtherService", "OtherRepository", k("FIELD", 2)).edge("OtherService", "Other", k("FIELD", 2))
                .edge("OtherRepository", "Other", k("FIELD", 2))
                .edge("OtherService", "RdvDTO", k("PARAMETER", 5));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        Map<String, Placement> p = byLabel(r);
        assertEquals(Category.CLUSTER_SATELLITE, p.get("RdvDTO").category());
        assertEquals(p.get("Rdv").clusterId(), p.get("RdvDTO").clusterId());
        assertTrue(p.get("RdvDTO").reason().contains("cycle"), p.get("RdvDTO").reason());
        assertFalse(p.get("RdvDTO").clusterId().equals(p.get("Other").clusterId()));
    }

    @Test
    void cycleWithoutAnyCoreClassOnlyRaisesAWarning() {
        G g = new G().node("A", ClassType.SERVICE).node("B", ClassType.SERVICE)
                .node("D1", ClassType.DTO).node("D2", ClassType.DTO)
                .edge("A", "B", k("FIELD", 1))
                .edge("D1", "D2", k("FIELD", 1)).edge("D2", "D1", k("FIELD", 1));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        assertEquals(1, r.warnings().size());
        assertTrue(r.warnings().get(0).contains("sans classe CORE"));
        assertEquals(Category.ORPHAN, byLabel(r).get("D1").category());
    }

    @Test
    void satellitesOfACycleWithoutCoreStayOrphanEvenWithADependencyOnACoreClass() {
        // D1 <-> D2 forment un cycle sans CORE ; D1 et D2 dépendent aussi de classes CORE
        // (sans ce traitement, SatelliteAssigner les rattacherait au cluster le plus lié).
        G g = new G()
                .node("A", ClassType.SERVICE).node("B", ClassType.REPOSITORY).node("C", ClassType.ENTITY)
                .node("D1", ClassType.DTO).node("D2", ClassType.DTO).node("LoneDTO", ClassType.DTO)
                .edge("A", "B", k("FIELD", 2)).edge("A", "C", k("FIELD", 2)).edge("B", "C", k("FIELD", 2))
                .edge("D1", "D2", k("FIELD", 1)).edge("D2", "D1", k("FIELD", 1))
                .edge("D1", "A", k("FIELD", 4))
                .edge("D2", "C", k("PARAMETER", 2))
                .edge("A", "LoneDTO", k("PARAMETER", 2));
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        Map<String, Placement> p = byLabel(r);
        for (String name : List.of("D1", "D2")) {
            assertEquals(Category.ORPHAN, p.get(name).category(), name);
            assertEquals(null, p.get(name).clusterId(), name);
            assertTrue(p.get(name).reason().contains("cycle sans classe CORE"), p.get(name).reason());
        }
        // Une classe satellite hors cycle, avec le même profil d'usage, reste rattachée normalement
        assertEquals(Category.CLUSTER_SATELLITE, p.get("LoneDTO").category());
        assertEquals(1, r.warnings().size());
        assertTrue(r.warnings().get(0).contains("sans classe CORE"));
        assertEquals(2, r.orphanClasses().size());
    }

    @Test
    void resultIsDeterministicAndIndependentOfInputOrder() {
        G g = miniRdv();
        ClusteringResult reference = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());
        assertEquals(reference, ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults()));
        for (int seed = 0; seed < 20; seed++) {
            ClusteringResult shuffled = ClusteringPipeline.run(g.build(new Random(seed)), NO_ADVICE,
                    ClusteringParameters.defaults());
            assertEquals(reference, shuffled, "seed " + seed);
        }
    }

    @Test
    void invariantsHoldForSeveralResolutions() {
        for (double resolution : new double[] {0.1, 0.5, 1.0, 2.0, 5.0}) {
            final double res = resolution;
            ClusteringResult r = assertDoesNotThrowResult(res);
            assertEquals(19, r.placements().size(), "résolution " + res);
            Map<String, Placement> p = byLabel(r);
            assertEquals(p.get("Rdv").clusterId(), p.get("Notification").clusterId(), "résolution " + res);
            assertEquals(p.get("Employe").clusterId(), p.get("Disponibilite").clusterId(), "résolution " + res);
        }
    }

    private ClusteringResult assertDoesNotThrowResult(double resolution) {
        ClusteringResult[] holder = new ClusteringResult[1];
        assertDoesNotThrow(() -> holder[0] = ClusteringPipeline.run(miniRdv().build(), NO_ADVICE,
                ClusteringParameters.withResolution(resolution)));
        return holder[0];
    }

    @Test
    void invalidParametersAreRejected() {
        for (double bad : new double[] {0.0, -1.0, Double.NaN, Double.POSITIVE_INFINITY}) {
            final double value = bad;
            assertThrows(InvalidClusteringParametersException.class,
                    () -> ClusteringParameters.withResolution(value));
        }
        assertThrows(InvalidClusteringParametersException.class,
                () -> new ClusteringParameters(1.0, 0, 0.5, 0.6, 0.25));
        assertThrows(InvalidClusteringParametersException.class,
                () -> new ClusteringParameters(1.0, 3, 1.5, 0.6, 0.25));
        assertEquals(1.0, ClusteringParameters.defaults().resolution(), 0.0);
    }

    @Test
    void graphsWithoutBusinessClassesAreHandled() {
        G g = new G().node("SecurityConfig", ClassType.CONFIGURATION).node("BackendApplication", ClassType.OTHER);
        ClusteringResult r = ClusteringPipeline.run(g.build(), NO_ADVICE, ClusteringParameters.defaults());

        assertTrue(r.clusters().isEmpty());
        assertEquals(2, r.placements().size());
        assertEquals(Category.TRANSVERSAL, byLabel(r).get("SecurityConfig").category());
        assertEquals(Category.ENTRY_POINT, byLabel(r).get("BackendApplication").category());

        ClusteringResult empty = ClusteringPipeline.run(new G().build(), NO_ADVICE, ClusteringParameters.defaults());
        assertTrue(empty.placements().isEmpty());
    }

    @Test
    void adviceClassesAreExtractedFromAnnotations() {
        var analysis = new com.pfa.migration.analysis.AnalysisResult("p", 3, 0, Map.of(), List.of(
                new com.pfa.migration.analysis.ClassInfo("demo.A", "A", "demo", "A.java", ClassType.EXCEPTION,
                        "class", List.of("RestControllerAdvice"), 0, 1),
                new com.pfa.migration.analysis.ClassInfo("demo.B", "B", "demo", "B.java", ClassType.EXCEPTION,
                        "class", List.of("ControllerAdvice"), 0, 1),
                new com.pfa.migration.analysis.ClassInfo("demo.C", "C", "demo", "C.java", ClassType.SERVICE,
                        "class", List.of("Service"), 0, 1)), List.of(), List.of());
        assertEquals(Set.of("demo.A", "demo.B"), ClusteringService.adviceClasses(analysis));
    }

    // ------------------------------------------------------------------ propriétés sur graphes aléatoires

    private static final String[] KINDS = {"EXTENDS", "IMPLEMENTS", "FIELD", "PARAMETER", "RETURN_TYPE",
            "INSTANTIATION", "STATIC_REFERENCE", "LOCAL_VARIABLE", "USAGE"};

    private static boolean isCoreType(ClassType t) {
        return t == ClassType.ENTITY || t == ClassType.REPOSITORY || t == ClassType.SERVICE
                || t == ClassType.CONTROLLER;
    }

    @Test
    void randomGraphsKeepEveryInvariant() {
        Random rnd = new Random(2024);
        ClassType[] allTypes = ClassType.values();
        for (int t = 0; t < 100; t++) {
            int n = 5 + rnd.nextInt(26);
            G g = new G();
            Set<String> advice = new TreeSet<>();
            for (int i = 0; i < n; i++) {
                ClassType type = allTypes[rnd.nextInt(allTypes.length)];
                String suffix = "";
                if (type == ClassType.EXCEPTION) {
                    suffix = rnd.nextBoolean() ? "Exception" : "Handler";
                    if (rnd.nextInt(10) < 3) {
                        advice.add(id("N" + i + suffix));
                    }
                } else if (type == ClassType.OTHER && rnd.nextInt(3) == 0) {
                    suffix = "Application";
                }
                g.node("N" + i + suffix, type);
            }
            List<String> labels = new ArrayList<>(g.types.keySet());
            int edgeCount = rnd.nextInt(n * 3);
            for (int i = 0; i < edgeCount; i++) {
                String a = labels.get(rnd.nextInt(n));
                String b = labels.get(rnd.nextInt(n));
                if (a.equals(b)) {
                    continue;
                }
                Map<String, Integer> kinds = new TreeMap<>();
                int nb = 1 + rnd.nextInt(3);
                for (int j = 0; j < nb; j++) {
                    kinds.merge(KINDS[rnd.nextInt(KINDS.length)], 1 + rnd.nextInt(3), Integer::sum);
                }
                g.edgeRaw(a, b, 7.0, kinds);
            }
            GraphResult graph = g.build();

            for (double resolution : new double[] {0.5, 1.0, 2.0}) {
                String ctx = "t=" + t + " res=" + resolution;
                ClusteringParameters params = ClusteringParameters.withResolution(resolution);
                ClusteringResult r = ClusteringPipeline.run(graph, advice, params);

                // partition complète
                Set<String> seen = new HashSet<>();
                r.placements().forEach(p -> assertTrue(seen.add(p.id()), ctx + " doublon " + p.id()));
                assertEquals(n, seen.size(), ctx);
                Map<String, Placement> byId = new TreeMap<>();
                r.placements().forEach(p -> byId.put(p.id(), p));

                // catégories vs types, recalculées indépendamment du code testé
                Map<String, GraphNode> nodes = new TreeMap<>();
                graph.nodes().forEach(nd -> nodes.put(nd.id(), nd));
                for (GraphNode nd : graph.nodes()) {
                    Category c = byId.get(nd.id()).category();
                    if (isCoreType(nd.type())) {
                        assertEquals(Category.CLUSTER_CORE, c, ctx + " " + nd.id());
                    } else if (nd.type() == ClassType.DTO) {
                        assertTrue(c == Category.CLUSTER_SATELLITE || c == Category.SHARED || c == Category.ORPHAN,
                                ctx + " " + nd.id() + " " + c);
                    } else if (nd.type() == ClassType.EXCEPTION) {
                        boolean business = nd.label().endsWith("Exception") && !advice.contains(nd.id());
                        if (business) {
                            assertTrue(c == Category.CLUSTER_SATELLITE || c == Category.SHARED
                                    || c == Category.ORPHAN, ctx + " exception métier " + nd.id() + " " + c);
                        } else {
                            assertEquals(Category.TRANSVERSAL, c, ctx + " " + nd.id());
                        }
                    } else if (nd.type() == ClassType.OTHER && nd.label().endsWith("Application")
                            && nd.inDegree() == 0 && nd.outDegree() == 0) {
                        assertEquals(Category.ENTRY_POINT, c, ctx + " " + nd.id());
                    } else {
                        assertEquals(Category.TRANSVERSAL, c, ctx + " " + nd.id());
                    }
                    if (c == Category.TRANSVERSAL || c == Category.ENTRY_POINT) {
                        assertEquals(null, byId.get(nd.id()).clusterId(), ctx);
                    }
                }

                // cycles : membres CORE ensemble, satellites membres dans le même cluster
                for (List<String> group : graph.cyclicGroups()) {
                    boolean technical = false;
                    List<String> core = new ArrayList<>();
                    List<String> satellites = new ArrayList<>();
                    for (String m : group) {
                        GraphNode nd = nodes.get(m);
                        if (isCoreType(nd.type())) {
                            core.add(m);
                        } else if (nd.type() == ClassType.DTO
                                || (nd.type() == ClassType.EXCEPTION && nd.label().endsWith("Exception")
                                && !advice.contains(m))) {
                            satellites.add(m);
                        } else {
                            technical = true;
                        }
                    }
                    if (!technical && core.isEmpty()) {
                        for (String m : satellites) {
                            assertEquals(Category.ORPHAN, byId.get(m).category(), ctx + " cycle sans CORE " + m);
                        }
                    }
                    if (technical || core.isEmpty()) {
                        continue;
                    }
                    java.util.Collections.sort(core);
                    String expected = byId.get(core.get(0)).clusterId();
                    for (String m : core) {
                        assertEquals(expected, byId.get(m).clusterId(), ctx + " cycle scindé " + group);
                    }
                    for (String m : satellites) {
                        assertEquals(expected, byId.get(m).clusterId(), ctx + " satellite de cycle " + m);
                    }
                }

                // conservation des poids, avec les coefficients
                assertEquals(independentTotal(graph), r.weights().total(), 1e-9, ctx);
                assertEquals(r.weights().total(),
                        r.weights().intra() + r.weights().inter() + r.weights().outside(), 1e-9);

                // déterminisme et indépendance vis-à-vis de l'ordre d'entrée
                assertEquals(r, ClusteringPipeline.run(graph, advice, params), ctx);
                GraphResult shuffled = g.build(new Random(t));
                assertEquals(r, ClusteringPipeline.run(shuffled, advice, params), ctx + " ordre mélangé");
            }
        }
    }
}
