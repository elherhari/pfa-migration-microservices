package com.pfa.migration.metrics;

import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import com.pfa.migration.clustering.ClusteringService;
import com.pfa.migration.graph.DependencyGraphService;
import com.pfa.migration.graph.GraphResult;
import org.springframework.stereotype.Service;

/**
 * Option B : réutilise ClusteringService (donc le clustering est celui de /clustering, validation de la
 * résolution incluse) puis lit le graphe. Le projet est analysé plusieurs fois par requête (coût accepté).
 */
@Service
public class MetricsService {

    private final ClusteringService clusteringService;
    private final DependencyGraphService graphService;

    public MetricsService(ClusteringService clusteringService, DependencyGraphService graphService) {
        this.clusteringService = clusteringService;
        this.graphService = graphService;
    }

    public MetricsResult metrics(String projectId, double resolution) {
        ClusteringResult clustering = clusteringService.cluster(projectId, resolution); // 400 / 404
        GraphResult graph = graphService.build(projectId);
        return MetricsPipeline.run(graph, clustering); // vérifie que graphe et clustering concordent
    }
}
