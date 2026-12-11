package com.pfa.migration.metrics;

import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.jgrapht.alg.connectivity.KosarajuStrongConnectivityInspector;
import org.jgrapht.graph.DefaultDirectedGraph;
import org.jgrapht.graph.DefaultEdge;

/**
 * Graphe des clusters : une arête Ci -> Cj si au moins une arête CORE-CORE va de Ci vers Cj.
 * score = 1/3 x (1 - densité) + 2/3 x (1 - clusters en cycle / n), densité = liens / (n(n-1)).
 * Un cluster est « en cycle » si sa composante fortement connexe contient au moins 2 clusters.
 * N/A si n < 2. Un cluster sans lien reste compté dans n (et un avertissement le signale).
 */
public final class GroupDependencyMetric {

    private GroupDependencyMetric() {
    }

    public record ClusterLink(String from, String to, int edgeCount, double weight) {
    }

    public record Result(List<ClusterLink> links, int clusterCount, int possibleLinks, Double density,
                         int clustersInCycle, List<List<String>> cyclicGroups, Double value,
                         List<String> warnings) {
        public Result {
            links = List.copyOf(links);
            cyclicGroups = List.copyOf(cyclicGroups);
            warnings = List.copyOf(warnings);
        }
    }

    public static Result compute(CoreEdges core) {
        Partition p = core.partition();
        int n = p.clusterCount();

        Map<String, Map<String, double[]>> acc = new TreeMap<>();
        for (WeightedCoreEdge e : core.edges()) {
            String a = p.clusterOf(e.from());
            String b = p.clusterOf(e.to());
            if (a.equals(b)) {
                continue;
            }
            double[] cell = acc.computeIfAbsent(a, k -> new TreeMap<>()).computeIfAbsent(b, k -> new double[2]);
            cell[0] += 1;
            cell[1] += e.weight();
        }
        List<ClusterLink> links = new ArrayList<>();
        Set<String> linked = new HashSet<>();
        acc.forEach((from, row) -> row.forEach((to, cell) -> {
            links.add(new ClusterLink(from, to, (int) cell[0], cell[1]));
            linked.add(from);
            linked.add(to);
        }));

        List<String> warnings = new ArrayList<>();
        for (String c : p.clusterIds()) {
            if (!linked.contains(c)) {
                warnings.add("Cluster " + c + " sans lien entrant ni sortant : compté dans n, jamais en cycle");
            }
        }

        if (n < 2) {
            warnings.add("Moins de 2 clusters : dépendances entre groupes non applicables");
            return new Result(links, n, 0, null, 0, List.of(), null, warnings);
        }

        DefaultDirectedGraph<String, DefaultEdge> g = new DefaultDirectedGraph<>(DefaultEdge.class);
        p.clusterIds().forEach(g::addVertex);
        links.forEach(l -> g.addEdge(l.from(), l.to()));

        List<List<String>> cyclic = new KosarajuStrongConnectivityInspector<>(g)
                .stronglyConnectedSets().stream()
                .filter(s -> s.size() >= 2)
                .map(s -> s.stream().sorted().toList())
                .sorted(Comparator.comparing((List<String> l) -> l.get(0)))
                .toList();
        int inCycle = cyclic.stream().mapToInt(List::size).sum();

        int possible = n * (n - 1);
        double density = (double) links.size() / possible;
        double value = (1.0 / 3.0) * (1.0 - density) + (2.0 / 3.0) * (1.0 - (double) inCycle / n);
        return new Result(links, n, possible, density, inCycle, cyclic, value, warnings);
    }
}