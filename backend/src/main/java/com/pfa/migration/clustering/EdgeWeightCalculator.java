package com.pfa.migration.clustering;

import java.util.Map;

public final class EdgeWeightCalculator {

    private static final Map<String, Integer> WEIGHTS = Map.of(
            "EXTENDS", 3,
            "IMPLEMENTS", 3,
            "FIELD", 3,
            "PARAMETER", 2,
            "RETURN_TYPE", 2,
            "INSTANTIATION", 2,
            "STATIC_REFERENCE", 2,
            "LOCAL_VARIABLE", 1,
            "USAGE", 1
    );

    private EdgeWeightCalculator() {
    }

    public static double weight(Map<String, Integer> kinds) {
        if (kinds == null || kinds.isEmpty()) {
            return 0.0;
        }

        return kinds.entrySet().stream()
                .mapToDouble(entry ->
                        entry.getValue() * WEIGHTS.getOrDefault(entry.getKey(), 1))
                .sum();
    }
}