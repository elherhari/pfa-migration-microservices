package com.pfa.migration.upload;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ZipExtractorTest {

    private final ZipExtractor extractor = new ZipExtractor();

    private byte[] zipOf(String entryName, String content) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(bos)) {
            zos.putNextEntry(new ZipEntry(entryName));
            zos.write(content.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return bos.toByteArray();
    }

    @Test
    void extractsValidZip(@TempDir Path tmp) throws IOException {
        byte[] zip = zipOf("src/Main.java", "class Main {}");
        int entries = extractor.extract(new ByteArrayInputStream(zip), tmp);
        assertEquals(1, entries);
        assertTrue(Files.exists(tmp.resolve("src/Main.java")));
    }

    @Test
    void rejectsZipSlip(@TempDir Path tmp) throws IOException {
        byte[] zip = zipOf("../evil.txt", "boom");
        assertThrows(InvalidZipException.class,
                () -> extractor.extract(new ByteArrayInputStream(zip), tmp.resolve("target")));
    }

    @Test
    void rejectsEmptyOrInvalidFile(@TempDir Path tmp) {
        byte[] notAZip = "ceci n'est pas un zip".getBytes(StandardCharsets.UTF_8);
        assertThrows(InvalidZipException.class,
                () -> extractor.extract(new ByteArrayInputStream(notAZip), tmp));
    }
}