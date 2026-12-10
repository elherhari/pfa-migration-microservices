package com.pfa.migration.clustering;

import com.pfa.migration.analysis.ClassType;
import com.pfa.migration.graph.GraphNode;
import java.util.Collection;
import java.util.Set;
import java.util.TreeSet;

/**
 * Partition des classes en quatre ensembles disjoints :
 * core (clustering), attachable (DTO + exceptions métier), transversal, entryPoints.
 */
record RoleSplit(Set<String> core, Set<String> attachable, Set<String> transversal, Set<String> entryPoints) {

    /**
     * @param adviceIds classes annotées @ControllerAdvice / @RestControllerAdvice (jamais satellites)
     */
    static RoleSplit of(Collection<GraphNode> nodes, Set<String> adviceIds) {
        Set<String> core = new TreeSet<>();
        Set<String> attachable = new TreeSet<>();
        Set<String> transversal = new TreeSet<>();
        Set<String> entry = new TreeSet<>();
        for (GraphNode node : nodes) {
            switch (ClassRoleClassifier.classify(node)) {
                case CORE -> core.add(node.id());
                case DTO -> attachable.add(node.id());
                case ENTRY_POINT -> entry.add(node.id());
                case TECHNICAL -> {
                    if (isBusinessException(node, adviceIds)) {
                        attachable.add(node.id());
                    } else {
                        transversal.add(node.id());
                    }
                }
            }
        }
        return new RoleSplit(core, attachable, transversal, entry);
    }

    /** Exception métier : type EXCEPTION, nom en « Exception », et pas un gestionnaire global. */
    static boolean isBusinessException(GraphNode node, Set<String> adviceIds) {
        return node.type() == ClassType.EXCEPTION
                && node.label().endsWith("Exception")
                && !adviceIds.contains(node.id());
    }
}
