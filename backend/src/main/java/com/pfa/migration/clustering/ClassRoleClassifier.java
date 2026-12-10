package com.pfa.migration.clustering;

import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.analysis.ClassType;

final class ClassRoleClassifier {

    private ClassRoleClassifier() {
    }

    static ClassRole classify(GraphNode node) {
        return switch (node.type()) {
            case ENTITY, REPOSITORY, SERVICE, CONTROLLER -> ClassRole.CORE;
            case DTO -> ClassRole.DTO;
            case CONFIGURATION, SECURITY, EXCEPTION, COMPONENT -> ClassRole.TECHNICAL;
            case OTHER -> isEntryPoint(node)
                    ? ClassRole.ENTRY_POINT
                    : ClassRole.TECHNICAL;
        };
    }

    private static boolean isEntryPoint(GraphNode node) {
        return node.label().endsWith("Application")
                && node.inDegree() == 0
                && node.outDegree() == 0;
    }
}