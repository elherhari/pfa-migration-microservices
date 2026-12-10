package com.pfa.migration.clustering;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphNode;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClusteringBasicsTest {

    private GraphNode node(String label, ClassType type, int in, int out) {
        return new GraphNode(
                "demo." + label,
                label,
                "demo",
                type,
                in,
                out,
                in,
                out
        );
    }

    @Test
    void shouldCalculateDependencyWeights() {
        assertEquals(3.0, EdgeWeightCalculator.weight(Map.of("FIELD", 1)));
        assertEquals(4.0, EdgeWeightCalculator.weight(Map.of("PARAMETER", 2)));
        assertEquals(7.0, EdgeWeightCalculator.weight(Map.of(
                "FIELD", 1,
                "PARAMETER", 2
        )));
        assertEquals(2.0, EdgeWeightCalculator.weight(Map.of("UNKNOWN", 2)));
        assertEquals(0.0, EdgeWeightCalculator.weight(Map.of()));
    }

    @Test
    void shouldClassifyClassesByArchitecturalRole() {
        assertEquals(
                ClassRole.CORE,
                ClassRoleClassifier.classify(node("RendezVousService", ClassType.SERVICE, 2, 3))
        );

        assertEquals(
                ClassRole.CORE,
                ClassRoleClassifier.classify(node("RendezVous", ClassType.ENTITY, 2, 1))
        );

        assertEquals(
                ClassRole.DTO,
                ClassRoleClassifier.classify(node("RendezVousDTO", ClassType.DTO, 1, 1))
        );

        assertEquals(
                ClassRole.TECHNICAL,
                ClassRoleClassifier.classify(node("SecurityConfig", ClassType.SECURITY, 0, 0))
        );

        assertEquals(
                ClassRole.ENTRY_POINT,
                ClassRoleClassifier.classify(node("BackendApplication", ClassType.OTHER, 0, 0))
        );

        assertEquals(
                ClassRole.TECHNICAL,
                ClassRoleClassifier.classify(node("Helper", ClassType.OTHER, 1, 1))
        );
    }
}