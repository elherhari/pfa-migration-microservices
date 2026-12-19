package com.pfa.migration.clustering;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Contracte chaque groupe cyclique en un seul nœud, puis construit le graphe non orienté pondéré
 * utilisé par Louvain. Comme les membres d'un cycle ne forment qu'un nœud, aucun algorithme
 * ne peut les séparer : l'invariant est garanti par construction.
 */
public final class CycleContractor {

    private CycleContractor() {
    }

    /**
     * @param representative classe -> représentant de son groupe (elle-même si hors cycle)
     * @param members        représentant -> classes qu'il regroupe (triées)
     * @param graph          graphe contracté, non orienté, pondéré
     */
    public record Contraction(Map<String, String> representative,
                              Map<String, List<String>> members,
                              WeightedUndirectedGraph graph) {

        /** Remplace chaque représentant par toutes les classes qu'il regroupe. */
        public List<Set<String>> expand(List<? extends Collection<String>> communities) {
            List<Set<String>> result = new ArrayList<>();
            for (Collection<String> community : communities) {
                Set<String> expanded = new TreeSet<>();
                for (String rep : community) {
                    expanded.addAll(members.get(rep));
                }
                result.add(expanded);
            }
            return result;
        }
    }

    /**
     * @param coreIds      classes qui participent au clustering (rôle CORE)
     * @param cyclicGroups groupes cycliques du graphe (composantes fortement connexes)
     * @param edges        dépendances orientées pondérées ; celles qui sortent de coreIds sont ignorées
     */
    public static Contraction contract(Collection<String> coreIds,
                                       List<List<String>> cyclicGroups,
                                       List<WeightedEdge> edges) {
        Set<String> core = new TreeSet<>(coreIds);
        Map<String, String> representative = new TreeMap<>();
        for (String id : core) {
            representative.put(id, id);
        }

        // Seuls les membres CORE d'un groupe sont contractés ; moins de 2 membres : rien à contracter.
        Set<String> alreadyGrouped = new HashSet<>();
        for (List<String> group : cyclicGroups) {
            List<String> coreMembers = group.stream().filter(core::contains).sorted().toList();
            if (coreMembers.size() < 2) {
                continue;
            }
            String rep = coreMembers.get(0);
            for (String m : coreMembers) {
                if (!alreadyGrouped.add(m)) {
                    throw new IllegalArgumentException("Groupes cycliques qui se chevauchent : " + m);
                }
                representative.put(m, rep);
            }
        }

        Map<String, List<String>> members = new TreeMap<>();
        for (Map.Entry<String, String> e : representative.entrySet()) {
            members.computeIfAbsent(e.getValue(), k -> new ArrayList<>()).add(e.getKey());
        }
        members.values().forEach(list -> list.sort(String::compareTo));

        WeightedUndirectedGraph graph = new WeightedUndirectedGraph();
        for (String rep : members.keySet()) {
            graph.addNode(rep);
        }
        for (WeightedEdge e : edges) {
            if (!core.contains(e.from()) || !core.contains(e.to())) {
                continue;
            }
            // a == b : poids interne au groupe, conservé en boucle pour que la modularité reste exacte
            graph.addEdge(representative.get(e.from()), representative.get(e.to()), e.weight());
        }
        return new Contraction(representative, members, graph);
    }
}