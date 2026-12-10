package com.pfa.migration.clustering;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import com.pfa.migration.analysis.AnalysisResult;
import com.pfa.migration.analysis.CodeAnalysisService;
import java.io.IOException;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class EdgeKindsContractTest {

    private static final Set<String> EXPECTED_KINDS = Set.of(
            "EXTENDS", "IMPLEMENTS", "FIELD", "PARAMETER", "RETURN_TYPE",
            "INSTANTIATION", "STATIC_REFERENCE", "LOCAL_VARIABLE", "USAGE");

    @Test
    void everyProducedKindHasAnExplicitCoefficient(@TempDir Path tmp) throws IOException {
        String id = UUID.randomUUID().toString();
        Path src = tmp.resolve(id).resolve("source/src/main/java/demo");
        Files.createDirectories(src);
        Files.writeString(src.resolve("Base.java"), "package demo; public class Base { }");
        Files.writeString(src.resolve("Api.java"), "package demo; public interface Api { }");
        Files.writeString(src.resolve("Util.java"),
                "package demo; public class Util { public static int K = 1; }");
        Files.writeString(src.resolve("Dep.java"), "package demo; public class Dep { }");
        Files.writeString(src.resolve("All.java"), """
                package demo;
                public class All extends Base implements Api {
                    private Dep field;
                    public Dep ret(Dep param) throws Exception {
                        Dep local = new Dep();
                        int x = Util.K;
                        Object o = (Dep) param;
                        return local;
                    }
                }
                """);

        AnalysisResult r = new CodeAnalysisService(tmp.toString()).analyze(id);

        Set<String> produced = new TreeSet<>();
        r.dependencies().forEach(d -> produced.addAll(d.kinds().keySet()));

        // 1. Le scénario doit produire les 9 natures attendues (d'autres natures sont tolérées).
        Set<String> notProduced = new TreeSet<>(EXPECTED_KINDS);
        notProduced.removeAll(produced);
        assertTrue(notProduced.isEmpty(), "Natures attendues non produites : " + notProduced);

        // 2. Chaque nature produite doit avoir un coefficient explicite dans WEIGHTS.
        Set<String> withoutCoefficient = new TreeSet<>(produced);
        withoutCoefficient.removeAll(explicitKinds());
        assertTrue(withoutCoefficient.isEmpty(),
                "Natures sans coefficient explicite : " + withoutCoefficient);
    }

    /** Lit la map statique WEIGHTS par réflexion, sans toucher à l'API ni au constructeur privé. */
    private static Set<String> explicitKinds() {
        Field f;
        try {
            f = EdgeWeightCalculator.class.getDeclaredField("WEIGHTS");
        } catch (NoSuchFieldException e) {
            return fail("EdgeWeightCalculator n'a pas de champ WEIGHTS : adapte le nom dans ce test");
        }
        assertTrue(Modifier.isStatic(f.getModifiers()), "WEIGHTS devrait être statique");
        f.setAccessible(true);
        Object value;
        try {
            value = f.get(null);
        } catch (IllegalAccessException e) {
            return fail("Lecture de WEIGHTS impossible : " + e.getMessage());
        }
        assertTrue(value instanceof Map, "WEIGHTS n'est pas une Map");
        Set<String> keys = new TreeSet<>();
        for (Object k : ((Map<?, ?>) value).keySet()) {
            keys.add(String.valueOf(k));
        }
        return keys;
    }
}