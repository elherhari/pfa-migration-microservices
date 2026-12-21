export const INVALID_METRICS_RESPONSE_MESSAGE =
  "La réponse du serveur pour l'évaluation est invalide.";

const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v) => typeof v === "string";
const bool = (v) => typeof v === "boolean";
const nonnegative = (v) => Number.isFinite(v) && v >= 0;
const count = (v) => Number.isInteger(v) && v >= 0;
const ratio = (v) => nonnegative(v) && v <= 1;
const score = (v) => nonnegative(v) && v <= 100;
const nullable = (check) => (v) => v === null || check(v);
const list = (check) => (v) => Array.isArray(v) && v.every(check);
const record = (check) => (v) => object(v) && Object.values(v).every(check);
const fields = (shape) => (v) =>
  object(v) && Object.entries(shape).every(([key, check]) => check(v[key]));

const edgeCount = fields({ edgeCount: count, weight: nonnegative });
const warnings = list(text);
const groups = list(list(text));
const criterion = fields({
  key: text, label: text, value: nullable(ratio), applicable: bool,
  nominalWeight: score, appliedWeight: score, lowSample: bool, note: text,
});
const outsideGroup = fields({
  classCount: count, edgeCount: count, weight: nonnegative,
  perCluster: record(edgeCount), unattributed: edgeCount,
});
const structure = fields({
  projectId: text, resolution: (v) => Number.isFinite(v) && v > 0,
  clusterCount: count, coreClassCount: count,
  score: fields({
    total: nullable(score), degenerate: bool, appliedWeights: record(score),
    criteria: list(criterion), warnings,
  }),
  clusters: list(fields({
    clusterId: text, name: text, coreClassCount: count, satelliteCount: count,
    wInt: nonnegative, wExt: nonnegative, cohesion: nullable(ratio),
  })),
  coupling: fields({ totalEdges: count, crossEdges: count, value: nullable(ratio), warnings }),
  clusterGraph: fields({
    links: list(fields({ from: text, to: text, edgeCount: count, weight: nonnegative })),
    clusterCount: count, possibleLinks: count, density: nullable(ratio),
    clustersInCycle: count, cyclicGroups: groups, value: nullable(ratio), warnings,
  }),
  coherence: fields({
    chainCount: count, coupleCount: count, controllersInChains: count,
    controllerCount: count, entitiesInChains: count, entityCount: count,
    couples: list(fields({
      controller: text, entity: text, chainCount: count, consistentChains: count,
      score: nullable(ratio),
    })),
    value: nullable(ratio), lowSample: bool, warnings,
  }),
  edges: fields({
    compartments: list(fields({ compartment: text, edgeCount: count, weight: nonnegative })),
    totalEdges: count, totalWeight: nonnegative, crossEdgesByTypePair: record(count),
  }),
  outside: fields({ shared: outsideGroup, transversal: outsideGroup, satelliteCrossCluster: edgeCount }),
  bridges: fields({
    bridges: list(fields({
      id: text, label: text, type: text, clusterId: text, externalEdgeCount: count,
      externalWeight: nonnegative, touchedClusters: count, crossEdgeShare: nullable(ratio),
    })),
    candidateCount: count, totalCrossEdges: count, minTouchedClusters: count,
  }),
  baselines: list(fields({
    name: text, clusterCount: count, degenerate: bool, comparableWeights: bool,
    score: nullable(score), criteria: record(nullable(ratio)),
    drawsUsed: nullable(count), drawsTotal: nullable(count),
    mean: nullable(score), min: nullable(score), max: nullable(score),
    shareBeaten: nullable(ratio),
  })),
  warnings, assumptions: list(text),
});

export function isValidMetricsResponse(data, projectId, resolution = 1) {
  if (!structure(data) || data.projectId !== projectId || data.resolution !== resolution) {
    return false;
  }
  const ids = new Set(data.clusters.map((cluster) => cluster.clusterId));
  return ids.size === data.clusterCount &&
    data.clusters.length === data.clusterCount &&
    data.clusters.reduce((sum, cluster) => sum + cluster.coreClassCount, 0) === data.coreClassCount &&
    data.coupling.crossEdges <= data.coupling.totalEdges &&
    data.clusterGraph.links.every(({ from, to }) => ids.has(from) && ids.has(to) && from !== to);
}
