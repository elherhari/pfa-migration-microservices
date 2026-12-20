import {
  describe,
  it,
  expect,
} from "vitest";

import {
  isValidGraphResponse,
  hasMatchingGraphClustering,
} from "../../utils/graphValidator";

import {
  createGraphFixture,
} from "../fixtures/graphFixtures";

import {
  createClusteringResult,
  createEmptyClustering,
  createLargeClustering,
} from "../fixtures/clusteringFixtures";

describe("graphValidator", () => {
  it.each([
    createClusteringResult,
    createEmptyClustering,
    createLargeClustering,
  ])("accepte une fixture valide", (factory) => {
    const clustering = factory();
    const graph = createGraphFixture(clustering);

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(true);

    expect(
      hasMatchingGraphClustering(graph, clustering)
    ).toBe(true);
  });

  it.each([
    null,
    undefined,
    [],
    "",
    123,
    {},
  ])("rejette une réponse invalide", (value) => {
    const graph = createGraphFixture();

    expect(
      isValidGraphResponse(value, graph.projectId)
    ).toBe(false);
  });

  it.each([
    ["projectId", "invalid"],
    ["nodeCount", -1],
    ["nodeCount", 999],
    ["edgeCount", 999],
    ["edgeCount", 1.5],
    ["weaklyConnectedComponents", 999],
    ["nodes", null],
    ["edges", null],
    ["isolatedNodes", null],
    ["cyclicGroups", null],
  ])("rejette le champ invalide %s", (field, value) => {
    const graph = createGraphFixture();
    const expectedId = graph.projectId;

    graph[field] = value;

    expect(
      isValidGraphResponse(graph, expectedId)
    ).toBe(false);
  });

  it("rejette un projet différent", () => {
    const graph = createGraphFixture();

    expect(
      isValidGraphResponse(
        graph,
        "87654321-4321-4def-8abc-987654321abc"
      )
    ).toBe(false);
  });

  it.each([
    ["id", ""],
    ["label", ""],
    ["packageName", null],
    ["type", ""],
    ["inDegree", -1],
    ["outDegree", 200],
    ["weightedIn", -1],
    ["weightedOut", NaN],
    ["weightedOut", 200],
  ])("rejette un nœud invalide : %s", (field, value) => {
    const graph = createGraphFixture();

    graph.nodes[0][field] = value;

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette les identifiants dupliqués", () => {
    const graph = createGraphFixture();

    graph.nodes[1].id = graph.nodes[0].id;

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it.each([
    ["source", "unknown"],
    ["target", "unknown"],
    ["weight", 0],
    ["weight", -1],
    ["weight", Infinity],
    ["weight", 999],
    ["kinds", {}],
    ["kinds", null],
    ["kinds", { FIELD: 0 }],
    ["kinds", { FIELD: -1 }],
    ["kinds", { FIELD: 1.5 }],
  ])("rejette une arête invalide : %s", (field, value) => {
    const graph = createGraphFixture();

    graph.edges[0][field] = value;

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette une boucle sur la même classe", () => {
    const graph = createGraphFixture();

    graph.edges[0].target = graph.edges[0].source;

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette une arête dupliquée", () => {
    const graph = createGraphFixture();

    graph.edges.push({ ...graph.edges[0] });
    graph.edgeCount++;

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette une liste incorrecte de nœuds isolés", () => {
    const graph = createGraphFixture();

    graph.isolatedNodes.push(graph.nodes[0].id);

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette des groupes cycliques incorrects", () => {
    const graph = createGraphFixture();

    graph.cyclicGroups = [["unknown", graph.nodes[0].id]];

    expect(
      isValidGraphResponse(graph, graph.projectId)
    ).toBe(false);
  });

  it("rejette des placements incohérents", () => {
    const clustering = createClusteringResult();
    const graph = createGraphFixture(clustering);

    clustering.placements[0].label = "Incorrect";

    expect(
      hasMatchingGraphClustering(graph, clustering)
    ).toBe(false);
  });
});