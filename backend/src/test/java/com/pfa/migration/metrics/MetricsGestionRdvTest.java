package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringService;
import com.pfa.migration.graph.DependencyGraphService;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.Compartment;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * Valeurs de référence extraites INDÉPENDAMMENT (PowerShell) : elles ne sont que des constantes de comparaison
 * dans ce test. Le test ÉCHOUE (jamais ignoré) si le dossier samples est introuvable.
 */
class MetricsGestionRdvTest {

    private static final List<Path> CANDIDATES = List.of(
            Path.of("..", "samples", "gestion-rdv", "backend"),
            Path.of("samples", "gestion-rdv", "backend"));

    /** Même clustering que /clustering : on capture le résultat réellement utilisé par MetricsService. */
    private static final class CapturingClusteringService extends ClusteringService {
        ClusteringResult last;

        CapturingClusteringService(DependencyGraphService g, CodeAnalysisService a) {
            super(g, a);
        }

        @Override
        public ClusteringResult cluster(String projectId, double resolution) {
            last = super.cluster(projectId, resolution);
            return last;
        }
    }

    @Test
    void referenceProjectMatchesTheIndependentlyExtractedValues(@TempDir Path tmp) throws IOException {
        Path sample = CANDIDATES.stream().filter(Files::isDirectory).findFirst().orElse(null);
        assertTrue(sample != null, "Dossier de référence introuvable. Chemins essayés : " + CANDIDATES
                + " (répertoire courant : " + Path.of("").toAbsolutePath() + ")");
        String id = UUID.randomUUID().toString();
        copyProject(sample, tmp.resolve(id).resolve("source"));

        CodeAnalysisService analysis = new CodeAnalysisService(tmp.toString());
        DependencyGraphService graphService = new DependencyGraphService(analysis);
        CapturingClusteringService capturing = new CapturingClusteringService(graphService, analysis);
        MetricsResult m = new MetricsService(capturing, graphService).metrics(id, 1.0);
        GraphResult g = graphService.build(id);

        // cohérence avec /clustering : même résultat à résolution égale, mêmes clusters
        ClusteringResult fresh = new ClusteringService(graphService, analysis).cluster(id, 1.0);
        assertEquals(fresh, capturing.last, "/metrics et /clustering doivent produire le même clustering");
        assertEquals(capturing.last.clusters().size(), m.clusterCount());
        assertEquals(capturing.last.clusters().stream().map(c -> c.id()).toList(),
                m.clusters().stream().map(MetricsResult.ClusterMetric::clusterId).toList());
        assertEquals(capturing.last.placements().stream().filter(p -> p.category() == Category.CLUSTER_CORE).count(),
                m.coreClassCount());

        // comptages
        assertEquals(41, g.nodes().size());
        assertEquals(98, g.edges().size());
        assertEquals(98, m.edges().totalEdges());
        assertEquals(4, m.clusterCount());
        assertEquals(29, m.coreClassCount());
        assertEquals(75, m.coupling().totalEdges());
        assertEquals(27, m.coupling().crossEdges());
        assertEquals(98, m.edges().compartments().stream().mapToInt(t -> t.edgeCount()).sum());
        assertEquals(capturing.last.weights().total(), m.edges().totalWeight(), 1e-6);
        for (var t : m.edges().compartments()) {
            if (t.compartment() == Compartment.CORE_CORE) {
                assertEquals(75, t.edgeCount());
                assertEquals(303.0, t.weight(), 1e-6);
            } else if (t.compartment() == Compartment.SATELLITE) {
                assertEquals(7, t.edgeCount());
                assertEquals(34.0, t.weight(), 1e-6);
            } else if (t.compartment() == Compartment.SHARED) {
                assertEquals(13, t.edgeCount());
                assertEquals(62.0, t.weight(), 1e-6);
            } else if (t.compartment() == Compartment.TRANSVERSAL) {
                assertEquals(3, t.edgeCount());
                assertEquals(9.0, t.weight(), 1e-6);
            }
        }
        assertEquals(Map.of("SERVICE->ENTITY", 7, "ENTITY->ENTITY", 6, "SERVICE->REPOSITORY", 6,
                "CONTROLLER->REPOSITORY", 5, "CONTROLLER->ENTITY", 2, "CONTROLLER->SERVICE", 1),
                m.edges().crossEdgesByTypePair());

        // critères
        // Reference independante : poids entiers extraits en PowerShell.
        // C1=(59,47), C2=(52,43), C3=(82,63), C4=(27,13).
        // Somme Wint=220 ; somme Wext=166.
        double referenceCohesion = (59.0 / 106 + 52.0 / 95 + 82.0 / 145 + 27.0 / 40) / 4.0;
        assertEquals(referenceCohesion, criterion(m, ScoreCalculator.COHESION), 1e-12);

        Map<String, List<Double>> expectedWeights = Map.of(
                "C1", List.of(59.0, 47.0),
                "C2", List.of(52.0, 43.0),
                "C3", List.of(82.0, 63.0),
                "C4", List.of(27.0, 13.0));
        assertEquals(expectedWeights.size(), m.clusters().size());
        for (var cluster : m.clusters()) {
            assertEquals(expectedWeights.get(cluster.clusterId()),
                    List.of(cluster.wInt(), cluster.wExt()),
                    "Poids du cluster " + cluster.clusterId());
        }
        assertEquals(0.64, criterion(m, ScoreCalculator.COUPLING), 1e-9);
        assertEquals(0.75, m.clusterGraph().density(), 1e-9);
        assertEquals(3, m.clusterGraph().clustersInCycle());
        assertEquals(0.25, criterion(m, ScoreCalculator.GROUP_DEPENDENCIES), 1e-9);
        assertEquals(8, m.coherence().chainCount());
        assertEquals(5, m.coherence().coupleCount());
        assertEquals(0.10, criterion(m, ScoreCalculator.FUNCTIONAL_COHERENCE), 1e-9);
        assertTrue(m.coherence().lowSample());

        // score recalculé depuis les critères et les poids appliqués (jamais lu comme constante en production)
        double recomputed = 0;
        for (ScoreCalculator.Criterion c : m.score().criteria()) {
            recomputed += c.appliedWeight() * c.value();
        }
        assertEquals(recomputed, m.score().total(), 1e-9);
        // Score calcule depuis les quatre criteres de reference.
        double referenceScore = 30 * referenceCohesion + 30 * 0.64 + 20 * 0.25 + 20 * 0.10;
        assertEquals(referenceScore, m.score().total(), 1e-9);

        // ponts : définition touchedClusters >= 2, et 5 au plus
        assertTrue(m.bridges().bridges().size() <= MetricsPipeline.BRIDGE_LIMIT);
        assertTrue(m.bridges().bridges().stream().allMatch(b -> b.touchedClusters() >= 2));

        // affichage pour relecture ; aucune assertion de supériorité sur les baselines
        System.out.println("Gestion RDV : score " + m.score().total());
        m.bridges().bridges().forEach(b -> System.out.println("  pont " + b.label() + " " + b.type() + " "
                + b.externalEdgeCount() + " arêtes, " + b.touchedClusters() + " clusters"));
        m.baselines().forEach(b -> System.out.println("  baseline " + b.name() + " score " + b.score()
                + " k=" + b.clusterCount() + " comparable=" + b.comparableWeights()));
        m.warnings().forEach(w -> System.out.println("  AVERTISSEMENT : " + w));
    }

    private static double criterion(MetricsResult m, String key) {
        return m.score().criteria().stream().filter(c -> c.key().equals(key)).findFirst().orElseThrow().value();
    }

    private static void copyProject(Path from, Path to) throws IOException {
        try (Stream<Path> walk = Files.walk(from)) {
            walk.filter(Files::isRegularFile).forEach(p -> {
                try {
                    Path target = to.resolve(from.relativize(p).toString());
                    Files.createDirectories(target.getParent());
                    Files.copy(p, target);
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            });
        }
    }
}
