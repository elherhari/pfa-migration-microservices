import {
  describe,
  it,
  expect,
} from "vitest";

import {
  buildGraphElements,
  getGraphSummary,
  getGraphNodeId,
  getGraphClusterId,
  getGraphEdgeId,
  getGraphEdgeType,
  getGraphNodeColor,
  GRAPH_EDGE_TYPES,
} from "../../utils/graphUtils";

import {
  createGraphFixture,
} from "../fixtures/graphFixtures";

import {
  createClusteringResult,
  createEmptyClustering,
  createLargeClustering,
} from "../fixtures/clusteringFixtures";

describe("graphUtils", () => {
  it.each([
    createClusteringResult,
    createEmptyClustering,
    createLargeClustering,
  ])("construit tous les éléments", (factory) => {
    const clustering = factory();
    const graph = createGraphFixture(clustering);

    const elements = buildGraphElements(graph, clustering);

    expect(elements).toHaveLength(
      graph.nodeCount +
      graph.edgeCount +
      clustering.clusters.length
    );

    expect(
      new Set(elements.map((element) => element.data.id)).size
    ).toBe(elements.length);
  });

  it("préserve les données originales", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);
    const before = JSON.stringify({ graph, clustering });

    buildGraphElements(graph, clustering);

    expect(
      JSON.stringify({ graph, clustering })
    ).toBe(before);
  });

  it("associe les classes aux clusters", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);

    const elements = buildGraphElements(graph, clustering);

    for (const placement of clustering.placements) {
      const element = elements.find(
        (item) =>
          item.data.id === getGraphNodeId(placement.id)
      );

      if (placement.clusterId) {
        expect(element.data.parent).toBe(
          getGraphClusterId(placement.clusterId)
        );
      } else {
        expect(element.data.parent).toBeUndefined();
      }
    }
  });

  it("préserve les directions et les poids", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);
    const elements = buildGraphElements(graph, clustering);

    for (const edge of graph.edges) {
      const element = elements.find(
        (item) => item.data.id ===
          getGraphEdgeId(edge.source, edge.target)
      );

      expect(element.data.source).toBe(
        getGraphNodeId(edge.source)
      );

      expect(element.data.target).toBe(
        getGraphNodeId(edge.target)
      );

      expect(element.data.weight).toBe(edge.weight);
      expect(element.data.kinds).toEqual(edge.kinds);
    }
  });

  it("identifie les nœuds isolés et cycliques", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);
    const elements = buildGraphElements(graph, clustering);

    const classes = elements.filter(
      (element) => element.classes.includes("java-class")
    );

    expect(
      classes.filter((element) => element.data.isIsolated)
    ).toHaveLength(graph.isolatedNodes.length);

    expect(
      classes.filter((element) => element.data.isCyclic)
    ).toHaveLength(graph.cyclicGroups.flat().length);
  });

  it("distingue les trois catégories de dépendances", () => {
    expect(
      getGraphEdgeType(
        { clusterId: "C1" },
        { clusterId: "C1" }
      )
    ).toBe(GRAPH_EDGE_TYPES.INTERNAL);

    expect(
      getGraphEdgeType(
        { clusterId: "C1" },
        { clusterId: "C2" }
      )
    ).toBe(GRAPH_EDGE_TYPES.INTER_CLUSTER);

    expect(
      getGraphEdgeType(
        { clusterId: null },
        { clusterId: "C1" }
      )
    ).toBe(GRAPH_EDGE_TYPES.OUTSIDE);
  });

  it("retourne une couleur pour chaque catégorie", () => {
    for (const placement of createClusteringResult().placements) {
      expect(getGraphNodeColor(placement)).toMatch(
        /^#[0-9a-f]{6}$/i
      );
    }
  });

  it("calcule un résumé cohérent", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);

    const summary = getGraphSummary(graph, clustering);

    expect(summary.nodeCount).toBe(graph.nodeCount);
    expect(summary.edgeCount).toBe(graph.edgeCount);

    expect(summary.clusterCount).toBe(
      clustering.clusters.length
    );

    expect(
      summary.internalEdgeCount +
      summary.interClusterEdgeCount +
      summary.outsideEdgeCount
    ).toBe(graph.edgeCount);
  });

  it("gère le graphe vide", () => {
    const clustering = createEmptyClustering();
    const graph = createGraphFixture(clustering);

    expect(
      buildGraphElements(graph, clustering)
    ).toEqual([]);

    expect(
      getGraphSummary(graph, clustering).nodeCount
    ).toBe(0);
  });
});