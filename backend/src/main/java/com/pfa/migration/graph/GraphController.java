package com.pfa.migration.graph;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class GraphController {

    private final DependencyGraphService graphService;

    public GraphController(DependencyGraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping("/{id}/graph")
    public GraphResult graph(@PathVariable("id") String id) {
        return graphService.build(id);
    }
}