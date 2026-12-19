package com.pfa.migration.analysis;

import java.util.List;
import java.util.Map;

public record AnalysisResult(
        String projectId,
        int classCount,
        int dependencyCount,
        Map<ClassType, Long> countByType,
        List<ClassInfo> classes,
        List<DependencyInfo> dependencies,
        List<String> parseErrors) {
}