package com.pfa.migration.clustering;

import java.util.List;
import java.util.SortedMap;
import java.util.TreeMap;

/**
 * Graphe non orienté pondéré, avec boucles (poids interne d'un nœud contracté).
 * Toutes les structures sont triées : le parcours est donc toujours le même.
 */
public final class WeightedUndirectedGraph {

    private final TreeMap<String, Double> loops = new TreeMap<>();
    private final TreeMap<String, TreeMap<String, Double>> adjacency = new TreeMap<>();

    public void addNode(String id) {
        adjacency.computeIfAbsent(id, k -> new TreeMap<>());
        loops.putIfAbsent(id, 0.0);
    }

    /** Ajoute (cumule) un poids sur l'arête a-b ; si a = b, le poids va sur la boucle du nœud. */
    public void addEdge(String a, String b, double weight) {
        if (weight < 0) {
            throw new IllegalArgumentException("Poids négatif : " + weight);
        }
        addNode(a);
        addNode(b);
        if (a.equals(b)) {
            loops.merge(a, weight, Double::sum);
            return;
        }
        adjacency.get(a).merge(b, weight, Double::sum);
        adjacency.get(b).merge(a, weight, Double::sum);
    }

    public List<String> nodes() {
        return List.copyOf(adjacency.keySet());
    }

    public double loop(String id) {
        return loops.getOrDefault(id, 0.0);
    }

    public SortedMap<String, Double> neighbors(String id) {
        TreeMap<String, Double> n = adjacency.get(id);
        return n == null ? new TreeMap<>() : java.util.Collections.unmodifiableSortedMap(n);
    }

    /** Degré pondéré : somme des arêtes + 2 × boucle. */
    public double degree(String id) {
        double d = 2 * loop(id);
        for (double w : neighbors(id).values()) {
            d += w;
        }
        return d;
    }

    /** m = poids total des arêtes (chaque arête et chaque boucle comptée une fois). */
    public double totalWeight() {
        double s = 0;
        for (String id : adjacency.keySet()) {
            s += degree(id);
        }
        return s / 2.0;
    }
}