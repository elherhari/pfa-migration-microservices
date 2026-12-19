package com.pfa.migration.metrics;

import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Cohésion d'un cluster = Wint / (Wint + Wext). Une arête traversante compte dans Wext des DEUX clusters.
 * Cohésion globale = moyenne simple des cohésions des clusters qui ont au moins un lien.
 */
public final class CohesionMetric {

    private CohesionMetric() {
    }

    public record ClusterCohesion(String clusterId, int classCount, double wInt, double wExt, Double cohesion) {
    }

    public record Result(List<ClusterCohesion> clusters, Double value, List<String> warnings) {
        public Result {
            clusters = List.copyOf(clusters);
            warnings = List.copyOf(warnings);
        }
    }

    public static Result compute(CoreEdges core) {
        Partition p = core.partition();
        Map<String, Double> wInt = new TreeMap<>();
        Map<String, Double> wExt = new TreeMap<>();
        for (String c : p.clusterIds()) {
            wInt.put(c, 0.0);
            wExt.put(c, 0.0);
        }
        for (WeightedCoreEdge e : core.edges()) {
            String a = p.clusterOf(e.from());
            String b = p.clusterOf(e.to());
            if (a.equals(b)) {
                wInt.merge(a, e.weight(), Double::sum);
            } else {
                wExt.merge(a, e.weight(), Double::sum);
                wExt.merge(b, e.weight(), Double::sum);
            }
        }

        List<ClusterCohesion> clusters = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        double sum = 0;
        int counted = 0;
        for (String c : p.clusterIds()) {
            double in = wInt.get(c);
            double out = wExt.get(c);
            Double cohesion = null;
            if (in + out > 0) {
                cohesion = in / (in + out);
                sum += cohesion;
                counted++;
            } else {
                warnings.add("Cluster " + c + " sans lien (ou à poids nul) : exclu de la moyenne de cohésion");
            }
            clusters.add(new ClusterCohesion(c, p.members(c).size(), in, out, cohesion));
        }
        Double value = counted == 0 ? null : sum / counted;
        if (value == null) {
            warnings.add("Aucun cluster n'a de lien : cohésion non applicable");
        }
        return new Result(clusters, value, warnings);
    }
}