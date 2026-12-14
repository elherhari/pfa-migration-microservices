package com.pfa.migration.metrics;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class MetricsController {

    private final MetricsService metricsService;

    public MetricsController(MetricsService metricsService) {
        this.metricsService = metricsService;
    }

    @GetMapping("/{id}/metrics")
    public MetricsResult metrics(@PathVariable("id") String id,
                                 @RequestParam(name = "resolution", defaultValue = "1.0") double resolution) {
        return metricsService.metrics(id, resolution);
    }
}
