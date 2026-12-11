package com.pfa.migration.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import java.util.Random;
import org.junit.jupiter.api.Test;

/**
 * Valeurs calculées à la main.
 *  Référence Gestion RDV : 30 x 0,586125 + 30 x 0,64 + 20 x 0,25 + 20 x 0,10
 *                        = 17,58375 + 19,2 + 5 + 2 = 43,78375
 *  Cohérence absente : poids 30/30/20 renormalisés sur 80 -> 37,5 / 37,5 / 25
 *                      37,5 x 0,586125 + 37,5 x 0,64 + 25 x 0,25 = 21,9796875 + 24 + 6,25 = 52,2296875
 *                      (si null était traité comme 0 : 41,78375, valeur FAUSSE)
 */
class ScoreCalculatorTest {

    private static final double DELTA = 1e-9;

    @Test
    void referenceValuesOfGestionRdvGive43point78375() {
        ScoreCalculator.Result r = ScoreCalculator.compute(0.586125, 0.64, 0.25, 0.10, true, 4);

        assertEquals(43.78375, r.total(), DELTA);
        assertFalse(r.degenerate());
        assertEquals(30.0, r.appliedWeights().get(ScoreCalculator.COHESION), DELTA);
        assertEquals(30.0, r.appliedWeights().get(ScoreCalculator.COUPLING), DELTA);
        assertEquals(20.0, r.appliedWeights().get(ScoreCalculator.GROUP_DEPENDENCIES), DELTA);
        assertEquals(20.0, r.appliedWeights().get(ScoreCalculator.FUNCTIONAL_COHERENCE), DELTA);
        assertTrue(r.warnings().isEmpty(), "aucune renormalisation : pas d'avertissement");
        assertEquals(List.of("cohesion", "coupling", "groupDependencies", "functionalCoherence"),
                r.criteria().stream().map(ScoreCalculator.Criterion::key).toList());
    }

    @Test
    void perfectAndWorstScores() {
        assertEquals(100.0, ScoreCalculator.compute(1.0, 1.0, 1.0, 1.0, false, 3).total(), DELTA);
        assertEquals(0.0, ScoreCalculator.compute(0.0, 0.0, 0.0, 0.0, false, 3).total(), DELTA);
        assertEquals(50.0, ScoreCalculator.compute(0.5, 0.5, 0.5, 0.5, false, 3).total(), DELTA);
    }

    @Test
    void anAbsentCriterionIsExcludedAndWeightsAreRenormalisedNotTreatedAsZero() {
        ScoreCalculator.Result r = ScoreCalculator.compute(0.586125, 0.64, 0.25, null, false, 4);

        assertEquals(52.2296875, r.total(), DELTA);
        assertTrue(Math.abs(r.total() - 41.78375) > 10.0, "null n'est jamais converti en 0");
        assertEquals(37.5, r.appliedWeights().get(ScoreCalculator.COHESION), DELTA);
        assertEquals(37.5, r.appliedWeights().get(ScoreCalculator.COUPLING), DELTA);
        assertEquals(25.0, r.appliedWeights().get(ScoreCalculator.GROUP_DEPENDENCIES), DELTA);
        assertFalse(r.appliedWeights().containsKey(ScoreCalculator.FUNCTIONAL_COHERENCE));
        assertEquals(100.0, r.appliedWeights().values().stream().mapToDouble(Double::doubleValue).sum(), DELTA);

        ScoreCalculator.Criterion coherence = r.criteria().get(3);
        assertNull(coherence.value());
        assertFalse(coherence.applicable());
        assertNull(coherence.appliedWeight());
        assertEquals(20.0, coherence.nominalWeight(), DELTA);
        assertEquals(1, r.warnings().size());
    }

    @Test
    void twoAbsentCriteriaRenormaliseOnTheRemainingTwenties() {
        // cohésion et couplage absents : il reste 20 + 20, donc 50 / 50
        ScoreCalculator.Result r = ScoreCalculator.compute(null, null, 0.8, 0.4, false, 3);
        assertEquals(50.0 * 0.8 + 50.0 * 0.4, r.total(), DELTA);
        assertEquals(50.0, r.appliedWeights().get(ScoreCalculator.GROUP_DEPENDENCIES), DELTA);
        assertEquals(50.0, r.appliedWeights().get(ScoreCalculator.FUNCTIONAL_COHERENCE), DELTA);
    }

    @Test
    void noApplicableCriterionGivesNoScoreButIsNotDegenerate() {
        ScoreCalculator.Result r = ScoreCalculator.compute(null, null, null, null, false, 3);
        assertNull(r.total());
        assertFalse(r.degenerate());
        assertTrue(r.appliedWeights().isEmpty());
        assertEquals(1, r.warnings().size());
    }

    @Test
    void fewerThanTwoClustersIsDegenerateWithoutScore() {
        for (int k : new int[] {0, 1}) {
            ScoreCalculator.Result r = ScoreCalculator.compute(1.0, 1.0, null, 1.0, true, k);
            assertNull(r.total(), "k=" + k);
            assertTrue(r.degenerate(), "k=" + k);
            assertTrue(r.appliedWeights().isEmpty(), "k=" + k);
            assertNull(r.criteria().get(0).appliedWeight(), "k=" + k);
            assertEquals(1.0, r.criteria().get(0).value(), DELTA, "les valeurs restent visibles, k=" + k);
            assertEquals(1, r.warnings().size());
        }
    }

    @Test
    void outOfRangeOrNonFiniteValuesAreRejected() {
        for (double bad : new double[] {1.2, -0.1, Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY}) {
            final double v = bad;
            assertThrows(IllegalArgumentException.class, () -> ScoreCalculator.compute(v, 0.5, 0.5, 0.5, false, 2));
            assertThrows(IllegalArgumentException.class, () -> ScoreCalculator.compute(0.5, 0.5, 0.5, v, false, 2));
        }
    }

    @Test
    void roundingNoiseAroundTheBoundsIsToleratedAndClamped() {
        ScoreCalculator.Result r = ScoreCalculator.compute(1.0 + 1e-12, 1.0, 1.0, -1e-12, false, 2);
        assertEquals(80.0, r.total(), 1e-6);
        assertEquals(0.0, r.criteria().get(3).value(), 0.0);
        assertEquals(1.0, r.criteria().get(0).value(), 0.0);
    }

    @Test
    void lowSampleIsOnlyAFlagAndDoesNotChangeTheScore() {
        ScoreCalculator.Result flagged = ScoreCalculator.compute(0.6, 0.6, 0.6, 0.1, true, 4);
        ScoreCalculator.Result plain = ScoreCalculator.compute(0.6, 0.6, 0.6, 0.1, false, 4);

        assertEquals(plain.total(), flagged.total(), 0.0);
        assertTrue(flagged.criteria().get(3).lowSample());
        assertFalse(plain.criteria().get(3).lowSample());
        assertFalse(flagged.criteria().get(0).lowSample(), "seule la cohérence porte le drapeau");
        assertFalse(flagged.criteria().get(3).note().isEmpty());
    }

    @Test
    void lowSampleIsNotReportedOnAnAbsentCriterion() {
        ScoreCalculator.Result r = ScoreCalculator.compute(0.6, 0.6, 0.6, null, true, 4);
        assertFalse(r.criteria().get(3).lowSample());
    }

    @Test
    void nominalWeightsSumTo100AndCannotBeModified() {
        Map<String, Double> w = ScoreCalculator.nominalWeights();
        assertEquals(100.0, w.values().stream().mapToDouble(Double::doubleValue).sum(), DELTA);
        assertEquals(List.of("cohesion", "coupling", "groupDependencies", "functionalCoherence"),
                List.copyOf(w.keySet()));
        assertThrows(UnsupportedOperationException.class, () -> w.put("x", 1.0));
    }

    @Test
    void resultsAreImmutable() {
        ScoreCalculator.Result r = ScoreCalculator.compute(0.5, 0.5, 0.5, 0.5, false, 2);
        assertThrows(UnsupportedOperationException.class, () -> r.appliedWeights().put("x", 1.0));
        assertThrows(UnsupportedOperationException.class, () -> r.criteria().clear());
    }

    @Test
    void randomMasksAgainstAnIndependentFormulaAndMonotonicity() {
        Random rnd = new Random(7);
        double[] nominal = {30, 30, 20, 20};
        for (int t = 0; t < 300; t++) {
            Double[] v = new Double[4];
            for (int i = 0; i < 4; i++) {
                v[i] = rnd.nextInt(4) == 0 ? null : rnd.nextDouble();
            }
            ScoreCalculator.Result r = ScoreCalculator.compute(v[0], v[1], v[2], v[3], false, 2 + rnd.nextInt(5));

            double num = 0;
            double den = 0;
            for (int i = 0; i < 4; i++) {
                if (v[i] != null) {
                    num += nominal[i] * v[i];
                    den += nominal[i];
                }
            }
            if (den == 0) {
                assertNull(r.total(), "t=" + t);
                continue;
            }
            assertEquals(100.0 * num / den, r.total(), 1e-9, "t=" + t);
            assertTrue(r.total() >= 0 && r.total() <= 100.0 + 1e-9, "t=" + t);
            assertEquals(100.0, r.appliedWeights().values().stream().mapToDouble(Double::doubleValue).sum(), 1e-9,
                    "t=" + t);

            // monotonie : augmenter un critère applicable ne peut pas baisser le score
            for (int i = 0; i < 4; i++) {
                if (v[i] == null) {
                    continue;
                }
                Double[] w = v.clone();
                w[i] = Math.min(1.0, v[i] + 0.1);
                double higher = ScoreCalculator.compute(w[0], w[1], w[2], w[3], false, 3).total();
                assertTrue(higher >= r.total() - 1e-9, "t=" + t + " critère " + i);
            }
        }
    }
}
