import { createClusteringResult } from "./clusteringFixtures";
import { createGraphFixture } from "./graphFixtures";
import { createMetricsResult } from "./metricsFixtures";

export function createReportFixture(projectId = "abcdefab-1234-4abc-8def-123456789abc") {
  const clustering = createClusteringResult({ projectId });
  const graph = createGraphFixture(clustering);
  const countByType = {};
  for (const node of graph.nodes) countByType[node.type] = (countByType[node.type] ?? 0) + 1;
  const analysis = { projectId, classCount: graph.nodeCount, dependencyCount: graph.edgeCount, countByType, parseErrors: [] };
  const clusters = clustering.clusters.map((cluster) => ({
    clusterId: cluster.id,
    name: cluster.suggestedName || cluster.id,
    coreClassCount: cluster.coreClasses.length,
    satelliteCount: cluster.satellites.length,
    wInt: 3, wExt: 1, cohesion: .75,
  }));
  const metrics = createMetricsResult({
    projectId,
    clusterCount: clusters.length,
    coreClassCount: clusters.reduce((sum, cluster) => sum + cluster.coreClassCount, 0),
    clusters,
  });
  metrics.clusterGraph.links = [];
  metrics.clusterGraph.cyclicGroups = [];
  metrics.clusterGraph.clustersInCycle = 0;
  metrics.clusterGraph.clusterCount = clusters.length;
  metrics.edges.totalEdges = graph.edgeCount;
  return { analysis, graph, clustering, metrics };
}
