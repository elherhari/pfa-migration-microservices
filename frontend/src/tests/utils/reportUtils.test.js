import { describe, expect, it } from "vitest";
import { buildReport, isValidReportAnalysis, isValidReportResponse } from "../../utils/reportUtils";
import { createReportFixture } from "../fixtures/reportFixtures";

describe("Construction du rapport", () => {
  const fixture = createReportFixture();
  const id = fixture.analysis.projectId;

  it("accepte les quatre réponses du même projet", () => {
    expect(isValidReportResponse(fixture, id, 1)).toBe(true);
    const result = buildReport(fixture);
    expect(result.issues).toEqual([]);
    expect(result.summary.nodeCount).toBe(fixture.graph.nodeCount);
    expect(result.summary.edgeCount).toBe(fixture.graph.edgeCount);
    expect(result.clusters).toHaveLength(fixture.clustering.clusters.length);
    expect(result.categoryCounts.reduce((sum, [, count]) => sum + count, 0)).toBe(fixture.graph.nodeCount);
    expect(result.clusters.reduce((sum, cluster) => sum + cluster.placements.length, 0) + result.outside.length).toBe(fixture.graph.nodeCount);
  });

  it.each([null, undefined, [], {}, { projectId: "different" }])("rejette une analyse invalide", (data) => {
    expect(isValidReportAnalysis(data, id)).toBe(false);
  });

  it.each([{ classCount: -1 }, { dependencyCount: 1.5 }, { countByType: null }, { countByType: { SERVICE: -1 } }, { parseErrors: null }])("vérifie les champs de l'analyse", (patch) => {
    expect(isValidReportAnalysis({ ...fixture.analysis, ...patch }, id)).toBe(false);
  });

  it.each(["analysis", "graph", "clustering", "metrics"])("rejette un endpoint incomplet : %s", (key) => {
    expect(isValidReportResponse({ ...fixture, [key]: {} }, id, 1)).toBe(false);
  });

  it("rejette un projet différent et une résolution différente", () => {
    expect(isValidReportResponse(fixture, "12345678-1234-4abc-8def-123456789abc", 1)).toBe(false);
    expect(isValidReportResponse(fixture, id, 2)).toBe(false);
    expect(isValidReportResponse(null, id, 1)).toBe(false);
  });

  it("détecte des discordances entre les sources", () => {
    const data = createReportFixture();
    data.analysis.classCount += 1;
    data.metrics.edges.totalEdges += 1;
    data.metrics.clusterCount += 1;
    expect(buildReport(data).issues).toHaveLength(3);
  });

  it.each(["id", "coreClassCount", "satelliteCount"])("détecte un cluster différent : %s", (key) => {
    const data = createReportFixture();
    const cluster = data.metrics.clusters[0];
    if (key === "id") cluster.clusterId = "OTHER";
    else cluster[key] += 1;
    expect(buildReport(data).issues).toHaveLength(1);
  });

  it("lit les modularités numériques sans en inventer", () => {
    const data = createReportFixture();
    data.clustering.modularity = { initial: .5, final: .6, label: "Louvain" };
    data.clustering.modularityExample = .45;
    const values = buildReport(data).modularity;
    expect(values).toContainEqual({ name: "modularity.final", value: .6 });
    expect(values).toContainEqual({ name: "modularityExample", value: .45 });
    expect(values.every(({ value }) => Number.isFinite(value))).toBe(true);
  });

  it("gère les libellés nouveaux et les métriques non disponibles", () => {
    const data = createReportFixture();
    data.clustering.clusters[0].suggestedName = "";
    data.metrics.clusters[0].cohesion = null;
    const placement = data.clustering.placements[0];
    placement.category = "CUSTOM";
    expect(buildReport(data).clusters[0]).toMatchObject({ name: data.clustering.clusters[0].id, cohesion: null });
    expect(buildReport(data).categoryCounts).toContainEqual(["CUSTOM", 1]);
  });
});
