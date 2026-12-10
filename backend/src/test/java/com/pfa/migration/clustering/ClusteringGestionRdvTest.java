package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.graph.DependencyGraphService;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * Test d'intégration sur le projet de référence. Il ÉCHOUE (et n'est jamais ignoré) si le dossier
 * samples/gestion-rdv/backend est introuvable : un problème de chemin ne doit pas passer inaperçu.
 */
class ClusteringGestionRdvTest {

    private static final List<Path> CANDIDATES = List.of(
            Path.of("..", "samples", "gestion-rdv", "backend"),   // Maven lancé depuis backend/
            Path.of("samples", "gestion-rdv", "backend"));        // lancé depuis la racine du dépôt

    @Test
    void referenceProjectKeepsAllInvariants(@TempDir Path tmp) throws IOException {
        Path sample = CANDIDATES.stream().filter(Files::isDirectory).findFirst().orElse(null);
        assertTrue(sample != null, "Dossier de référence introuvable. Chemins essayés : " + CANDIDATES
                + " (répertoire courant : " + Path.of("").toAbsolutePath() + ")");

        String id = UUID.randomUUID().toString();
        copyProject(sample, tmp.resolve(id).resolve("source"));

        CodeAnalysisService analysis = new CodeAnalysisService(tmp.toString());
        ClusteringService service = new ClusteringService(new DependencyGraphService(analysis), analysis);

        // Le pipeline contrôle lui-même tous ses invariants et lève une exception s'ils sont violés.
        ClusteringResult r = service.cluster(id, 1.0);

        assertEquals(41, r.nodeCount(), "Gestion RDV compte 41 classes de production");
        assertEquals(41, r.placements().size());
        assertEquals(41, r.placements().stream().map(Placement::id).distinct().count());

        assertEquals(1, r.entryPoints().size());
        assertTrue(r.entryPoints().get(0).label().equals("BackendApplication"));

        assertSameCluster(r, "Disponibilite", "Employe");
        assertSameCluster(r, "Notification", "RendezVous");

        // Classes de sécurité : techniques, donc hors clusters
        for (Placement p : r.placements()) {
            if (p.label().equals("SecurityConfig") || p.label().equals("JwtFilter") || p.label().equals("JwtUtil")) {
                assertEquals(Category.TRANSVERSAL, p.category(), p.label());
            }
        }
        assertFalse(r.clusters().isEmpty());
        assertEquals(r.weights().total(),
                r.weights().intra() + r.weights().inter() + r.weights().outside(), 1e-9);

        // Aucun nombre de clusters n'est imposé ; on l'affiche pour l'examiner à la main.
        System.out.println("Gestion RDV : " + r.clusters().size() + " clusters, modularité "
                + r.modularityFinal() + ", transversales : "
                + r.transversalClasses().stream().map(Placement::label).toList());
        r.clusters().forEach(c -> System.out.println("  " + c.id() + " " + c.suggestedName() + " : "
                + c.coreClasses().size() + " classes métier, " + c.satellites().size() + " satellites"));
        r.warnings().forEach(w -> System.out.println("  AVERTISSEMENT : " + w));
    }

    private static void assertSameCluster(ClusteringResult r, String a, String b) {
        Placement pa = find(r, a);
        Placement pb = find(r, b);
        assertEquals(Category.CLUSTER_CORE, pa.category(), a);
        assertEquals(pa.clusterId(), pb.clusterId(), a + " et " + b + " doivent rester ensemble");
    }

    private static Placement find(ClusteringResult r, String label) {
        return r.placements().stream().filter(p -> p.label().equals(label)).findFirst()
                .orElseThrow(() -> new AssertionError("Classe absente du résultat : " + label));
    }

    private static void copyProject(Path from, Path to) throws IOException {
        try (Stream<Path> walk = Files.walk(from)) {
            walk.forEach(src -> {
                Path rel = from.relativize(src);
                for (Path part : rel) {
                    String n = part.toString();
                    if (n.equals("target") || n.equals("node_modules") || n.equals(".git")) {
                        return;
                    }
                }
                try {
                    Path dest = to.resolve(rel.toString());
                    if (Files.isDirectory(src)) {
                        Files.createDirectories(dest);
                    } else {
                        Files.createDirectories(dest.getParent());
                        Files.copy(src, dest);
                    }
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            });
        }
    }
}
