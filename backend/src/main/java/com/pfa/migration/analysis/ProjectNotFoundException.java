package com.pfa.migration.analysis;

public class ProjectNotFoundException extends RuntimeException {
    public ProjectNotFoundException(String projectId) {
        super("Projet introuvable : " + projectId);
    }
}
