package com.pfa.migration.graph;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pfa.migration.analysis.CodeAnalysisService;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DependencyGraphServiceTest {

    private void write(Path dir, String file, String content) throws IOException {
        Files.createDirectories(dir);
        Files.writeString(dir.resolve(file), content);
    }

    @Test
    void buildsGraphWithCycleAndIsolatedNode(@TempDir Path tmp) throws IOException {
        String id = UUID.randomUUID().toString();
        Path src = tmp.resolve(id).resolve("source/src/main/java/demo");
        write(src, "A.java", "package demo; public class A { private B b; }");
        write(src, "B.java", "package demo; public class B { private A a; }");
        write(src, "C.java", "package demo; public class C { }");

        DependencyGraphService service =
                new DependencyGraphService(new CodeAnalysisService(tmp.toString()));
        GraphResult r = service.build(id);

        assertEquals(3, r.nodeCount());
        assertEquals(2, r.edgeCount());
        assertEquals(2, r.weaklyConnectedComponents());
        assertEquals(List.of(List.of("demo.A", "demo.B")), r.cyclicGroups());
        assertEquals(List.of("demo.C"), r.isolatedNodes());

        GraphNode a = r.nodes().stream().filter(n -> n.id().equals("demo.A")).findFirst().orElseThrow();
        assertEquals(1, a.inDegree());
        assertEquals(1, a.outDegree());
        assertTrue(a.weightedOut() >= 1.0);
    }
}