package com.pfa.migration.clustering;

/** Paramètre de clustering invalide (traduit en HTTP 400 par ApiExceptionHandler). */
public class InvalidClusteringParametersException extends RuntimeException {
    public InvalidClusteringParametersException(String message) {
        super(message);
    }
}
