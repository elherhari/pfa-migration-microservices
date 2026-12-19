package com.pfa.migration.clustering;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Examine les petits clusters un par un. Un cluster n'est fusionné que s'il est peu cohésif
 * ET si un seul voisin concentre l'essentiel de ses liens externes. Sinon il est conservé,
 * avec la raison. Fusionner deux clusters ne sépare jamais un groupe cyclique.
 */
public final class ClusterRefiner {

    public static final int DEFAULT_MIN_SIZE = 3;
    public static final double DEFAULT_MAX_COHESION = 0.5;
    public static final double DEFAULT_MIN_DOMINANCE = 0.6;

    private ClusterRefiner() {
    }

    public enum Action { MERGED, KEPT }

    /**
     * @param cluster   premier membre (ordre alphabétique) du petit cluster examiné
     * @param target    premier membre du cluster absorbant (null si conservé)
     * @param cohesion  liens internes / (internes + externes)
     * @param dominance part du voisin principal dans les liens externes
     */
    public record Decision(String cluster, Action action, String target,
                           double cohesion, double dominance, String reason) {
    }

    public record Result(List<TreeSet<String>> clusters, List<Decision> decisions) {
    }

    public static Result refine(WeightedUndirectedGraph g, List<? extends Collection<String>> input,
                                int minSize, double maxCohesionToMerge, double minDominance) {
        List<TreeSet<String>> clusters = new ArrayList<>();
        for (Collection<String> c : input) {
            clusters.add(new TreeSet<>(c));
        }
        List<Decision> decisions = new ArrayList<>();
        Set<String> kept = new HashSet<>();

        while (true) {
            clusters.sort(Comparator.comparing(TreeSet::first));
            TreeSet<String> small = null;
            for (TreeSet<String> c : clusters) {
                if (c.size() < minSize && !kept.contains(c.first())
                        && (small == null || c.size() < small.size())) {
                    small = c;
                }
            }
            if (small == null) {
                break;
            }

            Map<String, Integer> of = new TreeMap<>();
            for (int i = 0; i < clusters.size(); i++) {
                for (String id : clusters.get(i)) {
                    of.put(id, i);
                }
            }
            int self = of.get(small.first());
            double internal = 0;
            Map<Integer, Double> toOther = new TreeMap<>();
            for (String u : small) {
                for (Map.Entry<String, Double> e : g.neighbors(u).entrySet()) {
                    Integer j = of.get(e.getKey());
                    if (j == null) {
                        continue;
                    }
                    if (j == self) {
                        if (u.compareTo(e.getKey()) < 0) {
                            internal += e.getValue();
                        }
                    } else {
                        toOther.merge(j, e.getValue(), Double::sum);
                    }
                }
                internal += g.loop(u);
            }
            double external = toOther.values().stream().mapToDouble(Double::doubleValue).sum();
            double cohesion = internal + external == 0 ? 0 : internal / (internal + external);

            int best = -1;
            double bestW = 0;
            for (Map.Entry<Integer, Double> e : toOther.entrySet()) {
                if (e.getValue() > bestW) { // égalité : on garde l'indice le plus petit
                    best = e.getKey();
                    bestW = e.getValue();
                }
            }
            double dominance = external == 0 ? 0 : bestW / external;
            String name = small.first();

            if (external == 0) {
                kept.add(name);
                decisions.add(new Decision(name, Action.KEPT, null, cohesion, 0,
                        "Aucun lien avec les autres clusters : conservé tel quel"));
            } else if (cohesion >= maxCohesionToMerge) {
                kept.add(name);
                decisions.add(new Decision(name, Action.KEPT, null, cohesion, dominance,
                        "Petit mais cohésif : conservé"));
            } else if (dominance < minDominance) {
                kept.add(name);
                decisions.add(new Decision(name, Action.KEPT, null, cohesion, dominance,
                        "Liens répartis entre plusieurs voisins : pas de fusion évidente"));
            } else {
                TreeSet<String> target = clusters.get(best);
                decisions.add(new Decision(name, Action.MERGED, target.first(), cohesion, dominance,
                        "Peu cohésif et lié surtout à un seul voisin : fusionné"));
                target.addAll(small);
                clusters.remove(small);
            }
        }
        clusters.sort(Comparator.comparing(TreeSet::first));
        return new Result(clusters, decisions);
    }
}