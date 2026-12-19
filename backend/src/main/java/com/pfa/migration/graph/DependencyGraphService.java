package com.pfa.migration.graph;

import com.pfa.migration.analysis.AnalysisResult;
import com.pfa.migration.analysis.ClassInfo;
import com.pfa.migration.analysis.CodeAnalysisService;
import com.pfa.migration.analysis.DependencyInfo;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.jgrapht.Graph;
import org.jgrapht.alg.connectivity.ConnectivityInspector;
import org.jgrapht.alg.connectivity.KosarajuStrongConnectivityInspector;
import org.jgrapht.graph.DefaultDirectedWeightedGraph;
import org.jgrapht.graph.DefaultWeightedEdge;
import org.springframework.stereotype.Service;

@Service
public class DependencyGraphService {

    private final CodeAnalysisService analysisService;

    public DependencyGraphService(CodeAnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    public GraphResult build(String projectId) {
        AnalysisResult analysis = analysisService.analyze(projectId);

        Graph<String, DefaultWeightedEdge> graph =
                new DefaultDirectedWeightedGraph<>(DefaultWeightedEdge.class);

        Map<String, ClassInfo> classes = new LinkedHashMap<>();
        for (ClassInfo c : analysis.classes()) {
            if (classes.putIfAbsent(c.fqn(), c) == null) {
                graph.addVertex(c.fqn());
            }
        }

        List<GraphEdge> edges = new ArrayList<>();
        for (DependencyInfo d : analysis.dependencies()) {
            if (!graph.containsVertex(d.from()) || !graph.containsVertex(d.to())) {
                continue;
            }
            DefaultWeightedEdge e = graph.addEdge(d.from(), d.to());
            if (e != null) {
                graph.setEdgeWeight(e, d.weight());
                edges.add(new GraphEdge(d.from(), d.to(), d.weight(), d.kinds()));
            }
        }

        List<GraphNode> nodes = new ArrayList<>();
        List<String> isolated = new ArrayList<>();
        for (ClassInfo c : classes.values()) {
            String id = c.fqn();
            int in = graph.inDegreeOf(id);
            int out = graph.outDegreeOf(id);
            double wIn = graph.incomingEdgesOf(id).stream().mapToDouble(graph::getEdgeWeight).sum();
            double wOut = graph.outgoingEdgesOf(id).stream().mapToDouble(graph::getEdgeWeight).sum();
            nodes.add(new GraphNode(id, c.simpleName(), c.packageName(), c.type(), in, out, wIn, wOut));
            if (in + out == 0) {
                isolated.add(id);
            }
        }

        // Groupes cycliques : composantes fortement connexes de taille > 1
        List<List<String>> cyclicGroups = new KosarajuStrongConnectivityInspector<>(graph)
                .stronglyConnectedSets().stream()
                .filter(s -> s.size() > 1)
                .map(s -> s.stream().sorted().toList())
                .sorted(Comparator.<List<String>>comparingInt(List::size).reversed()
                        .thenComparing(l -> l.get(0)))
                .toList();

        int components = new ConnectivityInspector<>(graph).connectedSets().size();

        return new GraphResult(analysis.projectId(), nodes.size(), edges.size(), components,
                cyclicGroups, isolated, nodes, edges);
    }
}