package com.pfa.migration.analysis;

import java.util.Map;

/** Dépendance orientée "from utilise to". weight = nombre total de références. */
public record DependencyInfo(String from, String to, int weight, Map<String, Integer> kinds) {
}