package com.pfa.migration.clustering;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusterDependency;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.clustering.ClusteringModels.RefinementDecision;
import com.pfa.migration.clustering.ClusteringModels.WeightTotals;
import com.pfa.migration.graph.GraphEdge;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Pipeline pur (sans disque ni Spring) : graphe de dépendances -> clusters.
 * Les étapes 4.1 à 4.3 sont réutilisées telles quelles.
 */
public final class ClusteringPipeline {

    private static final int MAX_EXAMPLES = 3;

    private ClusteringPipeline() {
    }

    /** Plan de traitement des groupes cycliques. */
    private record CyclePlan(List<List<String>> contractible, List<List<String>> coreGroups,
                             Map<String, String> forcedSatellites,
                             Map<String, List<String>> orphanedSatellites) {
    }

    private static final class Agg {
        double weight;
        int count;
        final TreeSet<String> examples = new TreeSet<>();
    }

    /** Seul point d'accès aux coefficients : toujours weight(kinds), jamais GraphEdge.weight(). */
    private static double weightOf(Map<String, Integer> kinds) {
        return EdgeWeightCalculator.weight(kinds == null ? Map.of() : kinds);
    }

    public static ClusteringResult run(GraphResult graph, Set<String> adviceIds, ClusteringParameters params) {
        List<String> warnings = new ArrayList<>();

        // 1. Rôles
        Map<String, GraphNode> nodes = new TreeMap<>();
        for (GraphNode n : graph.nodes()) {
            if (nodes.put(n.id(), n) != null) {
                throw new IllegalStateException("Identifiant de nœud en double : " + n.id());
            }
        }
        RoleSplit roles = RoleSplit.of(nodes.values(), adviceIds);

        // 2. Poids pondérés (graphe orienté d'origine)
        List<WeightedEdge> edges = weightedEdges(graph, nodes);

        // 3. Cycles : contraction / rattachement forcé / avertissement
        CyclePlan cycles = planCycles(graph.cyclicGroups(), nodes, roles, warnings);

        // 4. Contraction + Louvain + dépliage
        CycleContractor.Contraction contraction =
                CycleContractor.contract(roles.core(), cycles.contractible(), edges);
        LouvainClusterer.Result louvain = LouvainClusterer.cluster(contraction.graph(), params.resolution());
        List<Set<String>> expanded = contraction.expand(louvain.communities());

        // 5. Raffinement sur le graphe non orienté d'origine (tailles en classes)
        WeightedUndirectedGraph undirected = new WeightedUndirectedGraph();
        roles.core().forEach(undirected::addNode);
        for (WeightedEdge e : edges) {
            if (roles.core().contains(e.from()) && roles.core().contains(e.to())) {
                undirected.addEdge(e.from(), e.to(), e.weight());
            }
        }
        ClusterRefiner.Result refined = ClusterRefiner.refine(undirected, expanded,
                params.minClusterSize(), params.maxCohesionToMerge(), params.minDominance());
        List<TreeSet<String>> clusters = refined.clusters();

        Map<String, Integer> clusterOfCore = new TreeMap<>();
        for (int i = 0; i < clusters.size(); i++) {
            for (String id : clusters.get(i)) {
                clusterOfCore.put(id, i);
            }
        }

        // 6. Satellites
        Set<String> attachable = new TreeSet<>(roles.attachable());
        attachable.removeAll(cycles.forcedSatellites().keySet());
        attachable.removeAll(cycles.orphanedSatellites().keySet());
        List<SatelliteAssigner.Assignment> assignments = SatelliteAssigner.assign(
                clusters, attachable, roles.transversal(), edges, params.significance());

        // 7. Catégorie unique par classe
        List<Placement> placements = new ArrayList<>();
        for (int i = 0; i < clusters.size(); i++) {
            for (String id : clusters.get(i)) {
                placements.add(placement(nodes.get(id), Category.CLUSTER_CORE, clusterId(i), List.of(),
                        "Classe métier du cluster"));
            }
        }
        for (Map.Entry<String, String> f : cycles.forcedSatellites().entrySet()) {
            Integer idx = clusterOfCore.get(f.getValue());
            if (idx == null) {
                throw new IllegalStateException("Ancre de cycle sans cluster : " + f.getValue());
            }
            placements.add(placement(nodes.get(f.getKey()), Category.CLUSTER_SATELLITE, clusterId(idx), List.of(),
                    "Membre d'un cycle avec " + nodes.get(f.getValue()).label()
                            + " : rattaché de force à son cluster"));
        }
        for (Map.Entry<String, List<String>> o : cycles.orphanedSatellites().entrySet()) {
            placements.add(placement(nodes.get(o.getKey()), Category.ORPHAN, null, List.of(),
                    "Membre d'un cycle sans classe CORE " + o.getValue() + " : non rattaché à un cluster"));
        }
        for (SatelliteAssigner.Assignment a : assignments) {
            GraphNode node = nodes.get(a.id());
            switch (a.kind()) {
                case ATTACHED -> placements.add(placement(node, Category.CLUSTER_SATELLITE,
                        clusterId(a.clusterIndex()), List.of(), a.reason()));
                case SHARED -> placements.add(placement(node, Category.SHARED, null,
                        a.sharedWith().stream().map(ClusteringPipeline::clusterId).toList(), a.reason()));
                case ORPHAN -> placements.add(placement(node, Category.ORPHAN, null, List.of(), a.reason()));
                case TRANSVERSAL -> placements.add(placement(node, Category.TRANSVERSAL, null, List.of(),
                        a.reason()));
            }
        }
        for (String id : roles.entryPoints()) {
            placements.add(placement(nodes.get(id), Category.ENTRY_POINT, null, List.of(),
                    "Point d'entrée de l'application : ignoré"));
        }
        placements.sort(Comparator.comparing(Placement::id));

        // 8. Clusters nommés
        List<Cluster> clusterList = buildClusters(clusters.size(), placements, nodes, edges, cycles);

        // 9. Dépendances inter-clusters (graphe orienté d'origine, poids pondérés)
        Map<String, String> clusterIdOf = new TreeMap<>();
        for (Placement p : placements) {
            if (p.clusterId() != null) {
                clusterIdOf.put(p.id(), p.clusterId());
            }
        }
        double intra = 0;
        double inter = 0;
        double outside = 0;
        double total = 0;
        Map<String, Agg> deps = new TreeMap<>(Comparator.comparingInt((String k) -> indexOf(k.split(">")[0]))
                .thenComparingInt(k -> indexOf(k.split(">")[1])));
        for (WeightedEdge e : edges) {
            total += e.weight();
            String from = clusterIdOf.get(e.from());
            String to = clusterIdOf.get(e.to());
            if (from == null || to == null) {
                outside += e.weight();
            } else if (from.equals(to)) {
                intra += e.weight();
            } else {
                inter += e.weight();
                Agg agg = deps.computeIfAbsent(from + ">" + to, k -> new Agg());
                agg.weight += e.weight();
                agg.count++;
                agg.examples.add(nodes.get(e.from()).label() + " -> " + nodes.get(e.to()).label());
            }
        }
        List<ClusterDependency> clusterDependencies = new ArrayList<>();
        for (Map.Entry<String, Agg> d : deps.entrySet()) {
            String[] ft = d.getKey().split(">");
            clusterDependencies.add(new ClusterDependency(ft[0], ft[1], d.getValue().weight, d.getValue().count,
                    d.getValue().examples.stream().limit(MAX_EXAMPLES).toList()));
        }
        WeightTotals totals = new WeightTotals(intra, inter, outside, total);

        List<RefinementDecision> decisions = refined.decisions().stream()
                .map(d -> new RefinementDecision(d.cluster(), d.action().name(), d.target(),
                        d.cohesion(), d.dominance(), d.reason()))
                .toList();

        double modularityFinal = LouvainClusterer.modularity(undirected, clusters, 1.0);

        ClusteringResult result = new ClusteringResult(graph.projectId(), params.resolution(), nodes.size(),
                clusterList, List.copyOf(placements),
                byCategory(placements, Category.SHARED), byCategory(placements, Category.ORPHAN),
                byCategory(placements, Category.TRANSVERSAL), byCategory(placements, Category.ENTRY_POINT),
                List.copyOf(clusterDependencies), totals, decisions,
                louvain.modularity(), modularityFinal, List.copyOf(warnings));

        // 10. Validation finale : on échoue bruyamment plutôt que de renvoyer un résultat faux
        ClusteringValidator.validate(nodes, roles, adviceIds, cycles.coreGroups(),
                cycles.forcedSatellites(), cycles.orphanedSatellites().keySet(), edges, result);
        return result;
    }

    // ---------------------------------------------------------------- étapes

    private static List<WeightedEdge> weightedEdges(GraphResult graph, Map<String, GraphNode> nodes) {
        List<WeightedEdge> result = new ArrayList<>();
        for (GraphEdge e : graph.edges()) {
            if (!nodes.containsKey(e.source()) || !nodes.containsKey(e.target())) {
                throw new IllegalStateException("Arête vers un nœud inconnu : " + e.source() + " -> " + e.target());
            }
            result.add(new WeightedEdge(e.source(), e.target(), weightOf(e.kinds())));
        }
        result.sort(Comparator.comparing(WeightedEdge::from).thenComparing(WeightedEdge::to)
                .thenComparingDouble(WeightedEdge::weight));
        return List.copyOf(result);
    }

    private static CyclePlan planCycles(List<List<String>> cyclicGroups, Map<String, GraphNode> nodes,
                                        RoleSplit roles, List<String> warnings) {
        List<List<String>> sortedGroups = new ArrayList<>();
        for (List<String> group : cyclicGroups) {
            sortedGroups.add(group.stream().sorted().toList());
        }
        sortedGroups.sort(Comparator.comparing((List<String> g) -> g.get(0)));

        List<List<String>> contractible = new ArrayList<>();
        List<List<String>> coreGroups = new ArrayList<>();
        Map<String, String> forced = new TreeMap<>();
        Map<String, List<String>> orphaned = new TreeMap<>();
        for (List<String> group : sortedGroups) {
            List<String> core = new ArrayList<>();
            List<String> satellites = new ArrayList<>();
            List<String> technical = new ArrayList<>();
            for (String id : group) {
                if (!nodes.containsKey(id)) {
                    throw new IllegalStateException("Groupe cyclique avec un nœud inconnu : " + id);
                }
                if (roles.core().contains(id)) {
                    core.add(id);
                } else if (roles.attachable().contains(id)) {
                    satellites.add(id);
                } else {
                    technical.add(id);
                }
            }
            if (!technical.isEmpty()) {
                warnings.add("Cycle " + group + " contenant une classe transversale " + technical
                        + " : aucune contraction ni rattachement forcé ; les classes CORE sont"
                        + " traitées individuellement par Louvain");
                continue;
            }
            if (core.isEmpty()) {
                warnings.add("Cycle " + group + " sans classe CORE : aucun rattachement forcé,"
                        + " ses satellites restent orphelins");
                // Exclus de l'affectation normale : une dépendance vers une classe CORE ne doit pas les rattacher.
                for (String s : satellites) {
                    orphaned.put(s, group);
                }
                continue;
            }
            if (core.size() >= 2) {
                contractible.add(group);
                coreGroups.add(core);
            }
            for (String s : satellites) {
                forced.put(s, core.get(0));
            }
        }
        return new CyclePlan(contractible, coreGroups, forced, orphaned);
    }

    private static List<Cluster> buildClusters(int count, List<Placement> placements,
                                               Map<String, GraphNode> nodes, List<WeightedEdge> edges,
                                               CyclePlan cycles) {
        Map<String, TreeSet<String>> core = new TreeMap<>();
        Map<String, TreeSet<String>> satellites = new TreeMap<>();
        for (Placement p : placements) {
            if (p.category() == Category.CLUSTER_CORE) {
                core.computeIfAbsent(p.clusterId(), k -> new TreeSet<>()).add(p.id());
            } else if (p.category() == Category.CLUSTER_SATELLITE) {
                satellites.computeIfAbsent(p.clusterId(), k -> new TreeSet<>()).add(p.id());
            }
        }
        List<Cluster> result = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            String cid = clusterId(i);
            TreeSet<String> coreIds = core.getOrDefault(cid, new TreeSet<>());
            TreeSet<String> satIds = satellites.getOrDefault(cid, new TreeSet<>());
            Set<String> members = new TreeSet<>(coreIds);
            members.addAll(satIds);

            String name = null;
            double best = -1;
            for (String id : coreIds) {
                if (nodes.get(id).type() != ClassType.ENTITY) {
                    continue;
                }
                double incoming = 0;
                for (WeightedEdge e : edges) {
                    if (e.to().equals(id) && members.contains(e.from())) {
                        incoming += e.weight();
                    }
                }
                if (incoming > best) { // égalité : ordre alphabétique (on garde le premier)
                    best = incoming;
                    name = nodes.get(id).label();
                }
            }
            if (name == null) {
                name = nodes.get(coreIds.first()).label();
            }
            List<List<String>> groups = cycles.coreGroups().stream()
                    .filter(g -> coreIds.contains(g.get(0))).toList();
            result.add(new Cluster(cid, name, List.copyOf(coreIds), List.copyOf(satIds), groups));
        }
        return result;
    }

    private static Placement placement(GraphNode n, Category category, String clusterId,
                                       List<String> sharedWith, String reason) {
        return new Placement(n.id(), n.label(), n.type(), category, clusterId, sharedWith, reason);
    }

    private static List<Placement> byCategory(List<Placement> placements, Category category) {
        return placements.stream().filter(p -> p.category() == category).toList();
    }

    static String clusterId(int index) {
        return "C" + (index + 1);
    }

    private static int indexOf(String clusterId) {
        return Integer.parseInt(clusterId.substring(1));
    }
}
