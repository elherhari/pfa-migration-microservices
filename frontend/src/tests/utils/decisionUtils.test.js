import { describe, expect, it } from "vitest";
import { buildDecisionSupport, VALIDATION_STEPS } from "../../utils/decisionUtils";
import { createMetricsResult } from "../fixtures/metricsFixtures";

describe("Règles d'aide à la décision", () => {
  it("propose C4 comme candidat d'étude pour le contrat réel", () => {
    const result = buildDecisionSupport(createMetricsResult());
    expect(result.assessable).toBe(true);
    expect(result.pilot.clusterId).toBe("C4");
    expect(result.pilot.cohesion).toBe(.675);
    expect(result.candidates.filter((c) => c.cyclic).map((c) => c.clusterId)).toEqual(["C1", "C2", "C3"]);
    expect(result.recommendations.map((r) => r.id)).toEqual(["cycles", "bridges", "coupling", "coherence", "outside"]);
    expect(result.strongestLink).toMatchObject({ from: "C1", to: "C3", weight: 18 });
  });

  it("compare uniquement les références avec des poids compatibles et un score valide", () => {
    const result = buildDecisionSupport(createMetricsResult());
    const [monolith, technical, random] = result.comparisons;
    expect(monolith).toMatchObject({ comparable: false, delta: null });
    expect(technical.delta).toBeCloseTo(20.46497, 4);
    expect(random.delta).toBeCloseTo(31.88136, 4);
    expect(technical.comparable).toBe(true);
    expect(random.comparable).toBe(true);
  });

  it.each(["degenerate", "null-score", "single-cluster", "empty-core"])("ne conseille pas de pilote si la partition est non évaluable : %s", (variant) => {
    const data = createMetricsResult();
    if (variant === "degenerate") data.score.degenerate = true;
    if (variant === "null-score") data.score.total = null;
    if (variant === "single-cluster") data.clusterCount = 1;
    if (variant === "empty-core") data.coreClassCount = 0;
    const result = buildDecisionSupport(data);
    expect(result.assessable).toBe(false);
    expect(result.pilot).toBeNull();
    expect(result.recommendations[0].id).toBe("partition");
    expect(result.comparisons.every((b) => b.delta === null)).toBe(true);
  });

  it("ne suggère aucun pilote lorsque tous les clusters sont cycliques", () => {
    const data = createMetricsResult();
    data.clusterGraph.cyclicGroups = [["C1", "C2", "C3", "C4"]];
    expect(buildDecisionSupport(data).pilot).toBeNull();
  });

  it("écarte les clusters sans cohésion, sans noyau, ou sans poids", () => {
    const data = createMetricsResult();
    data.clusterGraph.cyclicGroups = [];
    data.clusters[0].cohesion = null;
    data.clusters[1].coreClassCount = 0;
    data.clusters[2].wInt = 0;
    data.clusters[2].wExt = 0;
    const result = buildDecisionSupport(data);
    expect(result.pilot.clusterId).toBe("C4");
    expect(result.recommendations.some((r) => r.id === "unmeasured")).toBe(true);
  });

  it("départage par poids externe puis identifiant sans muter le contrat", () => {
    const data = createMetricsResult();
    data.clusterGraph.cyclicGroups = [];
    for (const c of data.clusters) { c.cohesion = .5; c.wExt = 25; }
    data.clusters[1].wExt = 5;
    data.clusters[2].wExt = 5;
    const snapshot = structuredClone(data);
    expect(buildDecisionSupport(data).pilot.clusterId).toBe("C2");
    expect(data).toEqual(snapshot);
  });

  it.each(["null", "inconsistent", "controllers", "entities", "complete"])("interprète la couverture fonctionnelle : %s", (variant) => {
    const data = createMetricsResult();
    const c = data.coherence;
    c.lowSample = false;
    c.value = 1;
    c.controllersInChains = c.controllerCount;
    c.entitiesInChains = c.entityCount;
    if (variant === "null") c.value = null;
    if (variant === "inconsistent") c.value = .5;
    if (variant === "controllers") c.controllersInChains -= 1;
    if (variant === "entities") c.entitiesInChains -= 1;
    expect(buildDecisionSupport(data).recommendations.some((r) => r.id === "coherence")).toBe(variant !== "complete");
  });

  it.each(["shared", "transversal", "satellite", "none"])("identifie les éléments hors noyau : %s", (variant) => {
    const data = createMetricsResult();
    data.outside.shared.classCount = variant === "shared" ? 1 : 0;
    data.outside.transversal.classCount = variant === "transversal" ? 1 : 0;
    data.outside.satelliteCrossCluster.edgeCount = variant === "satellite" ? 1 : 0;
    expect(buildDecisionSupport(data).recommendations.some((r) => r.id === "outside")).toBe(variant !== "none");
  });

  it("laisse les références inconnues lisibles et exclut les références non comparables", () => {
    const data = createMetricsResult();
    data.baselines = [
      { name: "CUSTOM", comparableWeights: true, degenerate: true, score: 15 },
      { name: "OTHER", comparableWeights: true, degenerate: false, score: null },
      { name: "THIRD", comparableWeights: false, degenerate: false, score: 10 },
    ];
    expect(buildDecisionSupport(data).comparisons).toEqual([
      { name: "CUSTOM", label: "CUSTOM", comparable: false, score: 15, delta: null },
      { name: "OTHER", label: "OTHER", comparable: false, score: null, delta: null },
      { name: "THIRD", label: "THIRD", comparable: false, score: 10, delta: null },
    ]);
  });

  it("n'invente pas de recommandations en l'absence de signaux", () => {
    const data = createMetricsResult();
    data.clusterGraph.links = [];
    data.clusterGraph.cyclicGroups = [];
    data.clusterGraph.clustersInCycle = 0;
    data.bridges.candidateCount = 0;
    data.bridges.bridges = [];
    data.coupling.crossEdges = 0;
    data.coherence.lowSample = false;
    data.coherence.value = 1;
    data.coherence.controllersInChains = data.coherence.controllerCount;
    data.coherence.entitiesInChains = data.coherence.entityCount;
    data.outside.shared.classCount = 0;
    data.outside.transversal.classCount = 0;
    data.outside.satelliteCrossCluster.edgeCount = 0;
    const result = buildDecisionSupport(data);
    expect(result.recommendations).toEqual([]);
    expect(result.strongestLink).toBeNull();
  });

  it("propose un plan avec des identifiants stables et distincts", () => {
    expect(VALIDATION_STEPS).toHaveLength(5);
    expect(new Set(VALIDATION_STEPS.map((s) => s.id)).size).toBe(5);
  });
});
