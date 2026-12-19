package com.pfa.migration.metrics;

import java.util.List;
import java.util.Map;

/** Types de base de l'étape 5 (sous-étape 5.1). Les DTO de réponse complets viendront plus tard. */
public final class MetricsModels {

    private MetricsModels() {
    }

    /**
     * Compartiment d'une arête. L'ordre de déclaration EST l'ordre de priorité :
     * quand les deux extrémités ont des compartiments différents, le plus petit ordinal gagne.
     * CORE_CORE est en dernier : une arête n'y est rangée que si ses deux extrémités sont CLUSTER_CORE.
     */
    public enum Compartment {
        TRANSVERSAL, SHARED, SATELLITE, ORPHAN, ENTRY_POINT, CORE_CORE
    }

    /** Arête CORE-CORE, pondérée par EdgeWeightCalculator.weight(kinds) (jamais par GraphEdge.weight). */
    public record WeightedCoreEdge(String from, String to, double weight, Map<String, Integer> kinds) {
        public WeightedCoreEdge {
            kinds = kinds == null ? Map.of() : Map.copyOf(kinds);
        }
    }

    /** Arête du graphe d'origine, avec son compartiment et son poids pondéré. */
    public record ClassifiedEdge(String from, String to, double weight, Compartment compartment) {
    }

    public record CompartmentTotals(Compartment compartment, int edgeCount, double weight) {
    }

    /**
     * @param edges      toutes les arêtes du graphe, triées par (from, to)
     * @param totals     une ligne par compartiment (même à 0), dans l'ordre de priorité
     * @param totalEdges nombre total d'arêtes (= somme des edgeCount)
     * @param totalWeight poids pondéré total (= somme des weight)
     */
    public record CompartmentBreakdown(List<ClassifiedEdge> edges, List<CompartmentTotals> totals,
                                       int totalEdges, double totalWeight) {
        public CompartmentBreakdown {
            edges = List.copyOf(edges);
            totals = List.copyOf(totals);
        }

        public CompartmentTotals totalsOf(Compartment c) {
            return totals.stream().filter(t -> t.compartment() == c).findFirst()
                    .orElseThrow(() -> new IllegalStateException("Compartiment absent : " + c));
        }
    }
}
