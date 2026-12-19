package com.pfa.migration.metrics;

import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.clustering.EdgeWeightCalculator;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphResult;
import com.pfa.migration.metrics.MetricsModels.ClassifiedEdge;
import com.pfa.migration.metrics.MetricsModels.Compartment;
import com.pfa.migration.metrics.MetricsModels.CompartmentBreakdown;
import com.pfa.migration.metrics.MetricsModels.CompartmentTotals;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Range chaque arête du graphe d'origine dans UN seul compartiment, selon la priorité
 * TRANSVERSAL > SHARED > SATELLITE > ORPHAN > ENTRY_POINT > CORE_CORE
 * (le compartiment le plus prioritaire parmi les deux extrémités l'emporte).
 * Le nombre d'arêtes et le poids total sont conservés.
 */
public final class EdgeCompartments {

    private EdgeCompartments() {
    }

    public static CompartmentBreakdown classify(GraphResult graph, ClusteringResult clustering) {
        Map<String, Category> categoryOf = new HashMap<>();
        for (Placement p : clustering.placements()) {
            if (categoryOf.put(p.id(), p.category()) != null) {
                throw new IllegalArgumentException("Classe présente deux fois : " + p.id());
            }
        }

        Set<String> seen = new HashSet<>();
        List<ClassifiedEdge> edges = new ArrayList<>();
        for (GraphEdge e : graph.edges()) {
            if (!seen.add(e.source() + "->" + e.target())) {
                throw new IllegalArgumentException("Arête dupliquée : " + e.source() + " -> " + e.target());
            }
            Compartment a = compartmentOf(categoryOf, e.source());
            Compartment b = compartmentOf(categoryOf, e.target());
            Compartment chosen = a.ordinal() <= b.ordinal() ? a : b;
            edges.add(new ClassifiedEdge(e.source(), e.target(),
                    EdgeWeightCalculator.weight(e.kinds()), chosen));
        }
        edges.sort(Comparator.comparing(ClassifiedEdge::from).thenComparing(ClassifiedEdge::to));

        Map<Compartment, Integer> counts = new EnumMap<>(Compartment.class);
        Map<Compartment, Double> weights = new EnumMap<>(Compartment.class);
        double totalWeight = 0;
        for (ClassifiedEdge ce : edges) {
            counts.merge(ce.compartment(), 1, Integer::sum);
            weights.merge(ce.compartment(), ce.weight(), Double::sum);
            totalWeight += ce.weight();
        }
        List<CompartmentTotals> totals = new ArrayList<>();
        for (Compartment c : Compartment.values()) {
            totals.add(new CompartmentTotals(c, counts.getOrDefault(c, 0), weights.getOrDefault(c, 0.0)));
        }

        int sumCount = totals.stream().mapToInt(CompartmentTotals::edgeCount).sum();
        if (sumCount != edges.size()) {
            throw new IllegalStateException("Conservation des arêtes violée : " + sumCount + " != " + edges.size());
        }
        return new CompartmentBreakdown(edges, totals, edges.size(), totalWeight);
    }

    private static Compartment compartmentOf(Map<String, Category> categoryOf, String classId) {
        Category c = categoryOf.get(classId);
        if (c == null) {
            throw new IllegalArgumentException("Classe inconnue du clustering : " + classId);
        }
        return switch (c) {
            case TRANSVERSAL -> Compartment.TRANSVERSAL;
            case SHARED -> Compartment.SHARED;
            case CLUSTER_SATELLITE -> Compartment.SATELLITE;
            case ORPHAN -> Compartment.ORPHAN;
            case ENTRY_POINT -> Compartment.ENTRY_POINT;
            case CLUSTER_CORE -> Compartment.CORE_CORE;
        };
    }
}
