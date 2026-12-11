package com.pfa.migration.metrics;

import java.util.ArrayList;
import java.util.List;

/** Couplage = 1 - (arêtes CORE-CORE qui traversent deux clusters) / (arêtes CORE-CORE). Arêtes comptées, non pondérées. */
public final class CouplingMetric {

    private CouplingMetric() {
    }

    public record Result(int totalEdges, int crossEdges, Double value, List<String> warnings) {
        public Result {
            warnings = List.copyOf(warnings);
        }
    }

    public static Result compute(CoreEdges core) {
        int total = core.size();
        int cross = core.crossEdges().size();
        List<String> warnings = new ArrayList<>();
        Double value = null;
        if (total == 0) {
            warnings.add("Aucune arête CORE-CORE : couplage non applicable");
        } else {
            value = 1.0 - (double) cross / total;
        }
        return new Result(total, cross, value, warnings);
    }
}