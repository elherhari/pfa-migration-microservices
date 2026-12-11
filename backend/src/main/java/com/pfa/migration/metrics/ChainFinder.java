package com.pfa.migration.metrics;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Chaînes complètes Controller -> Service -> Repository -> Entity, lues dans les arêtes CORE-CORE :
 *  - Controller -> Service    : nature FIELD ou PARAMETER
 *  - Service -> Repository    : nature FIELD ou PARAMETER
 *  - Repository -> Entity     : nature EXTENDS (présence de la nature, quel que soit le poids)
 * Seules les chaînes complètes sont énumérées : une chaîne incomplète n'est jamais pénalisée.
 */
public final class ChainFinder {

    private static final Set<String> INJECTION = Set.of("FIELD", "PARAMETER");
    private static final Set<String> REPOSITORY_ENTITY = Set.of("EXTENDS");

    private ChainFinder() {
    }

    public record Chain(String controller, String service, String repository, String entity,
                        boolean sameCluster) {
    }

    /** @param types type de chaque classe (issu de GraphResult.nodes()) ; une classe sans type ne forme pas de chaîne */
    public static List<Chain> find(CoreEdges core, Map<String, ClassType> types) {
        Map<String, TreeSet<String>> controllerToService = new TreeMap<>();
        Map<String, TreeSet<String>> serviceToRepository = new TreeMap<>();
        Map<String, TreeSet<String>> repositoryToEntity = new TreeMap<>();

        for (WeightedCoreEdge e : core.edges()) {
            ClassType from = types.get(e.from());
            ClassType to = types.get(e.to());
            if (from == ClassType.CONTROLLER && to == ClassType.SERVICE && hasAny(e, INJECTION)) {
                controllerToService.computeIfAbsent(e.from(), k -> new TreeSet<>()).add(e.to());
            } else if (from == ClassType.SERVICE && to == ClassType.REPOSITORY && hasAny(e, INJECTION)) {
                serviceToRepository.computeIfAbsent(e.from(), k -> new TreeSet<>()).add(e.to());
            } else if (from == ClassType.REPOSITORY && to == ClassType.ENTITY && hasAny(e, REPOSITORY_ENTITY)) {
                repositoryToEntity.computeIfAbsent(e.from(), k -> new TreeSet<>()).add(e.to());
            }
        }

        Partition p = core.partition();
        List<Chain> chains = new ArrayList<>();
        controllerToService.forEach((c, services) -> {
            for (String s : services) {
                for (String r : serviceToRepository.getOrDefault(s, new TreeSet<>())) {
                    for (String en : repositoryToEntity.getOrDefault(r, new TreeSet<>())) {
                        String cluster = p.clusterOf(c);
                        boolean same = cluster.equals(p.clusterOf(s)) && cluster.equals(p.clusterOf(r))
                                && cluster.equals(p.clusterOf(en));
                        chains.add(new Chain(c, s, r, en, same));
                    }
                }
            }
        });
        return chains;
    }

    private static boolean hasAny(WeightedCoreEdge e, Set<String> natures) {
        for (String n : natures) {
            Integer count = e.kinds().get(n);
            if (count != null && count > 0) {
                return true;
            }
        }
        return false;
    }
}