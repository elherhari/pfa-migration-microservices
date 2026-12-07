
package com.pfa.migration.upload;

import java.util.List;

public record ProjectUploadResponse(
        String projectId,
        String originalFilename,
        int totalEntries,
        int javaFileCount,
        List<String> javaFiles) {
}
