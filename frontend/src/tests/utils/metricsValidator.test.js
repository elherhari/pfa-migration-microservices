import { describe, it, expect } from "vitest";
import { createMetricsResult } from "../fixtures/metricsFixtures";
import { isValidMetricsResponse } from "../../utils/metricsValidator";
import { formatNumber, formatRatio, shortName, getWarnings } from "../../utils/metricsUtils";

describe("Contrat des métriques", () => {
  const valid = (data) => isValidMetricsResponse(data, "12345678-1234-4abc-8def-123456789abc", 1);
  it("accepte le contrat réel", () => expect(valid(createMetricsResult())).toBe(true));
  it.each([null, undefined, {}, [], 4])("rejette une réponse invalide", (v) => expect(valid(v)).toBe(false));
  it.each([
    { projectId: "other" }, { resolution: 2 }, { clusterCount: -1 },
    { clusterCount: 5 }, { coreClassCount: 28 }, { baselines: null },
    { warnings: [5] }, { assumptions: null }, { clusters: [] },
    { coupling: { totalEdges: 1, crossEdges: 2, value: .5, warnings: [] } },
  ])("rejette les champs invalides", (patch) => expect(valid(createMetricsResult(patch))).toBe(false));
  it("accepte les scores non applicables", () => {
    const data = createMetricsResult();
    data.score.total = null;
    data.score.degenerate = true;
    data.score.criteria[0].value = null;
    data.score.criteria[0].applicable = false;
    expect(valid(data)).toBe(true);
  });
  it("rejette les scores hors bornes", () => {
    const data = createMetricsResult();
    data.score.total = 101;
    expect(valid(data)).toBe(false);
    data.score.total = 50;
    data.score.criteria[0].value = 1.1;
    expect(valid(data)).toBe(false);
  });
  it("rejette un lien incohérent", () => {
    const data = createMetricsResult();
    data.clusterGraph.links[0].to = "unknown";
    expect(valid(data)).toBe(false);
    data.clusterGraph.links[0].to = data.clusterGraph.links[0].from;
    expect(valid(data)).toBe(false);
  });
  it("formate les valeurs et distingue zéro de N/A", () => {
    expect(formatNumber(43.78367)).toBe("43,78");
    expect(formatNumber(null)).toBe("N/A");
    expect(formatRatio(null)).toBe("N/A");
    expect(formatRatio(0)).toMatch(/^0\s*%$/);
    expect(formatRatio(.64)).toMatch(/^64\s*%$/);
    expect(shortName("com.example.Demo")).toBe("Demo");
  });
  it("déduplique les avertissements", () => {
    const data = createMetricsResult({ warnings: ["A"] });
    data.score.warnings = ["A", "B"];
    data.coherence.warnings = [];
    expect(getWarnings(data)).toEqual(["A", "B"]);
  });
});
it("déduplique les avertissements du backend réel", () => {
  const data = createMetricsResult();

  expect(getWarnings(data)).toHaveLength(2);
});