package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.clustering.ClusteringService;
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

/** GET /api/projects/{id}/metrics avec le vrai contrôleur, les vrais services et le vrai ApiExceptionHandler. */
class MetricsControllerHttpTest {

    private static final Pattern RESOLUTION = Pattern.compile("\"resolution\"\\s*:\\s*([-+0-9.eE]+)");

    @TempDir
    Path workspace;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        CodeAnalysisService analysis = new CodeAnalysisService(workspace.toString());
        DependencyGraphService graph = new DependencyGraphService(analysis);
        ClusteringService clustering = new ClusteringService(graph, analysis);
        mvc = MockMvcBuilders.standaloneSetup(new MetricsController(new MetricsService(clustering, graph)))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void defaultResolutionIsOne() throws Exception {
        var response = call(createProject(), null);
        assertEquals(200, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        Matcher m = RESOLUTION.matcher(response.getContentAsString());
        assertTrue(m.find(), "pas de champ resolution");
        assertEquals(1.0, Double.parseDouble(m.group(1)), 1e-12);
        assertTrue(response.getContentAsString().contains("\"score\""));
    }

    @Test
    void anExplicitResolutionIsPassedThrough() throws Exception {
        var response = call(createProject(), "2.5");
        assertEquals(200, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        Matcher m = RESOLUTION.matcher(response.getContentAsString());
        assertTrue(m.find());
        assertEquals(2.5, Double.parseDouble(m.group(1)), 1e-12);
    }

    @Test
    void zeroIsRejected() throws Exception {
        assertRejected("0");
    }

    @Test
    void negativeIsRejected() throws Exception {
        assertRejected("-1");
    }

    @Test
    void nanIsRejected() throws Exception {
        assertRejected("NaN");
    }

    @Test
    void infinityIsRejected() throws Exception {
        assertRejected("Infinity");
    }

    @Test
    void nonNumericIsRejected() throws Exception {
        assertRejected("abc");
    }

    @Test
    void unknownProjectIsNotFound() throws Exception {
        var response = call(UUID.randomUUID().toString(), "1.0");
        assertEquals(404, response.getStatus(), "corps : " + shorten(response.getContentAsString()));
        assertTrue(response.getContentAsString().contains("\"error\""));
    }

    @Test
    void identifierThatIsNotAUuidIsNotFound() throws Exception {
        assertEquals(404, call("abc", "1.0").getStatus());
    }

    private void assertRejected(String value) throws Exception {
        String id = createProject();
        assertEquals(200, call(id, "1.0").getStatus(), "le projet de test doit être analysable");
        var response = call(id, value);
        assertEquals(400, response.getStatus(),
                "resolution=" + value + " devrait être refusée. Corps : " + shorten(response.getContentAsString()));
    }

    private org.springframework.mock.web.MockHttpServletResponse call(String id, String resolution)
            throws Exception {
        var request = get("/api/projects/{id}/metrics", id);
        if (resolution != null) {
            request = request.param("resolution", resolution);
        }
        return mvc.perform(request).andReturn().getResponse();
    }

    private static String shorten(String s) {
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }

    private String createProject() throws IOException {
        String id = UUID.randomUUID().toString();
        Path src = workspace.resolve(id).resolve("source/src/main/java/demo");
        Files.createDirectories(src);
        Files.writeString(src.resolve("OrderController.java"),
                "package demo;\n@RestController\npublic class OrderController {\n    private OrderService service;\n}\n");
        Files.writeString(src.resolve("OrderService.java"),
                "package demo;\n@Service\npublic class OrderService {\n    private OrderRepository repo;\n}\n");
        Files.writeString(src.resolve("OrderRepository.java"),
                "package demo;\npublic interface OrderRepository extends JpaRepository<Order, Long> { }\n");
        Files.writeString(src.resolve("Order.java"), "package demo;\n@Entity\npublic class Order { }\n");
        return id;
    }
}
