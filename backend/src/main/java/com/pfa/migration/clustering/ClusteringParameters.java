package com.pfa.migration.clustering;

/**
 * Paramètres du clustering. Seule la résolution est exposée par l'API ;
 * les autres seuils gardent les valeurs par défaut des étapes 4.3.
 */
public record ClusteringParameters(double resolution, int minClusterSize, double maxCohesionToMerge,
                                   double minDominance, double significance) {

    public ClusteringParameters {
        if (!(resolution > 0) || Double.isInfinite(resolution)) {
            throw new InvalidClusteringParametersException(
                    "resolution doit être un nombre fini strictement positif (reçu : " + resolution + ")");
        }
        if (minClusterSize < 1) {
            throw new InvalidClusteringParametersException("minClusterSize doit être >= 1");
        }
        requireRatio("maxCohesionToMerge", maxCohesionToMerge);
        requireRatio("minDominance", minDominance);
        requireRatio("significance", significance);
    }

    private static void requireRatio(String name, double value) {
        if (!(value >= 0 && value <= 1)) {
            throw new InvalidClusteringParametersException(name + " doit être dans [0, 1] (reçu : " + value + ")");
        }
    }

    public static ClusteringParameters withResolution(double resolution) {
        return new ClusteringParameters(resolution, ClusterRefiner.DEFAULT_MIN_SIZE,
                ClusterRefiner.DEFAULT_MAX_COHESION, ClusterRefiner.DEFAULT_MIN_DOMINANCE,
                SatelliteAssigner.DEFAULT_SIGNIFICANCE);
    }

    public static ClusteringParameters defaults() {
        return withResolution(1.0);
    }
}
