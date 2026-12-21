import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  renderHook,
  waitFor,
} from "@testing-library/react";

import {
  getGraph,
  getClustering,
} from "../../services/projectService";

import { useGraph } from "../../hooks/useGraph";

import {
  createGraphFixture,
} from "../fixtures/graphFixtures";

import {
  createClusteringResult,
  createEmptyClustering,
} from "../fixtures/clusteringFixtures";

vi.mock("../../services/projectService", () => ({
  getGraph: vi.fn(),
  getClustering: vi.fn(),
}));

describe("useGraph", () => {
  let clustering;
  let graph;
  let projectId;

  beforeEach(() => {
    vi.resetAllMocks();

    clustering = createClusteringResult();
    graph = createGraphFixture(clustering);
    projectId = graph.projectId;

    getGraph.mockResolvedValue(graph);
    getClustering.mockResolvedValue(clustering);
  });

  it("charge les deux ressources", async () => {
    const { result } = renderHook(
      () => useGraph(projectId)
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.data.graph).toEqual(graph);
    expect(result.current.data.clustering).toEqual(clustering);

    expect(getGraph).toHaveBeenCalledTimes(1);
    expect(getClustering).toHaveBeenCalledTimes(1);
  });

  it("transmet les signaux d'annulation", async () => {
    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getGraph).toHaveBeenCalledWith(
      projectId,
      { signal: expect.any(AbortSignal) }
    );

    expect(getClustering).toHaveBeenCalledWith(
      projectId,
      1,
      { signal: expect.any(AbortSignal) }
    );

    expect(getGraph.mock.calls[0][1].signal).toBe(
      getClustering.mock.calls[0][2].signal
    );
  });

  it("produit les éléments Cytoscape", async () => {
    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    expect(result.current.data.elements).toHaveLength(
      graph.nodeCount +
      graph.edgeCount +
      clustering.clusters.length
    );
  });

  it("gère le graphe vide", async () => {
    const empty = createEmptyClustering();

    getGraph.mockResolvedValue(createGraphFixture(empty));
    getClustering.mockResolvedValue(empty);

    const { result } = renderHook(
      () => useGraph(empty.projectId)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.data.elements).toEqual([]);
  });

  it.each([
    undefined,
    null,
    "",
    "invalid-id",
  ])("ignore un identifiant invalide", (id) => {
    const { result } = renderHook(() => useGraph(id));

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();

    expect(getGraph).not.toHaveBeenCalled();
    expect(getClustering).not.toHaveBeenCalled();
  });

  it.each([0, -1, Infinity, NaN, "1"])
    ("ignore une résolution invalide", (resolution) => {
      const { result } = renderHook(
        () => useGraph(projectId, resolution)
      );

      expect(result.current.loading).toBe(false);
      expect(getGraph).not.toHaveBeenCalled();
    });

  it("gère une erreur réseau", async () => {
    getGraph.mockRejectedValue(
      new Error("Erreur réseau")
    );

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe("Erreur réseau");
    expect(result.current.data).toBeNull();
  });

  it("gère une erreur de clustering", async () => {
    getClustering.mockRejectedValue(
      new Error("Clustering indisponible")
    );

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.error).toBe(
        "Clustering indisponible"
      );
    });
  });

  it("rejette une réponse de graphe invalide", async () => {
    getGraph.mockResolvedValue({});

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.data).toBeNull();
  });

  it("rejette une réponse de clustering invalide", async () => {
    getClustering.mockResolvedValue({});

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.data).toBeNull();
  });

  it("permet de relancer le chargement", async () => {
    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(getGraph).toHaveBeenCalledTimes(2);
      expect(result.current.loading).toBe(false);
    });
  });

  it("récupère après un échec", async () => {
    getGraph.mockRejectedValueOnce(
      new Error("Erreur temporaire")
    );

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.error).toBeNull();
      expect(result.current.data).not.toBeNull();
    });
  });

  it("annule les requêtes au démontage", () => {
    getGraph.mockReturnValue(new Promise(() => {}));
    getClustering.mockReturnValue(new Promise(() => {}));

    const { unmount } = renderHook(
      () => useGraph(projectId)
    );

    const signal = getGraph.mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it("annule une requête lors d'une actualisation", () => {
    getGraph.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(
      () => useGraph(projectId)
    );

    const firstSignal = getGraph.mock.calls[0][1].signal;

    act(() => {
      result.current.reload();
    });

    expect(firstSignal.aborted).toBe(true);
    expect(getGraph).toHaveBeenCalledTimes(2);
  });
});