package com.pfa.migration.upload;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.FileSystemUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProjectStorageService {

    private final Path workspaceRoot;
    private final ZipExtractor zipExtractor;

    public ProjectStorageService(
            @Value("${app.workspace-dir:workspaces}") String workspaceDir,
            ZipExtractor zipExtractor) {

        this.workspaceRoot = Path.of(workspaceDir).toAbsolutePath().normalize();
        this.zipExtractor = zipExtractor;
    }

    public ProjectUploadResponse store(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new InvalidZipException("Aucun fichier reçu.");
        }

        String originalName = file.getOriginalFilename() == null
                ? "projet.zip"
                : file.getOriginalFilename();

        if (!originalName.toLowerCase().endsWith(".zip")) {
            throw new InvalidZipException("Le fichier doit être une archive .zip.");
        }

        String projectId = UUID.randomUUID().toString();
        Path projectDir = workspaceRoot.resolve(projectId);
        Path sourceDir = projectDir.resolve("source");

        try (InputStream in = file.getInputStream()) {

            int entries = zipExtractor.extract(in, sourceDir);
            List<String> javaFiles = listJavaFiles(sourceDir);

            return new ProjectUploadResponse(
                    projectId,
                    originalName,
                    entries,
                    javaFiles.size(),
                    javaFiles
            );

        } catch (IOException e) {
            FileSystemUtils.deleteRecursively(projectDir.toFile());
            throw new UncheckedIOException("Erreur lors de la décompression du ZIP", e);

        } catch (InvalidZipException e) {
            FileSystemUtils.deleteRecursively(projectDir.toFile());
            throw e;
        }
    }

    private List<String> listJavaFiles(Path sourceDir) throws IOException {

        try (Stream<Path> walk = Files.walk(sourceDir)) {

            return walk
                    .filter(Files::isRegularFile)
                    .map(p -> sourceDir.relativize(p).toString().replace('\\', '/'))
                    .filter(p -> p.endsWith(".java"))
                    .filter(p -> !p.contains("/target/") && !p.startsWith("target/")
                            && !p.contains("node_modules/") && !p.contains(".git/"))
                    .sorted()
                    .toList();
        }
    }
}