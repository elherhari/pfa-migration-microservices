package com.pfa.migration.graph;

import java.util.List;

public record GraphResult(
        String projectId,
        int nodeCount,
        int edgeCount,
        int weaklyConnectedComponents,
        List<List<String>> cyclicGroups,
        List<String> isolatedNodes,
        List<GraphNode> nodes,
        List<GraphEdge> edges) {
}