package com.pfa.migration.analysis;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class AnalysisController {

    private final CodeAnalysisService analysisService;

    public AnalysisController(CodeAnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    @GetMapping("/{id}/analysis")
    public AnalysisResult analysis(@PathVariable("id") String id) {
        return analysisService.analyze(id);
    }
}