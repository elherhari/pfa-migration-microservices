import {
  createClusteringResult,
} from "./clusteringFixtures";

export function createGraphFixture(
  clustering = createClusteringResult()
) {
  const nodes = clustering.placements.map(
    (placement) => ({
      id: placement.id,
      label: placement.label,
      packageName: placement.id
        .split(".")
        .slice(0, -1)
        .join("."),
      type: placement.type,
      inDegree: 0,
      outDegree: 0,
      weightedIn: 0,
      weightedOut: 0,
    })
  );

  const edges = [];
  const cyclicGroups = [];

  if (nodes.length >= 2) {
    const first = nodes[0];
    const second = nodes[1];

    edges.push(
      {
        source: first.id,
        target: second.id,
        weight: 2,
        kinds: { FIELD: 2 },
      },
      {
        source: second.id,
        target: first.id,
        weight: 1,
        kinds: { PARAMETER: 1 },
      }
    );

    first.inDegree = 1;
    first.outDegree = 1;
    first.weightedIn = 1;
    first.weightedOut = 2;

    second.inDegree = 1;
    second.outDegree = 1;
    second.weightedIn = 2;
    second.weightedOut = 1;

    cyclicGroups.push([first.id, second.id]);
  }

  return {
    projectId: clustering.projectId,
    nodeCount: nodes.length,
    edgeCount: edges.length,
    weaklyConnectedComponents:
      nodes.length >= 2
        ? nodes.length - 1
        : nodes.length,
    cyclicGroups,
    isolatedNodes: nodes
      .filter(
        (node) =>
          node.inDegree === 0 && node.outDegree === 0
      )
      .map((node) => node.id),
    nodes,
    edges,
  };
}