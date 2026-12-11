package com.pfa.migration.metrics;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphNode;
import com.pfa.migration.graph.GraphResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.DoubleSummaryStatistics;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeMap;

/**
 * Partitions de comparaison, évaluées par EXACTEMENT le même chemin que le découpage proposé
 * (evaluate : mêmes arêtes CORE-CORE, mêmes quatre critères, même ScoreCalculator).
 *
 * <pre>
 *   MONOLITH  : toutes les classes CORE dans un seul cluster -> dégénéré, score null
 *   TECHNICAL : un cluster par couche (CONTROLLER, SERVICE, REPOSITORY, ENTITY)
 *   RANDOM    : drawCount tirages ; le tirage i mélange les classes (triées) avec Random(42 + i), puis les
 *               répartit en clusters de MÊMES TAILLES que le découpage proposé -> reproductible
 * </pre>
 *
 * Un score n'est comparable que si les mêmes critères sont applicables (mêmes poids appliqués) : sinon la
 * renormalisation change l'échelle. Les statistiques du RANDOM n'utilisent que les tirages comparables.
 * Aucun verdict « meilleur que » n'est produit : shareBeaten est une simple part de tirages (inégalité stricte).
 */
public final class BaselinePartitions {

    public static final int DEFAULT_DRAW_COUNT = 100;
    public static final long BASE_SEED = 42L;

    private BaselinePartitions() {
    }

    public record Evaluation(CohesionMetric.Result cohesion, CouplingMetric.Result coupling,
                             GroupDependencyMetric.Result groupDependencies,
                             FunctionalCoherenceMetric.Result coherence, ScoreCalculator.Result score) {
    }

    /**
     * @param criteria     valeurs des critères applicables (pour RANDOM : moyenne sur les tirages utilisés)
     * @param drawsUsed    RANDOM seulement : tirages comparables à score non null
     * @param drawsTotal   RANDOM seulement : nombre de tirages
     * @param mean,min,max RANDOM seulement (sinon null)
     * @param shareBeaten  RANDOM seulement : part des tirages utilisés dont le score est strictement inférieur
     */
    public record BaselineResult(String name, int clusterCount, boolean degenerate, boolean comparableWeights,
                                 Double score, Map<String, Double> criteria, Integer drawsUsed,
                                 Integer drawsTotal, Double mean, Double min, Double max, Double shareBeaten) {
        public BaselineResult {
            criteria = Collections.unmodifiableMap(new LinkedHashMap<>(criteria));
        }
    }

    public record Comparison(Evaluation proposed, List<BaselineResult> baselines) {
        public Comparison {
            baselines = List.copyOf(baselines);
        }
    }

    // ------------------------------------------------------------------ évaluation commune

    /** Évalue une partition de classes CORE : le même chemin sert au découpage proposé et aux baselines. */
    public static Evaluation evaluate(GraphResult graph, Partition partition) {
        Map<String, ClassType> types = typesOf(graph, partition);
        CoreEdges core = CoreEdges.build(graph, partition);
        CohesionMetric.Result cohesion = CohesionMetric.compute(core);
        CouplingMetric.Result coupling = CouplingMetric.compute(core);
        GroupDependencyMetric.Result groups = GroupDependencyMetric.compute(core);
        FunctionalCoherenceMetric.Result coherence = FunctionalCoherenceMetric.compute(core, types);
        ScoreCalculator.Result score = ScoreCalculator.compute(cohesion, coupling, groups, coherence,
                partition.clusterCount());
        return new Evaluation(cohesion, coupling, groups, coherence, score);
    }

    private static Map<String, ClassType> typesOf(GraphResult graph, Partition partition) {
        Map<String, ClassType> all = new TreeMap<>();
        for (GraphNode n : graph.nodes()) {
            all.put(n.id(), n.type());
        }
        Map<String, ClassType> types = new TreeMap<>();
        for (String cls : partition.classes()) {
            ClassType t = all.get(cls);
            if (t == null) {
                throw new IllegalArgumentException("Classe de la partition absente des nœuds du graphe : " + cls);
            }
            types.put(cls, t);
        }
        return types;
    }

    // ------------------------------------------------------------------ construction des partitions

    public static Partition monolith(Partition proposed) {
        Map<String, String> m = new TreeMap<>();
        for (String cls : proposed.classes()) {
            m.put(cls, "ALL");
        }
        return Partition.of(m);
    }

    /** Un cluster par couche technique. Une classe CORE d'un autre type est une erreur (rôle CORE = 4 couches). */
    public static Partition technical(Partition proposed, GraphResult graph) {
        Map<String, ClassType> types = typesOf(graph, proposed);
        Map<String, String> m = new TreeMap<>();
        for (String cls : proposed.classes()) {
            ClassType t = types.get(cls);
            if (t != ClassType.CONTROLLER && t != ClassType.SERVICE && t != ClassType.REPOSITORY
                    && t != ClassType.ENTITY) {
                throw new IllegalArgumentException("Type non CORE dans la partition : " + cls + " (" + t + ")");
            }
            m.put(cls, t.name());
        }
        return Partition.of(m);
    }

    /** Tirage numéro drawIndex : Random(42 + drawIndex), mêmes tailles de clusters que le découpage proposé. */
    public static Partition randomPartition(Partition proposed, int drawIndex) {
        if (drawIndex < 0) {
            throw new IllegalArgumentException("drawIndex doit être >= 0");
        }
        List<String> classes = new ArrayList<>(proposed.classes());
        Collections.shuffle(classes, new Random(BASE_SEED + drawIndex));
        Map<String, String> m = new TreeMap<>();
        int next = 0;
        int clusterNo = 1;
        for (String clusterId : proposed.clusterIds()) {
            int size = proposed.members(clusterId).size();
            for (int i = 0; i < size; i++) {
                m.put(classes.get(next++), "R" + clusterNo);
            }
            clusterNo++;
        }
        return Partition.of(m);
    }

    // ------------------------------------------------------------------ comparaison

    public static Comparison compare(GraphResult graph, Partition proposed, int drawCount) {
        if (drawCount < 1) {
            throw new IllegalArgumentException("drawCount doit être >= 1");
        }
        Evaluation reference = evaluate(graph, proposed);
        Double referenceScore = reference.score().total();

        List<BaselineResult> baselines = new ArrayList<>();
        baselines.add(single("MONOLITH", monolith(proposed), graph, reference));
        baselines.add(single("TECHNICAL", technical(proposed, graph), graph, reference));
        baselines.add(random(graph, proposed, reference, referenceScore, drawCount));
        return new Comparison(reference, baselines);
    }

    private static BaselineResult single(String name, Partition partition, GraphResult graph, Evaluation reference) {
        Evaluation e = evaluate(graph, partition);
        ScoreCalculator.Result s = e.score();
        return new BaselineResult(name, partition.clusterCount(), s.degenerate(),
                comparable(reference, e), s.total(), criteriaOf(s), null, null, null, null, null, null);
    }

    private static BaselineResult random(GraphResult graph, Partition proposed, Evaluation reference,
                                         Double referenceScore, int drawCount) {
        List<Double> scores = new ArrayList<>();
        Map<String, DoubleSummaryStatistics> perCriterion = new LinkedHashMap<>();
        for (int i = 0; i < drawCount; i++) {
            Evaluation e = evaluate(graph, randomPartition(proposed, i));
            if (!comparable(reference, e)) {
                continue;
            }
            scores.add(e.score().total());
            criteriaOf(e.score()).forEach((k, v) ->
                    perCriterion.computeIfAbsent(k, x -> new DoubleSummaryStatistics()).accept(v));
        }

        Map<String, Double> criteria = new LinkedHashMap<>();
        perCriterion.forEach((k, st) -> criteria.put(k, st.getAverage()));
        boolean any = !scores.isEmpty();
        DoubleSummaryStatistics st = new DoubleSummaryStatistics();
        scores.forEach(st::accept);
        Double beaten = null;
        if (any && referenceScore != null) {
            long below = scores.stream().filter(s -> s < referenceScore).count();
            beaten = (double) below / scores.size();
        }
        return new BaselineResult("RANDOM", proposed.clusterCount(), proposed.clusterCount() < 2,
                any && scores.size() == drawCount, any ? st.getAverage() : null, criteria,
                scores.size(), drawCount, any ? st.getAverage() : null, any ? st.getMin() : null,
                any ? st.getMax() : null, beaten);
    }

    /** Comparable : les deux scores existent et ont les mêmes poids appliqués (mêmes critères applicables). */
    private static boolean comparable(Evaluation reference, Evaluation other) {
        return reference.score().total() != null && other.score().total() != null
                && reference.score().appliedWeights().equals(other.score().appliedWeights());
    }

    private static Map<String, Double> criteriaOf(ScoreCalculator.Result s) {
        Map<String, Double> m = new LinkedHashMap<>();
        for (ScoreCalculator.Criterion c : s.criteria()) {
            if (c.value() != null) {
                m.put(c.key(), c.value());
            }
        }
        return m;
    }
}
