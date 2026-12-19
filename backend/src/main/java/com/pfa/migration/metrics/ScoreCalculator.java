package com.pfa.migration.metrics;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Score global sur 100 à partir des quatre critères, chacun valant entre 0 et 1.
 *
 * <pre>
 *   poids nominaux : cohésion 30, couplage 30, dépendances entre groupes 20, cohérence fonctionnelle 20
 *   critère non applicable (valeur null) : exclu, les poids des autres sont renormalisés pour sommer 100
 *     poids appliqué_i = poids nominal_i x 100 / somme des poids nominaux des critères applicables
 *   score = somme(poids appliqué_i x valeur_i)
 *   moins de 2 clusters : score null et degenerate = true (un monolithe n'a pas de découpage à évaluer)
 * </pre>
 *
 * Une valeur null n'est JAMAIS convertie en 0 : ce serait pénaliser le découpage pour une donnée absente.
 * Le drapeau lowSample du critère de cohérence est seulement transmis, il ne modifie pas le score.
 * Aucun arrondi n'est fait ici : l'arrondi relève de l'affichage.
 */
public final class ScoreCalculator {

    public static final String COHESION = "cohesion";
    public static final String COUPLING = "coupling";
    public static final String GROUP_DEPENDENCIES = "groupDependencies";
    public static final String FUNCTIONAL_COHERENCE = "functionalCoherence";

    private static final double TOLERANCE = 1e-9;

    private static final Map<String, Double> NOMINAL = new LinkedHashMap<>();
    private static final Map<String, String> LABELS = new LinkedHashMap<>();

    static {
        NOMINAL.put(COHESION, 30.0);
        NOMINAL.put(COUPLING, 30.0);
        NOMINAL.put(GROUP_DEPENDENCIES, 20.0);
        NOMINAL.put(FUNCTIONAL_COHERENCE, 20.0);
        LABELS.put(COHESION, "Cohésion");
        LABELS.put(COUPLING, "Couplage");
        LABELS.put(GROUP_DEPENDENCIES, "Dépendances entre groupes");
        LABELS.put(FUNCTIONAL_COHERENCE, "Cohérence fonctionnelle");
    }

    private ScoreCalculator() {
    }

    /** Poids nominaux, dans l'ordre d'affichage (copie non modifiable). */
    public static Map<String, Double> nominalWeights() {
        return Collections.unmodifiableMap(new LinkedHashMap<>(NOMINAL));
    }

    public record Criterion(String key, String label, Double value, boolean applicable, double nominalWeight,
                            Double appliedWeight, boolean lowSample, String note) {
    }

    /**
     * @param total          score sur 100, ou null (dégénéré, ou aucun critère applicable)
     * @param appliedWeights poids appliqués par critère applicable (vide si le score n'est pas calculé)
     */
    public record Result(Double total, boolean degenerate, Map<String, Double> appliedWeights,
                         List<Criterion> criteria, List<String> warnings) {
        public Result {
            appliedWeights = Collections.unmodifiableMap(new LinkedHashMap<>(appliedWeights));
            criteria = List.copyOf(criteria);
            warnings = List.copyOf(warnings);
        }
    }

    public static Result compute(CohesionMetric.Result cohesion, CouplingMetric.Result coupling,
                                 GroupDependencyMetric.Result groupDependencies,
                                 FunctionalCoherenceMetric.Result coherence, int clusterCount) {
        return compute(cohesion.value(), coupling.value(), groupDependencies.value(), coherence.value(),
                coherence.lowSample(), clusterCount);
    }

    public static Result compute(Double cohesion, Double coupling, Double groupDependencies,
                                 Double functionalCoherence, boolean coherenceLowSample, int clusterCount) {
        Map<String, Double> values = new LinkedHashMap<>();
        values.put(COHESION, checked(COHESION, cohesion));
        values.put(COUPLING, checked(COUPLING, coupling));
        values.put(GROUP_DEPENDENCIES, checked(GROUP_DEPENDENCIES, groupDependencies));
        values.put(FUNCTIONAL_COHERENCE, checked(FUNCTIONAL_COHERENCE, functionalCoherence));

        List<String> warnings = new ArrayList<>();
        boolean degenerate = clusterCount < 2;

        double applicableNominal = 0;
        for (Map.Entry<String, Double> v : values.entrySet()) {
            if (v.getValue() != null) {
                applicableNominal += NOMINAL.get(v.getKey());
            }
        }

        boolean computed = !degenerate && applicableNominal > 0;
        Map<String, Double> applied = new LinkedHashMap<>();
        Double total = null;
        if (computed) {
            double sum = 0;
            for (Map.Entry<String, Double> v : values.entrySet()) {
                if (v.getValue() != null) {
                    double w = NOMINAL.get(v.getKey()) * 100.0 / applicableNominal;
                    applied.put(v.getKey(), w);
                    sum += w * v.getValue();
                }
            }
            total = sum;
        } else if (degenerate) {
            warnings.add("Moins de 2 clusters (" + clusterCount + ") : découpage dégénéré, score non calculé");
        } else {
            warnings.add("Aucun critère applicable : score non calculé");
        }
        if (computed && applicableNominal < 100.0 - TOLERANCE) {
            warnings.add("Poids renormalisés : certains critères ne sont pas applicables");
        }

        List<Criterion> criteria = new ArrayList<>();
        for (Map.Entry<String, Double> v : values.entrySet()) {
            String key = v.getKey();
            boolean applicable = v.getValue() != null;
            boolean lowSample = FUNCTIONAL_COHERENCE.equals(key) && applicable && coherenceLowSample;
            String note = "";
            if (!applicable) {
                note = "Non applicable : exclu du score, poids renormalisé";
            } else if (lowSample) {
                note = "Échantillon faible : à interpréter avec prudence (score non modifié)";
            }
            criteria.add(new Criterion(key, LABELS.get(key), v.getValue(), applicable, NOMINAL.get(key),
                    computed ? applied.get(key) : null, lowSample, note));
        }
        return new Result(total, degenerate, applied, criteria, warnings);
    }

    /** Valide qu'un critère est null (non applicable) ou fini dans [0, 1] ; l'écart d'arrondi est ramené dans [0, 1]. */
    private static Double checked(String key, Double value) {
        if (value == null) {
            return null;
        }
        if (Double.isNaN(value) || Double.isInfinite(value)
                || value < -TOLERANCE || value > 1.0 + TOLERANCE) {
            throw new IllegalArgumentException("Critère " + key + " hors de [0, 1] : " + value);
        }
        return Math.min(1.0, Math.max(0.0, value));
    }
}
