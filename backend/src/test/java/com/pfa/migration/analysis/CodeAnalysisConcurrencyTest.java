package com.pfa.migration.analysis;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CodeAnalysisConcurrencyTest {

    @TempDir
    Path workspace;

    @Test
    void concurrentAnalysesRemainIndependent() throws Exception {

        String first = UUID.randomUUID().toString();
        String second = UUID.randomUUID().toString();

        createProject(first, "first");
        createProject(second, "second");

        CodeAnalysisService service =
                new CodeAnalysisService(workspace.toString());

        ExecutorService executor =
                Executors.newFixedThreadPool(8);

        CountDownLatch ready = new CountDownLatch(8);
        CountDownLatch start = new CountDownLatch(1);

        List<Future<Void>> results = new ArrayList<>();

        try {
            for (int worker = 0; worker < 8; worker++) {

                final String id = worker % 2 == 0
                        ? first : second;

                final String pkg = worker % 2 == 0
                        ? "first" : "second";

                results.add(executor.submit(() -> {

                    ready.countDown();

                    assertTrue(
                            start.await(30, TimeUnit.SECONDS)
                    );

                    for (int iteration = 0; iteration < 5; iteration++) {

                        AnalysisResult result = service.analyze(id);

                        assertEquals(id, result.projectId());

                        assertEquals(24, result.classCount());

                        assertEquals(24, result.dependencyCount());

                        assertTrue(
                                result.parseErrors().isEmpty(),
                                result.parseErrors().toString()
                        );

                        assertTrue(
                                result.classes().stream()
                                        .allMatch(info ->
                                                info.fqn().startsWith(pkg + "."))
                        );
                    }

                    return null;
                }));
            }

            assertTrue(ready.await(30, TimeUnit.SECONDS));

            start.countDown();

            for (Future<Void> future : results) {
                future.get(60, TimeUnit.SECONDS);
            }

        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    private void createProject(
            String projectId,
            String packageName
    ) throws Exception {

        Path source = workspace
                .resolve(projectId)
                .resolve("source")
                .resolve("src/main/java")
                .resolve(packageName);

        Files.createDirectories(source);

        for (int i = 0; i < 24; i++) {

            int next = (i + 1) % 24;

            String content =
                    "package " + packageName + ";\n" +
                    "public class A" + i + " {\n" +
                    "    private A" + next + " dependency;\n" +
                    "}\n";

            Files.writeString(
                    source.resolve("A" + i + ".java"),
                    content
            );
        }
    }
}