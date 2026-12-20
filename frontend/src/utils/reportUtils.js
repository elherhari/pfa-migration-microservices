import { isValidGraphResponse, hasMatchingGraphClustering } from "./graphValidator";
import { isValidClusteringResponse } from "./clusteringValidator";
import { isValidMetricsResponse } from "./metricsValidator";
import { getGraphSummary } from "./graphUtils";
import { buildDecisionSupport } from "./decisionUtils";

const isCount = (value) => Number.isInteger(value) && value >= 0;
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export const INVALID_REPORT_RESPONSE = "Les résultats nécessaires au rapport sont incomplets ou invalides.";

export function isValidReportAnalysis(data, projectId) {
  return isRecord(data) && typeof data.projectId === "string" &&
    data.projectId.toLowerCase() === projectId &&
    isCount(data.classCount) && isCount(data.dependencyCount) &&
    isRecord(data.countByType) && Object.values(data.countByType).every(isCount) &&
    Array.isArray(data.parseErrors);
}

export function isValidReportResponse(data, projectId, resolution) {
  return isRecord(data) &&
    isValidReportAnalysis(data.analysis, projectId) &&
    isValidGraphResponse(data.graph, projectId) &&
    isValidClusteringResponse(data.clustering, projectId, resolution) &&
    hasMatchingGraphClustering(data.graph, data.clustering) &&
    isValidMetricsResponse(data.metrics, projectId, resolution);
}

const CATEGORY_LABELS = {
  CLUSTER_CORE: "Noyau métier",
  CLUSTER_SATELLITE: "Satellite",
  SATELLITE: "Satellite",
  SHARED: "Partagée",
  TRANSVERSAL: "Transversale",
  ORPHAN: "Orpheline",
  ENTRY_POINT: "Point d'entrée",
};

function findModularity(clustering) {
  const values = [];
  for (const [key, value] of Object.entries(clustering)) {
    if (!/modularit/i.test(key)) continue;
    const fields = isRecord(value) ? Object.entries(value).map(([name, number]) => [`${key}.${name}`, number]) : [[key, value]];
    for (const [name, number] of fields) {
      if (Number.isFinite(number)) values.push({ name, value: number });
    }
  }
  return values;
}

export function buildReport(data) {
  const { analysis, graph, clustering, metrics } = data;
  const summary = getGraphSummary(graph, clustering);
  const decision = buildDecisionSupport(metrics);
  const categoryCounts = new Map();
  for (const placement of clustering.placements) {
    const label = CATEGORY_LABELS[placement.category] ?? placement.category;
    categoryCounts.set(label, (categoryCounts.get(label) ?? 0) + 1);
  }

  const measured = new Map(metrics.clusters.map((cluster) => [cluster.clusterId, cluster]));
  const placed = new Map(clustering.clusters.map((cluster) => [cluster.id, cluster]));
  const issues = [];
  if (analysis.classCount !== graph.nodeCount) {
    issues.push("Le nombre de classes de l'analyse diffère du nombre de nœuds du graphe.");
  }
  if (metrics.edges.totalEdges !== graph.edgeCount) {
    issues.push("Le nombre d'arêtes évaluées diffère de celui du graphe.");
  }
  if (metrics.clusterCount !== clustering.clusters.length ||
      metrics.clusters.some((cluster) => {
        const source = placed.get(cluster.clusterId);
        return !source ||
          source.coreClasses.length !== cluster.coreClassCount ||
          source.satellites.length !== cluster.satelliteCount;
      })) {
    issues.push("Les clusters ou leurs effectifs diffèrent entre la décomposition et l'évaluation.");
  }

  return {
    summary,
    decision,
    issues,
    categoryCounts: [...categoryCounts],
    modularity: findModularity(clustering),
    clusters: clustering.clusters.map((cluster) => ({
      id: cluster.id,
      name: cluster.suggestedName || cluster.id,
      coreCount: cluster.coreClasses.length,
      satelliteCount: cluster.satellites.length,
      cohesion: measured.get(cluster.id)?.cohesion ?? null,
      placements: clustering.placements.filter((placement) => placement.clusterId === cluster.id).map((placement) => ({
        id: placement.id,
        type: placement.type,
        category: CATEGORY_LABELS[placement.category] ?? placement.category,
      })),
    })),
    outside: clustering.placements.filter((placement) => !placement.clusterId).map((placement) => ({
      id: placement.id,
      type: placement.type,
      category: CATEGORY_LABELS[placement.category] ?? placement.category,
    })),
  };
}
