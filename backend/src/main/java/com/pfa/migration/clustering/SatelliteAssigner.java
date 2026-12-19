package com.pfa.migration.clustering;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Rattache les classes « satellites » (DTO, exceptions) au cluster qui les utilise le plus.
 * Si au moins deux clusters en ont un usage significatif, la classe est marquée « partagée ».
 * Les classes techniques (sécurité, configuration, point d'entrée) restent transversales.
 */
public final class SatelliteAssigner {

    public static final double DEFAULT_SIGNIFICANCE = 0.25;

    private SatelliteAssigner() {
    }

    public enum Kind { ATTACHED, SHARED, TRANSVERSAL, ORPHAN }

    /**
     * @param clusterIndex indice du cluster de rattachement (ATTACHED seulement, sinon null)
     * @param sharedWith   indices des clusters qui l'utilisent de façon significative (SHARED)
     * @param usage        indice de cluster -> poids des liens entre la classe et ce cluster
     */
    public record Assignment(String id, Kind kind, Integer clusterIndex, List<Integer> sharedWith,
                             Map<Integer, Double> usage, String reason) {
    }

    public static List<Assignment> assign(List<? extends Collection<String>> clusters,
                                          Collection<String> attachable,
                                          Collection<String> transversal,
                                          List<WeightedEdge> edges,
                                          double significance) {
        Map<String, Integer> clusterOf = new TreeMap<>();
        for (int i = 0; i < clusters.size(); i++) {
            for (String id : clusters.get(i)) {
                clusterOf.put(id, i);
            }
        }
        List<Assignment> result = new ArrayList<>();
        for (String id : new TreeSet<>(attachable)) {
            result.add(assignOne(id, usageOf(id, clusterOf, edges), significance, true));
        }
        for (String id : new TreeSet<>(transversal)) {
            Map<Integer, Double> usage = usageOf(id, clusterOf, edges);
            result.add(new Assignment(id, Kind.TRANSVERSAL, null, List.of(), usage,
                    "Classe technique : exclue des clusters métier"));
        }
        return result;
    }

    private static Assignment assignOne(String id, Map<Integer, Double> usage,
                                        double significance, boolean attachable) {
        double total = usage.values().stream().mapToDouble(Double::doubleValue).sum();
        if (total <= 0) {
            return new Assignment(id, Kind.ORPHAN, null, List.of(), usage,
                    "Aucun lien avec une classe métier : à examiner");
        }
        List<Integer> significant = new ArrayList<>();
        int top = -1;
        double topW = 0;
        for (Map.Entry<Integer, Double> e : usage.entrySet()) {
            if (e.getValue() / total >= significance) {
                significant.add(e.getKey());
            }
            if (e.getValue() > topW) { // égalité : indice le plus petit
                top = e.getKey();
                topW = e.getValue();
            }
        }
        if (significant.size() >= 2) {
            return new Assignment(id, Kind.SHARED, null, significant, usage,
                    "Utilisée de façon significative par plusieurs clusters : partagée");
        }
        return new Assignment(id, Kind.ATTACHED, top, List.of(), usage,
                "Rattachée au cluster qui l'utilise le plus");
    }

    /** Poids des liens (dans les deux sens) entre la classe et chaque cluster métier. */
    private static Map<Integer, Double> usageOf(String id, Map<String, Integer> clusterOf,
                                                List<WeightedEdge> edges) {
        Map<Integer, Double> usage = new TreeMap<>();
        for (WeightedEdge e : edges) {
            String other = null;
            if (e.from().equals(id)) {
                other = e.to();
            } else if (e.to().equals(id)) {
                other = e.from();
            }
            Integer c = other == null ? null : clusterOf.get(other);
            if (c != null) {
                usage.merge(c, e.weight(), Double::sum);
            }
        }
        return usage;
    }
}