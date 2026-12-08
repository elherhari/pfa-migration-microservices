package com.pfa.migration.graph;

import java.util.Map;

public record GraphEdge(String source, String target, double weight, Map<String, Integer> kinds) {
}