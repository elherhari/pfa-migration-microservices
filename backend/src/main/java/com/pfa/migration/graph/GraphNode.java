
package com.pfa.migration.graph;

import com.pfa.migration.analysis.ClassType;

public record GraphNode(
        String id,
        String label,
        String packageName,
        ClassType type,
        int inDegree,
        int outDegree,
        double weightedIn,
        double weightedOut) {
}
