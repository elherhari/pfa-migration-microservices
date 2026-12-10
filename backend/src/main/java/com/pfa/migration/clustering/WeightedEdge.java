package com.pfa.migration.clustering;

/** Dépendance orientée « from utilise to », avec son poids ajusté. */
public record WeightedEdge(String from, String to, double weight) {
}