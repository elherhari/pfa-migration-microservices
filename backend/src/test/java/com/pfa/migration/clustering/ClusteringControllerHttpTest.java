package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.common.ApiExceptionHandler;
import com.pfa.migration.graph.DependencyGraphService;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Tests HTTP de GET /api/projects/{id}/clustering avec le vrai contrôleur, le vrai service
 * et le vrai ApiExceptionHandler. Aucun état partagé : un espace temporaire et un MockMvc
 * neufs pour chaque test, donc aucune dépendance à l'ordre d'exécution.
 */
class ClusteringControllerHttpTest {

    private static final Pattern RESOLUTION_FIELD =
            Pattern.compile("\"resolution\"\\s*:\\s*([-+0-9.eE]+)");

    @TempDir
    Path workspace;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        CodeAnalysisService analysis = new CodeAnalysisService(workspace.toString());
        DependencyGraphService graph = new DependencyGraphService(analysis);
        ClusteringService service = new ClusteringService(graph, analysis);
        mvc = MockMvcBuilders.standaloneSetup(new ClusteringController(service))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    // ---------- succès ----------

    @Test
    void withoutParameterTheDefaultResolutionIsOne() throws Exception {
        String id = createProject();

        var response = call(id, null);

        assertEquals(200, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        assertEquals(1.0, resolutionOf(response.getContentAsString()), 1e-12);
    }

    @Test
    void anExplicitResolutionIsPassedThrough() throws Exception {
        String id = createProject();

        var response = call(id, "2.5");

        assertEquals(200, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        assertEquals(2.5, resolutionOf(response.getContentAsString()), 1e-12);
    }

    // ---------- validation : 400 ----------

    @Test
    void zeroIsRejected() throws Exception {
        assertRejected("0", true);
    }

    @Test
    void negativeValueIsRejected() throws Exception {
        assertRejected("-1", true);
    }

    @Test
    void nanIsRejected() throws Exception {
        assertRejected("NaN", true);
    }

    @Test
    void infinityIsRejected() throws Exception {
        assertRejected("Infinity", true);
    }

    @Test
    void nonNumericValueIsRejected() throws Exception {
        // Le corps dépend de la façon dont Spring et ApiExceptionHandler gèrent l'erreur de conversion :
        // on vérifie uniquement le statut.
        assertRejected("abc", false);
    }

    // ---------- projet inexistant : 404 ----------

    @Test
    void unknownProjectWithValidResolutionIsNotFound() throws Exception {
        var response = call(UUID.randomUUID().toString(), "1.0");

        assertEquals(404, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        assertTrue(response.getContentAsString().contains("\"error\""),
                "corps sans champ error : " + shorten(response.getContentAsString()));
    }

    @Test
    void identifierThatIsNotAUuidIsNotFound() throws Exception {
        var response = call("abc", "1.0");

        assertEquals(404, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
    }

    // ---------- utilitaires ----------

    /**
     * Le projet existe réellement (contrôle préalable en 200) : le 400 ne peut donc venir que
     * de la validation de resolution, quel que soit l'ordre « valider / chercher le projet ».
     */
    private void assertRejected(String value, boolean expectErrorBody) throws Exception {
        String id = createProject();
        var baseline = call(id, "1.0");
        assertEquals(200, baseline.getStatus(),
                "le projet de test doit être analysable. Corps : " + shorten(baseline.getContentAsString()));

        var response = call(id, value);

        assertEquals(400, response.getStatus(),
                "resolution=" + value + " devrait être refusée. Corps : " + shorten(response.getContentAsString()));
        if (expectErrorBody) {
            assertTrue(response.getContentAsString().contains("\"error\""),
                    "corps sans champ error : " + shorten(response.getContentAsString()));
        }
    }

    private org.springframework.mock.web.MockHttpServletResponse call(String id, String resolution)
            throws Exception {
        var request = get("/api/projects/{id}/clustering", id);
        if (resolution != null) {
            request = request.param("resolution", resolution);
        }
        return mvc.perform(request).andReturn().getResponse();
    }

    private static double resolutionOf(String body) {
        Matcher m = RESOLUTION_FIELD.matcher(body);
        assertTrue(m.find(), "pas de champ resolution dans : " + shorten(body));
        return Double.parseDouble(m.group(1));
    }

    private static String shorten(String s) {
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }

    /** Petit projet Spring (contrôleur, service, repository, entité), comme dans les tests d'analyse. */
    private String createProject() throws IOException {
        String id = UUID.randomUUID().toString();
        Path src = workspace.resolve(id).resolve("source/src/main/java/demo");
        Files.createDirectories(src);
        Files.writeString(src.resolve("OrderController.java"), """
                package demo;
                @RestController
                public class OrderController {
                    private OrderService service;
                }
                """);
        Files.writeString(src.resolve("OrderService.java"), """
                package demo;
                @Service
                public class OrderService {
                    private OrderRepository repo;
                }
                """);
        Files.writeString(src.resolve("OrderRepository.java"), """
                package demo;
                public interface OrderRepository extends JpaRepository<Order, Long> { }
                """);
        Files.writeString(src.resolve("Order.java"), """
                package demo;
                @Entity
                public class Order { }
                """);
        return id;
    }
}