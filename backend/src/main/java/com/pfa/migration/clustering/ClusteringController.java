package com.pfa.migration.clustering;

import com.pfa.migration.clustering.ClusteringModels.ClusteringResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class ClusteringController {

    private final ClusteringService clusteringService;

    public ClusteringController(ClusteringService clusteringService) {
        this.clusteringService = clusteringService;
    }

    @GetMapping("/{id}/clustering")
    public ClusteringResult clustering(@PathVariable("id") String id,
                                       @RequestParam(name = "resolution", defaultValue = "1.0") double resolution) {
        return clusteringService.cluster(id, resolution);
    }
}
