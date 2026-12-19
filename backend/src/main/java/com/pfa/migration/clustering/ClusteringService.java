package com.pfa.migration.clustering;

import com.pfa.migration.analysis.AnalysisResult;
import com.pfa.migration.analysis.ClassInfo;
import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.graph.DependencyGraphService;
import com.pfa.migration.graph.GraphResult;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.stereotype.Service;

@Service
public class ClusteringService {

    private final DependencyGraphService graphService;
    private final CodeAnalysisService analysisService;

    public ClusteringService(DependencyGraphService graphService, CodeAnalysisService analysisService) {
        this.graphService = graphService;
        this.analysisService = analysisService;
    }

    public ClusteringResult cluster(String projectId, double resolution) {
        ClusteringParameters params = ClusteringParameters.withResolution(resolution); // 400 si invalide
        GraphResult graph = graphService.build(projectId);
        // Seconde lecture de l'analyse : GraphNode ne porte pas les annotations.
        Set<String> advice = adviceClasses(analysisService.analyze(projectId));
        return ClusteringPipeline.run(graph, advice, params);
    }

    /** Classes annotées @ControllerAdvice ou @RestControllerAdvice. */
    static Set<String> adviceClasses(AnalysisResult analysis) {
        Set<String> ids = new TreeSet<>();
        for (ClassInfo c : analysis.classes()) {
            if (c.annotations().contains("ControllerAdvice") || c.annotations().contains("RestControllerAdvice")) {
                ids.add(c.fqn());
            }
        }
        return ids;
    }
}
