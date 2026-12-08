package com.pfa.migration.analysis;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class CodeAnalysisServiceTest {

    private void write(Path root, String file, String content) throws IOException {
        Path p = root.resolve(file);
        Files.createDirectories(p.getParent());
        Files.writeString(p, content);
    }

    private boolean hasDep(AnalysisResult r, String from, String to) {
        return r.dependencies().stream().anyMatch(d -> d.from().equals(from) && d.to().equals(to));
    }

    @Test
    void analyzesSmallProject(@TempDir Path tmp) throws IOException {
        String id = UUID.randomUUID().toString();
        Path src = tmp.resolve(id).resolve("source/src/main/java/demo");

        write(src, "UserController.java", """
                package demo;
                @RestController
                public class UserController {
                    private final UserService service;
                    public UserController(UserService service) { this.service = service; }
                }
                """);
        write(src, "UserService.java", """
                package demo;
                @Service
                public class UserService {
                    private UserRepository repo;
                }
                """);
        write(src, "UserRepository.java", """
                package demo;
                public interface UserRepository extends JpaRepository<User, Long> { }
                """);
        write(src, "User.java", """
                package demo;
                @Entity
                public class User { }
                """);
        // Un fichier de test : doit être ignoré
        write(tmp.resolve(id).resolve("source/src/test/java/demo"), "UserTest.java",
                "package demo; public class UserTest { private UserService s; }");

        CodeAnalysisService service = new CodeAnalysisService(tmp.toString());
        AnalysisResult r = service.analyze(id);

        assertEquals(4, r.classCount());
        assertEquals(1L, r.countByType().get(ClassType.CONTROLLER));
        assertEquals(1L, r.countByType().get(ClassType.SERVICE));
        assertEquals(1L, r.countByType().get(ClassType.REPOSITORY));
        assertEquals(1L, r.countByType().get(ClassType.ENTITY));
        assertTrue(hasDep(r, "demo.UserController", "demo.UserService"));
        assertTrue(hasDep(r, "demo.UserService", "demo.UserRepository"));
        assertTrue(hasDep(r, "demo.UserRepository", "demo.User"));
        assertTrue(r.parseErrors().isEmpty());
    }

    @Test
    void unknownProjectThrows(@TempDir Path tmp) {
        CodeAnalysisService service = new CodeAnalysisService(tmp.toString());
        assertThrows(ProjectNotFoundException.class, () -> service.analyze("pas-un-uuid"));
        assertThrows(ProjectNotFoundException.class, () -> service.analyze(UUID.randomUUID().toString()));
    }
}