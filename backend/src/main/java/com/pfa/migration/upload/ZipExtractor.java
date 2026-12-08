
package com.pfa.migration.upload;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import org.springframework.stereotype.Component;

/**
 * Décompresse un ZIP en se protégeant de :
 * - Zip Slip : chemins malveillants
 * - Zip Bomb : trop d'entrées ou données excessives
 */
@Component
public class ZipExtractor {

    private static final int MAX_ENTRIES = 20_000;
    private static final long MAX_TOTAL_BYTES = 300L * 1024 * 1024;

    public int extract(InputStream in, Path targetDir) throws IOException {

        Path root = targetDir.toAbsolutePath().normalize();
        Files.createDirectories(root);

        int entries = 0;
        long totalBytes = 0;
        byte[] buffer = new byte[8192];

        try (ZipInputStream zis = new ZipInputStream(in)) {

            ZipEntry entry;

            while ((entry = zis.getNextEntry()) != null) {

                entries++;

                if (entries > MAX_ENTRIES) {
                    throw new InvalidZipException(
                            "ZIP refusé : trop de fichiers (max " + MAX_ENTRIES + ").");
                }

                String name = entry.getName().replace('\\', '/');

                Path out;

                try {
                    out = root.resolve(name).normalize();
                } catch (InvalidPathException e) {
                    throw new InvalidZipException(
                            "Nom de fichier invalide dans le ZIP : " + entry.getName());
                }

                if (!out.startsWith(root)) {
                    throw new InvalidZipException(
                            "ZIP refusé : chemin dangereux : " + entry.getName());
                }

                if (entry.isDirectory()) {
                    Files.createDirectories(out);
                    zis.closeEntry();
                    continue;
                }

                Files.createDirectories(out.getParent());

                try (OutputStream os = Files.newOutputStream(out)) {

                    int n;

                    while ((n = zis.read(buffer)) > 0) {

                        totalBytes += n;

                        if (totalBytes > MAX_TOTAL_BYTES) {
                            throw new InvalidZipException(
                                    "ZIP refusé : taille décompressée trop grande.");
                        }

                        os.write(buffer, 0, n);
                    }
                }

                zis.closeEntry();
            }
        }

        if (entries == 0) {
            throw new InvalidZipException(
                    "Le fichier n'est pas un ZIP valide ou il est vide.");
        }

        return entries;
    }
}
