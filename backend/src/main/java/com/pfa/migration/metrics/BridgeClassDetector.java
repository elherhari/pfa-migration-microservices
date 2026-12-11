package com.pfa.migration.metrics;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.metrics.MetricsModels.WeightedCoreEdge;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;

/**
 * Classes « pont » : classes CORE impliquées dans plusieurs arêtes qui traversent deux clusters.
 *
 * <pre>
 *   externalEdgeCount = nombre d'arêtes CORE-CORE traversantes qui partent de la classe ou y arrivent
 *   externalWeight    = somme de leurs poids EdgeWeightCalculator.weight(kinds)
 *   touchedClusters   = nombre de clusters DIFFÉRENTS du sien avec lesquels elle est liée
 *   crossEdgeShare    = externalEdgeCount / nombre total d'arêtes traversantes
 *                       (chaque arête traversante touche deux classes : les parts somment à 2, pas à 1)
 *   pont              = externalEdgeCount >= MIN_EXTERNAL_EDGES (2 : un lien isolé n'est pas un pont)
 *   classement        = externalEdgeCount desc, puis externalWeight desc, puis identifiant asc
 * </pre>
 *
 * Aucune règle sur les noms ou les types : le type est seulement reporté dans le résultat, pour ne pas
 * confondre un contrôleur d'orchestration avec une entité liée par une relation JPA.
 * MIN_EXTERNAL_EDGES et la limite par défaut sont des choix de présentation, pas des vérités.
 */
public final class BridgeClassDetector {

    public static final int MIN_EXTERNAL_EDGES = 2;
    public static final int DEFAULT_LIMIT = 5;

    private BridgeClassDetector() {
    }

    public record BridgeClass(String id, String label, ClassType type, String clusterId, int externalEdgeCount,
                              double externalWeight, int touchedClusters, double crossEdgeShare) {
    }

    /**
     * @param bridges         ponts retenus, après application de la limite
     * @param totalCrossEdges nombre d'arêtes CORE-CORE traversantes
     * @param candidateCount  nombre de ponts avant la limite (pour voir si la liste a été tronquée)
     */
    public record Result(List<BridgeClass> bridges, int totalCrossEdges, int candidateCount) {
        public Result {
            bridges = List.copyOf(bridges);
        }
    }

    private static final class Acc {
        int count;
        double weight;
        final TreeSet<String> otherClusters = new TreeSet<>();
    }

    /** @param nodes tous les nœuds du graphe : une classe de la partition sans nœud est une erreur (pas ignorée) */
    public static Result detect(CoreEdges core, List<GraphNode> nodes, int limit) {
        if (limit < 1) {
            throw new IllegalArgumentException("limit doit être >= 1 (reçu : " + limit + ")");
        }
        Partition p = core.partition();
        Map<String, GraphNode> byId = new HashMap<>();
        for (GraphNode n : nodes) {
            byId.put(n.id(), n);
        }
        for (String cls : p.classes()) {
            if (!byId.containsKey(cls)) {
                throw new IllegalArgumentException("Classe de la partition absente des nœuds du graphe : " + cls);
            }
        }

        Map<String, Acc> acc = new TreeMap<>();
        int totalCross = 0;
        for (WeightedCoreEdge e : core.crossEdges()) {
            totalCross++;
            String from = p.clusterOf(e.from());
            String to = p.clusterOf(e.to());
            Acc a = acc.computeIfAbsent(e.from(), k -> new Acc());
            a.count++;
            a.weight += e.weight();
            a.otherClusters.add(to);
            Acc b = acc.computeIfAbsent(e.to(), k -> new Acc());
            b.count++;
            b.weight += e.weight();
            b.otherClusters.add(from);
        }

        List<BridgeClass> candidates = new ArrayList<>();
        for (Map.Entry<String, Acc> en : acc.entrySet()) {
            Acc a = en.getValue();
            if (a.count < MIN_EXTERNAL_EDGES) {
                continue;
            }
            GraphNode node = byId.get(en.getKey());
            candidates.add(new BridgeClass(en.getKey(), node.label(), node.type(), p.clusterOf(en.getKey()),
                    a.count, a.weight, a.otherClusters.size(), (double) a.count / totalCross));
        }
        candidates.sort(Comparator.comparingInt(BridgeClass::externalEdgeCount).reversed()
                .thenComparing(Comparator.comparingDouble(BridgeClass::externalWeight).reversed())
                .thenComparing(BridgeClass::id));

        List<BridgeClass> kept = candidates.size() > limit ? candidates.subList(0, limit) : candidates;
        return new Result(kept, totalCross, candidates.size());
    }

    public static Result detect(CoreEdges core, List<GraphNode> nodes) {
        return detect(core, nodes, DEFAULT_LIMIT);
    }
}
