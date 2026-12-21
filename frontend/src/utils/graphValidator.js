import { isValidProjectId } from "./projectRoutes";

export const INVALID_GRAPH_RESPONSE_MESSAGE =
  "La réponse du graphe est invalide. Veuillez réessayer.";

export const INCONSISTENT_GRAPH_RESPONSE_MESSAGE =
  "Les résultats du graphe et de la décomposition sont incohérents.";

function isRecord(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (
      Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null
    )
  );
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isWeight(value) {
  return Number.isFinite(value) && value >= 0;
}

function equalWeights(first, second) {
  return Math.abs(first - second) <=
    1e-9 * Math.max(1, Math.abs(first), Math.abs(second));
}

function isValidNode(node) {
  return (
    isRecord(node) &&
    isText(node.id) &&
    isText(node.label) &&
    typeof node.packageName === "string" &&
    isText(node.type) &&
    isCount(node.inDegree) &&
    isCount(node.outDegree) &&
    isWeight(node.weightedIn) &&
    isWeight(node.weightedOut)
  );
}

function isValidEdge(edge) {
  if (
    !isRecord(edge) ||
    !isText(edge.source) ||
    !isText(edge.target) ||
    edge.source === edge.target ||
    !isWeight(edge.weight) ||
    edge.weight <= 0 ||
    !isRecord(edge.kinds)
  ) {
    return false;
  }

  const kinds = Object.entries(edge.kinds);

  return (
    kinds.length > 0 &&
    kinds.every(
      ([kind, count]) =>
        isText(kind) &&
        Number.isSafeInteger(count) &&
        count > 0
    ) &&
    equalWeights(
      edge.weight,
      kinds.reduce((total, [, count]) => total + count, 0)
    )
  );
}

function countConnectedComponents(neighbors) {
  const visited = new Set();
  let count = 0;

  for (const id of neighbors.keys()) {
    if (visited.has(id)) {
      continue;
    }

    count++;
    const pending = [id];
    visited.add(id);

    while (pending.length > 0) {
      const current = pending.pop();

      for (const neighbor of neighbors.get(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          pending.push(neighbor);
        }
      }
    }
  }

  return count;
}

function validateCyclicGroups(groups, nodes, statistics) {
  const used = new Set();

  for (const group of groups) {
    if (!Array.isArray(group) || group.length < 2) {
      return false;
    }

    for (const id of group) {
      if (
        !nodes.has(id) ||
        used.has(id) ||
        statistics.get(id).inDegree === 0 ||
        statistics.get(id).outDegree === 0
      ) {
        return false;
      }

      used.add(id);
    }
  }

  return true;
}

export function isValidGraphResponse(
  response,
  expectedProjectId
) {
  if (
    !isRecord(response) ||
    !isValidProjectId(expectedProjectId) ||
    !isValidProjectId(response.projectId) ||
    response.projectId.toLowerCase() !==
      expectedProjectId.toLowerCase() ||
    !isCount(response.nodeCount) ||
    !isCount(response.edgeCount) ||
    !isCount(response.weaklyConnectedComponents) ||
    !Array.isArray(response.nodes) ||
    !Array.isArray(response.edges) ||
    !Array.isArray(response.cyclicGroups) ||
    !Array.isArray(response.isolatedNodes)
  ) {
    return false;
  }

  if (
    response.nodeCount !== response.nodes.length ||
    response.edgeCount !== response.edges.length
  ) {
    return false;
  }

  const nodes = new Map();
  const statistics = new Map();
  const neighbors = new Map();
  const targets = new Map();

  for (const node of response.nodes) {
    if (!isValidNode(node) || nodes.has(node.id)) {
      return false;
    }

    nodes.set(node.id, node);
    neighbors.set(node.id, new Set());
    targets.set(node.id, new Set());

    statistics.set(node.id, {
      inDegree: 0,
      outDegree: 0,
      weightedIn: 0,
      weightedOut: 0,
    });
  }

  for (const edge of response.edges) {
    if (
      !isValidEdge(edge) ||
      !nodes.has(edge.source) ||
      !nodes.has(edge.target) ||
      targets.get(edge.source).has(edge.target)
    ) {
      return false;
    }

    targets.get(edge.source).add(edge.target);

    neighbors.get(edge.source).add(edge.target);
    neighbors.get(edge.target).add(edge.source);

    const source = statistics.get(edge.source);
    const target = statistics.get(edge.target);

    source.outDegree++;
    source.weightedOut += edge.weight;

    target.inDegree++;
    target.weightedIn += edge.weight;
  }

  const actualIsolated = new Set();

  for (const node of response.nodes) {
    const actual = statistics.get(node.id);

    if (
      node.inDegree !== actual.inDegree ||
      node.outDegree !== actual.outDegree ||
      !equalWeights(node.weightedIn, actual.weightedIn) ||
      !equalWeights(node.weightedOut, actual.weightedOut)
    ) {
      return false;
    }

    if (actual.inDegree === 0 && actual.outDegree === 0) {
      actualIsolated.add(node.id);
    }
  }

  const declaredIsolated = new Set(response.isolatedNodes);

  if (
    declaredIsolated.size !== response.isolatedNodes.length ||
    actualIsolated.size !== declaredIsolated.size ||
    [...actualIsolated].some(
      (id) => !declaredIsolated.has(id)
    )
  ) {
    return false;
  }

  return (
    countConnectedComponents(neighbors) ===
      response.weaklyConnectedComponents &&
    validateCyclicGroups(
      response.cyclicGroups,
      nodes,
      statistics
    )
  );
}

export function hasMatchingGraphClustering(graph, clustering) {
  if (
    !isRecord(graph) ||
    !isRecord(clustering) ||
    !isText(graph.projectId) ||
    !isText(clustering.projectId) ||
    graph.projectId.toLowerCase() !==
      clustering.projectId.toLowerCase() ||
    !Array.isArray(graph.nodes) ||
    !Array.isArray(clustering.placements) ||
    graph.nodeCount !== clustering.nodeCount ||
    graph.nodes.length !== clustering.placements.length
  ) {
    return false;
  }

  const placements = new Map(
    clustering.placements.map(
      (placement) => [placement.id, placement]
    )
  );

  return (
    placements.size === graph.nodes.length &&
    graph.nodes.every((node) => {
      const placement = placements.get(node.id);

      return (
        placement !== undefined &&
        placement.label === node.label &&
        placement.type === node.type
      );
    })
  );
}