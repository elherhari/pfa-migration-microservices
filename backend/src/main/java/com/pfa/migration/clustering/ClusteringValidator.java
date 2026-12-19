package com.pfa.migration.clustering;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.clustering.ClusteringModels.Category;
import com.pfa.migration.clustering.ClusteringModels.Cluster;
import com.pfa.migration.clustering.ClusteringModels.ClusterDependency;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringModels.Placement;
import com.pfa.migration.graph.GraphNode;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/** Contrôle final des invariants. Lève IllegalStateException au premier invariant violé. */
final class ClusteringValidator {

    private ClusteringValidator() {
    }

    static void validate(Map<String, GraphNode> nodes, RoleSplit roles, Set<String> adviceIds,
                         List<List<String>> cyclicCoreGroups, Map<String, String> forcedSatellites,
                         Set<String> orphanedSatellites, List<WeightedEdge> edges, ClusteringResult r) {
        // Les quatre rôles forment une partition des nœuds
        int roleTotal = roles.core().size() + roles.attachable().size()
                + roles.transversal().size() + roles.entryPoints().size();
        require(roleTotal == nodes.size(), "les rôles ne forment pas une partition des nœuds");

        // Chaque classe apparaît une seule fois
        Map<String, Placement> byId = new TreeMap<>();
        for (Placement p : r.placements()) {
            require(byId.put(p.id(), p) == null, "classe en double : " + p.id());
        }
        require(byId.keySet().equals(nodes.keySet()), "l'union des catégories diffère de l'ensemble des nœuds");
        require(r.nodeCount() == nodes.size(), "nodeCount incohérent");

        // Catégorie cohérente avec le rôle
        for (Placement p : r.placements()) {
            switch (p.category()) {
                case CLUSTER_CORE -> require(roles.core().contains(p.id()) && p.clusterId() != null,
                        "CLUSTER_CORE incohérent : " + p.id());
                case CLUSTER_SATELLITE -> require(roles.attachable().contains(p.id()) && p.clusterId() != null,
                        "CLUSTER_SATELLITE incohérent : " + p.id());
                case SHARED -> require(roles.attachable().contains(p.id()) && p.clusterId() == null
                        && p.sharedWith().size() >= 2, "SHARED incohérent : " + p.id());
                case ORPHAN -> require(roles.attachable().contains(p.id()) && p.clusterId() == null,
                        "ORPHAN incohérent : " + p.id());
                case TRANSVERSAL -> require(roles.transversal().contains(p.id()) && p.clusterId() == null,
                        "TRANSVERSAL incohérent : " + p.id());
                case ENTRY_POINT -> require(roles.entryPoints().contains(p.id()) && p.clusterId() == null,
                        "ENTRY_POINT incohérent : " + p.id());
            }
        }

        // Les listes des clusters correspondent aux placements
        Set<String> inClusters = new TreeSet<>();
        for (Cluster c : r.clusters()) {
            for (String id : c.coreClasses()) {
                require(byId.get(id).category() == Category.CLUSTER_CORE && c.id().equals(byId.get(id).clusterId()),
                        "cluster " + c.id() + " : classe CORE incohérente " + id);
                require(inClusters.add(id), "classe dans deux clusters : " + id);
            }
            for (String id : c.satellites()) {
                require(byId.get(id).category() == Category.CLUSTER_SATELLITE
                        && c.id().equals(byId.get(id).clusterId()), "cluster " + c.id() + " : satellite incohérent " + id);
                require(inClusters.add(id), "classe dans deux clusters : " + id);
            }
        }
        long withCluster = r.placements().stream().filter(p -> p.clusterId() != null).count();
        require(withCluster == inClusters.size(), "des classes ont un clusterId sans figurer dans un cluster");

        // Exceptions : les …Exception métier ne sont jamais transversales, les gestionnaires globaux le sont
        for (GraphNode n : nodes.values()) {
            if (n.type() != ClassType.EXCEPTION) {
                continue;
            }
            Category cat = byId.get(n.id()).category();
            if (adviceIds.contains(n.id())) {
                require(cat == Category.TRANSVERSAL, "gestionnaire global non transversal : " + n.id());
            } else if (n.label().endsWith("Exception")) {
                require(cat == Category.CLUSTER_SATELLITE || cat == Category.SHARED || cat == Category.ORPHAN,
                        "exception métier classée " + cat + " : " + n.id());
            }
        }

        // Cycles : membres CORE ensemble, satellites membres dans le même cluster
        for (List<String> group : cyclicCoreGroups) {
            String expected = byId.get(group.get(0)).clusterId();
            for (String id : group) {
                require(expected.equals(byId.get(id).clusterId()), "cycle scindé : " + group);
            }
        }
        for (Map.Entry<String, String> f : forcedSatellites.entrySet()) {
            Placement sat = byId.get(f.getKey());
            require(sat.category() == Category.CLUSTER_SATELLITE
                            && sat.clusterId().equals(byId.get(f.getValue()).clusterId()),
                    "satellite de cycle non rattaché : " + f.getKey());
        }

        // Satellites d'un cycle sans classe CORE : orphelins, jamais rattachés
        for (String id : orphanedSatellites) {
            require(byId.get(id).category() == Category.ORPHAN,
                    "satellite d'un cycle sans CORE non orphelin : " + id);
        }

        // Conservation des poids
        double total = edges.stream().mapToDouble(WeightedEdge::weight).sum();
        double tol = 1e-9 * Math.max(1.0, total);
        require(Math.abs(r.weights().total() - total) <= tol, "poids total incohérent");
        require(Math.abs(r.weights().intra() + r.weights().inter() + r.weights().outside() - total) <= tol,
                "intra + inter + hors clusters != total");
        double interSum = 0;
        for (ClusterDependency d : r.clusterDependencies()) {
            require(!d.from().equals(d.to()), "dépendance d'un cluster vers lui-même : " + d.from());
            interSum += d.weight();
        }
        require(Math.abs(interSum - r.weights().inter()) <= tol, "somme des dépendances inter-clusters incohérente");
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new IllegalStateException("Invariant de clustering violé : " + message);
        }
    }
}
