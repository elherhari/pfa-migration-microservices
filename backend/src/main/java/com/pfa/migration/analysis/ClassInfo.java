package com.pfa.migration.analysis;

import java.util.List;

public record ClassInfo(
        String fqn,
        String simpleName,
        String packageName,
        String filePath,
        ClassType type,
        String kind,
        List<String> annotations,
        int methodCount,
        int lineCount) {
}