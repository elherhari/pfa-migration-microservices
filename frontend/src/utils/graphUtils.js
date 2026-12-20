import { getClusterColor } from "./clusteringUtils";

export const EXTERNAL_CATEGORY_COLORS = {
  SHARED: "#0891b2",
  TRANSVERSAL: "#64748b",
  ORPHAN: "#d97706",
  ENTRY_POINT: "#be185d",
};

export const GRAPH_EDGE_TYPES = {
  INTERNAL: "internal-edge",
  INTER_CLUSTER: "external-edge",
  OUTSIDE: "outside-edge",
};

export function getGraphNodeId(classId) {
  return `node:${classId}`;
}

export function getGraphClusterId(clusterId) {
  return `cluster:${clusterId}`;
}

export function getGraphEdgeId(source, target) {
  return `edge:${JSON.stringify([source, target])}`;
}

function resolveClusterColor(clusterId) {
  const palette = getClusterColor(clusterId);

  return typeof palette === "string"
    ? palette
    : palette?.color ?? "#64748b";
}

export function getGraphNodeColor(placement) {
  if (placement.clusterId) {
    return resolveClusterColor(placement.clusterId);
  }

  return EXTERNAL_CATEGORY_COLORS[placement.category] ??
    "#64748b";
}

export function getGraphEdgeType(source, target) {
  if (!source.clusterId || !target.clusterId) {
    return GRAPH_EDGE_TYPES.OUTSIDE;
  }

  return source.clusterId === target.clusterId
    ? GRAPH_EDGE_TYPES.INTERNAL
    : GRAPH_EDGE_TYPES.INTER_CLUSTER;
}

export function buildGraphElements(graph, clustering) {
  const placements = new Map(
    clustering.placements.map(
      (placement) => [placement.id, placement]
    )
  );

  const clusters = new Map(
    clustering.clusters.map(
      (cluster) => [cluster.id, cluster]
    )
  );

  const isolated = new Set(graph.isolatedNodes);
  const cyclic = new Map();

  graph.cyclicGroups.forEach((group, index) => {
    group.forEach((id) => {
      cyclic.set(id, index + 1);
    });
  });

  const clusterElements = clustering.clusters.map(
    (cluster) => ({
      group: "nodes",
      classes: "cluster",
      data: {
        id: getGraphClusterId(cluster.id),
        clusterId: cluster.id,
        label: cluster.suggestedName || cluster.id,
        color: resolveClusterColor(cluster.id),
        coreCount: cluster.coreClasses.length,
        satelliteCount: cluster.satellites.length,
        classCount:
          cluster.coreClasses.length +
          cluster.satellites.length,
        cyclicGroupCount: cluster.cyclicGroups.length,
      },
    })
  );

  const nodeElements = graph.nodes.map((node) => {
    const placement = placements.get(node.id);
    const cluster = clusters.get(placement.clusterId);
    const classNames = ["java-class"];

    if (isolated.has(node.id)) {
      classNames.push("isolated-node");
    }

    if (cyclic.has(node.id)) {
      classNames.push("cyclic-node");
    }

    return {
      group: "nodes",
      classes: classNames.join(" "),
      data: {
        ...node,
        id: getGraphNodeId(node.id),
        classId: node.id,
        category: placement.category,
        clusterId: placement.clusterId,
        clusterName: cluster?.suggestedName ?? null,
        sharedWith: [...placement.sharedWith],
        reason: placement.reason,
        color: getGraphNodeColor(placement),
        isIsolated: isolated.has(node.id),
        isCyclic: cyclic.has(node.id),
        cyclicGroup: cyclic.get(node.id) ?? null,
        ...(cluster
          ? { parent: getGraphClusterId(cluster.id) }
          : {}),
      },
    };
  });

  const edgeElements = graph.edges.map((edge) => {
    const source = placements.get(edge.source);
    const target = placements.get(edge.target);

    const edgeType = getGraphEdgeType(source, target);

    return {
      group: "edges",
      classes: edgeType,
      data: {
        id: getGraphEdgeId(edge.source, edge.target),
        source: getGraphNodeId(edge.source),
        target: getGraphNodeId(edge.target),
        sourceClassId: edge.source,
        targetClassId: edge.target,
        sourceLabel: source.label,
        targetLabel: target.label,
        sourceClusterId: source.clusterId,
        targetClusterId: target.clusterId,
        weight: edge.weight,
        kinds: { ...edge.kinds },
        edgeType,
      },
    };
  });

  return [
    ...clusterElements,
    ...nodeElements,
    ...edgeElements,
  ];
}

export function getGraphSummary(graph, clustering) {
  const summary = {
    nodeCount: graph.nodeCount,
    edgeCount: graph.edgeCount,
    clusterCount: clustering.clusters.length,
    isolatedCount: graph.isolatedNodes.length,
    cyclicGroupCount: graph.cyclicGroups.length,
    cyclicNodeCount: graph.cyclicGroups.flat().length,
    connectedComponentCount: graph.weaklyConnectedComponents,
    internalEdgeCount: 0,
    interClusterEdgeCount: 0,
    outsideEdgeCount: 0,
  };

  const placements = new Map(
    clustering.placements.map((p) => [p.id, p])
  );

  for (const edge of graph.edges) {
    const type = getGraphEdgeType(
      placements.get(edge.source),
      placements.get(edge.target)
    );

    if (type === GRAPH_EDGE_TYPES.INTERNAL) {
      summary.internalEdgeCount++;
    } else if (type === GRAPH_EDGE_TYPES.INTER_CLUSTER) {
      summary.interClusterEdgeCount++;
    } else {
      summary.outsideEdgeCount++;
    }
  }

  return summary;
}