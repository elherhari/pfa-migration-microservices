package com.pfa.migration.clustering;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Algorithme de Louvain (Blondel et al., 2008) sur un graphe non orienté pondéré.
 * Déterministe : nœuds parcourus dans l'ordre alphabétique, communautés candidates testées
 * par identifiant croissant, déplacement uniquement si le gain est strictement positif.
 * Aucun tirage aléatoire : deux exécutions donnent exactement le même résultat.
 */
public final class LouvainClusterer {

    private static final double EPS = 1e-12;
    private static final int MAX_PASSES = 1000;

    private LouvainClusterer() {
    }

    /** @param communities communautés triées (chaque ensemble trié, liste triée par premier élément) */
    public record Result(List<TreeSet<String>> communities, double modularity) {
    }

    /**
     * @param resolution 1.0 = modularité standard ; plus grand = plus de petits groupes ;
     *                   plus petit = moins de groupes plus gros
     */
    public static Result cluster(WeightedUndirectedGraph g, double resolution) {
        if (resolution <= 0) {
            throw new IllegalArgumentException("La résolution doit être > 0");
        }
        List<String> ids = g.nodes();
        int n = ids.size();
        if (n == 0) {
            return new Result(List.of(), 0.0);
        }
        double m = g.totalWeight();
        if (m <= 0) {
            List<TreeSet<String>> singletons = new ArrayList<>();
            for (String id : ids) {
                singletons.add(new TreeSet<>(List.of(id)));
            }
            return new Result(singletons, 0.0);
        }

        Map<String, Integer> index = new TreeMap<>();
        for (int i = 0; i < n; i++) {
            index.put(ids.get(i), i);
        }
        double[] loop = new double[n];
        List<TreeMap<Integer, Double>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            String id = ids.get(i);
            loop[i] = g.loop(id);
            TreeMap<Integer, Double> row = new TreeMap<>();
            for (Map.Entry<String, Double> e : g.neighbors(id).entrySet()) {
                row.put(index.get(e.getKey()), e.getValue());
            }
            adj.add(row);
        }

        int[] originalToLevel = new int[n];
        for (int i = 0; i < n; i++) {
            originalToLevel[i] = i;
        }

        while (true) {
            int levelSize = loop.length;
            int[] comm = renumber(localMoving(loop, adj, m, resolution));
            int k = Arrays.stream(comm).max().orElse(-1) + 1;
            for (int i = 0; i < n; i++) {
                originalToLevel[i] = comm[originalToLevel[i]];
            }
            if (k == levelSize) {
                break; // plus aucune fusion possible
            }
            double[] newLoop = new double[k];
            List<TreeMap<Integer, Double>> newAdj = new ArrayList<>();
            for (int c = 0; c < k; c++) {
                newAdj.add(new TreeMap<>());
            }
            for (int i = 0; i < levelSize; i++) {
                newLoop[comm[i]] += loop[i];
                for (Map.Entry<Integer, Double> e : adj.get(i).entrySet()) {
                    int j = e.getKey();
                    if (j <= i) {
                        continue; // chaque arête une seule fois
                    }
                    double w = e.getValue();
                    if (comm[i] == comm[j]) {
                        newLoop[comm[i]] += w;
                    } else {
                        newAdj.get(comm[i]).merge(comm[j], w, Double::sum);
                        newAdj.get(comm[j]).merge(comm[i], w, Double::sum);
                    }
                }
            }
            loop = newLoop;
            adj = newAdj;
        }

        int k = Arrays.stream(originalToLevel).max().orElse(-1) + 1;
        List<TreeSet<String>> communities = new ArrayList<>();
        for (int c = 0; c < k; c++) {
            communities.add(new TreeSet<>());
        }
        for (int i = 0; i < n; i++) {
            communities.get(originalToLevel[i]).add(ids.get(i));
        }
        communities.sort(Comparator.comparing(TreeSet::first));
        return new Result(communities, modularity(g, communities, 1.0));
    }

    /** Phase 1 : déplace chaque nœud vers la communauté voisine qui augmente le plus la modularité. */
    private static int[] localMoving(double[] loop, List<TreeMap<Integer, Double>> adj,
                                     double m, double gamma) {
        int n = loop.length;
        int[] comm = new int[n];
        double[] k = new double[n];
        double[] tot = new double[n];
        for (int i = 0; i < n; i++) {
            comm[i] = i;
            double d = 2 * loop[i];
            for (double w : adj.get(i).values()) {
                d += w;
            }
            k[i] = d;
            tot[i] = d;
        }
        boolean moved = true;
        int passes = 0;
        while (moved && passes++ < MAX_PASSES) {
            moved = false;
            for (int i = 0; i < n; i++) {
                int old = comm[i];
                TreeMap<Integer, Double> toComm = new TreeMap<>();
                for (Map.Entry<Integer, Double> e : adj.get(i).entrySet()) {
                    toComm.merge(comm[e.getKey()], e.getValue(), Double::sum);
                }
                tot[old] -= k[i];
                int best = old;
                double bestGain = toComm.getOrDefault(old, 0.0) - gamma * tot[old] * k[i] / (2 * m);
                for (Map.Entry<Integer, Double> e : toComm.entrySet()) {
                    int c = e.getKey();
                    if (c == old) {
                        continue;
                    }
                    double gain = e.getValue() - gamma * tot[c] * k[i] / (2 * m);
                    if (gain > bestGain + EPS) {
                        best = c;
                        bestGain = gain;
                    }
                }
                tot[best] += k[i];
                comm[i] = best;
                if (best != old) {
                    moved = true;
                }
            }
        }
        return comm;
    }

    /** Renumérote les communautés 0..k-1 dans l'ordre de leur premier membre. */
    private static int[] renumber(int[] comm) {
        int[] remap = new int[comm.length];
        Arrays.fill(remap, -1);
        int next = 0;
        int[] result = new int[comm.length];
        for (int i = 0; i < comm.length; i++) {
            if (remap[comm[i]] < 0) {
                remap[comm[i]] = next++;
            }
            result[i] = remap[comm[i]];
        }
        return result;
    }

    /** Q = somme sur les communautés de [ poids interne / m - gamma * (degré total / 2m)^2 ]. */
    public static double modularity(WeightedUndirectedGraph g,
                                    List<? extends Collection<String>> communities, double gamma) {
        double m = g.totalWeight();
        if (m <= 0) {
            return 0.0;
        }
        Map<String, Integer> of = new TreeMap<>();
        for (int c = 0; c < communities.size(); c++) {
            for (String id : communities.get(c)) {
                of.put(id, c);
            }
        }
        double[] internal = new double[communities.size()];
        double[] total = new double[communities.size()];
        for (String id : g.nodes()) {
            Integer c = of.get(id);
            if (c == null) {
                throw new IllegalArgumentException("Nœud absent de la partition : " + id);
            }
            total[c] += g.degree(id);
            internal[c] += g.loop(id);
            for (Map.Entry<String, Double> e : g.neighbors(id).entrySet()) {
                if (id.compareTo(e.getKey()) < 0 && c.equals(of.get(e.getKey()))) {
                    internal[c] += e.getValue();
                }
            }
        }
        double q = 0;
        for (int c = 0; c < communities.size(); c++) {
            q += internal[c] / m - gamma * Math.pow(total[c] / (2 * m), 2);
        }
        return q;
    }
}