package com.pfa.migration.metrics;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.metrics.ChainFinder.Chain;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * Cohérence fonctionnelle. L'unité de mesure est le couple (contrôleur, entité) ayant au moins une chaîne
 * complète : plusieurs services ou repositories entre les deux donnent plusieurs chaînes pour UN couple.
 * score(couple) = part de ses chaînes dont les 4 classes sont dans le même cluster ;
 * valeur = moyenne des scores des couples. N/A s'il n'y a aucune chaîne.
 * lowSample = vrai si le nombre de couples est <= 5 (le score n'est pas modifié).
 * Les couvertures indiquent quelle part des contrôleurs et des entités CORE participe à une chaîne.
 */
public final class FunctionalCoherenceMetric {

    public static final int LOW_SAMPLE_MAX_COUPLES = 5;

    private FunctionalCoherenceMetric() {
    }

    public record Couple(String controller, String entity, int chainCount, int consistentChains, double score) {
    }

    public record Result(int chainCount, int coupleCount, int controllersInChains, int controllerCount,
                         int entitiesInChains, int entityCount, List<Couple> couples, Double value,
                         boolean lowSample, List<String> warnings) {
        public Result {
            couples = List.copyOf(couples);
            warnings = List.copyOf(warnings);
        }
    }

    public static Result compute(CoreEdges core, Map<String, ClassType> types) {
        List<Chain> chains = ChainFinder.find(core, types);

        Map<String, List<Chain>> byCouple = new TreeMap<>();
        Set<String> controllersInChains = new HashSet<>();
        Set<String> entitiesInChains = new HashSet<>();
        for (Chain c : chains) {
            byCouple.computeIfAbsent(c.controller() + "\u0000" + c.entity(), k -> new ArrayList<>()).add(c);
            controllersInChains.add(c.controller());
            entitiesInChains.add(c.entity());
        }

        List<Couple> couples = new ArrayList<>();
        double sum = 0;
        for (List<Chain> group : byCouple.values()) {
            int consistent = (int) group.stream().filter(Chain::sameCluster).count();
            double score = (double) consistent / group.size();
            couples.add(new Couple(group.get(0).controller(), group.get(0).entity(),
                    group.size(), consistent, score));
            sum += score;
        }

        int controllerCount = 0;
        int entityCount = 0;
        for (String cls : core.partition().classes()) {
            ClassType t = types.get(cls);
            if (t == ClassType.CONTROLLER) {
                controllerCount++;
            } else if (t == ClassType.ENTITY) {
                entityCount++;
            }
        }

        List<String> warnings = new ArrayList<>();
        Double value = couples.isEmpty() ? null : sum / couples.size();
        boolean lowSample = !couples.isEmpty() && couples.size() <= LOW_SAMPLE_MAX_COUPLES;
        if (value == null) {
            warnings.add("Aucune chaîne Controller -> Service -> Repository -> Entity : cohérence non applicable");
        }
        if (lowSample) {
            warnings.add("Échantillon faible : " + couples.size() + " couple(s) issu(s) de "
                    + controllersInChains.size() + " contrôleur(s) sur " + controllerCount);
        }
        return new Result(chains.size(), couples.size(), controllersInChains.size(), controllerCount,
                entitiesInChains.size(), entityCount, couples, value, lowSample, warnings);
    }
}