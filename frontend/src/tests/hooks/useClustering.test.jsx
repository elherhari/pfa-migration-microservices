
import {
  describe,
  expect,
  it,
  vi,
  beforeEach,
} from "vitest";

import {
  act,
  renderHook,
  waitFor,
} from "@testing-library/react";

import { StrictMode } from "react";

import { useClustering } from "../../hooks/useClustering";

import { getClustering } from "../../services/projectService";

import { ApiError } from "../../services/apiErrors";

import {
  INVALID_CLUSTERING_RESPONSE_MESSAGE,
} from "../../utils/clusteringValidator";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createRefinedClustering,
  createLargeClustering,
} from "../fixtures/clusteringFixtures";

vi.mock("../../services/projectService", () => ({
  getClustering: vi.fn(),
}));

const mockedGetClustering = vi.mocked(getClustering);

const INVALID_PROJECT_MESSAGE =
  "L'identifiant du projet est invalide.";

const INVALID_RESOLUTION_MESSAGE =
  "La résolution doit être un nombre fini strictement positif.";

const CANCELLED_MESSAGE =
  "La requête de décomposition a été annulée. Veuillez réessayer.";

const DEFAULT_ERROR_MESSAGE =
  "Impossible de charger la décomposition du projet.";

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function createHookProps(overrides = {}) {
  return {
    projectId: PROJECT_ID,
    resolution: 1,
    ...overrides,
  };
}

function renderClusteringHook(props = createHookProps()) {
  return renderHook(
    ({ projectId, resolution }) =>
      useClustering(projectId, resolution),
    { initialProps: props }
  );
}

async function waitForCompletion(result) {
  await waitFor(() => {
    expect(result.current.loading).toBe(false);
  });
}

beforeEach(() => {
  mockedGetClustering.mockReset();
});

// ==================================================
// 1. INITIAL LOADING
// ==================================================

describe("useClustering initial loading", () => {
  it("starts in a loading state", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { result } = renderClusteringHook();

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.reload).toBeTypeOf("function");
  });

  it("calls the service with the expected arguments", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    renderClusteringHook();

    expect(mockedGetClustering).toHaveBeenCalledTimes(1);

    expect(mockedGetClustering).toHaveBeenCalledWith(
      PROJECT_ID,
      1,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("uses resolution 1 by default", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result } = renderHook(() =>
      useClustering(PROJECT_ID)
    );

    await waitForCompletion(result);

    expect(mockedGetClustering).toHaveBeenCalledWith(
      PROJECT_ID,
      1,
      expect.any(Object)
    );

    expect(result.current.error).toBeNull();
  });

  it("uses a custom positive resolution", async () => {
    const response = createClusteringResult({
      resolution: 1.5,
    });

    mockedGetClustering.mockResolvedValue(response);

    const { result } = renderClusteringHook(
      createHookProps({ resolution: 1.5 })
    );

    await waitForCompletion(result);

    expect(mockedGetClustering).toHaveBeenCalledWith(
      PROJECT_ID,
      1.5,
      expect.any(Object)
    );

    expect(result.current.data).toEqual(response);
  });
});

// ==================================================
// 2. SUCCESSFUL RESPONSES
// ==================================================

describe("useClustering successful responses", () => {
  it.each([
    ["standard", createClusteringResult],
    ["empty", createEmptyClustering],
    ["without CORE", createNoCoreClustering],
    ["single cluster", createSingleClusterClustering],
    ["refined", createRefinedClustering],
    ["large", createLargeClustering],
  ])("accepts the %s response", async (_, factory) => {
    const response = factory();

    mockedGetClustering.mockResolvedValue(response);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.data).toEqual(response);
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it("preserves the original response", async () => {
    const response = createLargeClustering();
    const original = structuredClone(response);

    mockedGetClustering.mockResolvedValue(response);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(response).toEqual(original);
    expect(result.current.data).toBe(response);
  });

  it("preserves negative modularity", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult({
        modularityLouvain: -0.2,
        modularityFinal: -0.1,
      })
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.data.modularityFinal).toBe(-0.1);
    expect(result.current.error).toBeNull();
  });
});

// ==================================================
// 3. INVALID PROJECT IDENTIFIERS
// ==================================================

describe("useClustering invalid project IDs", () => {
  it.each([
    null,
    undefined,
    "",
    "invalid-project",
    "123",
    42,
    {},
    false,
  ])("rejects invalid project ID %s", (projectId) => {
    const { result } = renderClusteringHook(
      createHookProps({ projectId })
    );

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_PROJECT_MESSAGE
    );

    expect(mockedGetClustering).not.toHaveBeenCalled();
  });

  it("prioritizes an invalid project identifier", () => {
    const { result } = renderClusteringHook(
      createHookProps({
        projectId: "invalid",
        resolution: -1,
      })
    );

    expect(result.current.error).toBe(
      INVALID_PROJECT_MESSAGE
    );

    expect(mockedGetClustering).not.toHaveBeenCalled();
  });
});

// ==================================================
// 4. INVALID RESOLUTIONS
// ==================================================

describe("useClustering invalid resolutions", () => {
  it.each([
    0,
    -1,
    -0.5,
    NaN,
    Infinity,
    -Infinity,
    null,
    "1",
    "",
    true,
    {},
  ])("rejects invalid resolution %s", (resolution) => {
    const { result } = renderClusteringHook(
      createHookProps({ resolution })
    );

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_RESOLUTION_MESSAGE
    );

    expect(mockedGetClustering).not.toHaveBeenCalled();
  });

  it.each([0.1, 0.5, 1, 1.5, 2, 10])(
    "accepts positive resolution %s",
    async (resolution) => {
      mockedGetClustering.mockResolvedValue(
        createClusteringResult({ resolution })
      );

      const { result } = renderClusteringHook(
        createHookProps({ resolution })
      );

      await waitForCompletion(result);

      expect(result.current.error).toBeNull();
      expect(result.current.data.resolution).toBe(resolution);
    }
  );
});

// ==================================================
// 5. INVALID BACKEND RESPONSES
// ==================================================

describe("useClustering invalid backend responses", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["empty object", {}],
    ["array", []],
    ["string", "invalid"],
    ["number", 42],
  ])("rejects a %s response", async (_, response) => {
    mockedGetClustering.mockResolvedValue(response);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_CLUSTERING_RESPONSE_MESSAGE
    );
  });

  it.each([
    ["wrong project", {
      projectId: SECOND_PROJECT_ID,
    }],
    ["wrong resolution", {
      resolution: 2,
    }],
    ["wrong node count", {
      nodeCount: 999,
    }],
    ["missing clusters", {
      clusters: null,
    }],
    ["invalid modularity", {
      modularityFinal: NaN,
    }],
    ["missing placements", {
      placements: [],
    }],
  ])("rejects %s", async (_, overrides) => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult(overrides)
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_CLUSTERING_RESPONSE_MESSAGE
    );
  });
});

// ==================================================
// 6. REQUEST ERRORS
// ==================================================

describe("useClustering request errors", () => {
  it.each([
    [400, "Paramètres invalides."],
    [401, "Authentification requise."],
    [403, "Accès refusé."],
    [404, "Projet introuvable."],
    [409, "Conflit de données."],
    [429, "Trop de requêtes."],
    [500, "Erreur interne du serveur."],
    [503, "Service indisponible."],
  ])("handles HTTP %s", async (status, message) => {
    mockedGetClustering.mockRejectedValue(
      new ApiError(message, {
        status,
        code: `HTTP_${status}`,
      })
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe(message);
    expect(result.current.data).toBeNull();
  });

  it.each([
    ["NETWORK_ERROR", "Connexion impossible."],
    ["TIMEOUT", "Délai de réponse dépassé."],
  ])("handles %s", async (code, message) => {
    mockedGetClustering.mockRejectedValue(
      new ApiError(message, { code })
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe(message);
    expect(result.current.data).toBeNull();
  });

  it("handles a regular JavaScript error", async () => {
    mockedGetClustering.mockRejectedValue(
      new Error("Unexpected error")
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe("Unexpected error");
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["empty object", {}],
    ["empty message", new Error("")],
  ])("uses a fallback for %s", async (_, error) => {
    mockedGetClustering.mockRejectedValue(error);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe(
      DEFAULT_ERROR_MESSAGE
    );
  });

  it("handles cancellation of an active request", async () => {
    mockedGetClustering.mockRejectedValue(
      new ApiError("Cancelled", {
        code: "REQUEST_CANCELLED",
        cancelled: true,
      })
    );

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe(CANCELLED_MESSAGE);
    expect(result.current.data).toBeNull();
  });
});

// ==================================================
// 7. RELOAD
// ==================================================

describe("useClustering reload", () => {
  it("reloads after a successful request", async () => {
    const first = createClusteringResult();
    const second = createRefinedClustering();

    mockedGetClustering
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.data).toEqual(first);

    act(() => {
      result.current.reload();
    });

    await waitForCompletion(result);

    expect(result.current.data).toEqual(second);
    expect(mockedGetClustering).toHaveBeenCalledTimes(2);
  });

  it("clears old data while reloading", async () => {
    const pending = deferred();

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockReturnValueOnce(pending.promise);

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    act(() => {
      result.current.reload();
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      pending.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(false);
  });

  it("recovers after an HTTP error", async () => {
    mockedGetClustering
      .mockRejectedValueOnce(new Error("Server error"))
      .mockResolvedValueOnce(createClusteringResult());

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe("Server error");

    act(() => {
      result.current.reload();
    });

    await waitForCompletion(result);

    expect(result.current.error).toBeNull();
    expect(result.current.data).not.toBeNull();
  });

  it("recovers after an invalid response", async () => {
    mockedGetClustering
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce(createClusteringResult());

    const { result } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe(
      INVALID_CLUSTERING_RESPONSE_MESSAGE
    );

    act(() => {
      result.current.reload();
    });

    await waitForCompletion(result);

    expect(result.current.error).toBeNull();
    expect(result.current.data).not.toBeNull();
  });

  it("does not reload an invalid project", () => {
    const { result } = renderClusteringHook(
      createHookProps({ projectId: "invalid" })
    );

    act(() => {
      result.current.reload();
    });

    expect(mockedGetClustering).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it("does not reload an invalid resolution", () => {
    const { result } = renderClusteringHook(
      createHookProps({ resolution: 0 })
    );

    act(() => {
      result.current.reload();
    });

    expect(mockedGetClustering).not.toHaveBeenCalled();
  });
});

// ==================================================
// 8. PROJECT CHANGES
// ==================================================

describe("useClustering project changes", () => {
  it("loads a different project", async () => {
    const second = createClusteringResult({
      projectId: SECOND_PROJECT_ID,
    });

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockResolvedValueOnce(second);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(
      createHookProps({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await waitForCompletion(result);

    expect(result.current.data).toEqual(second);
    expect(result.current.error).toBeNull();

    expect(mockedGetClustering).toHaveBeenLastCalledWith(
      SECOND_PROJECT_ID,
      1,
      expect.any(Object)
    );
  });

  it("clears data when the project becomes invalid", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(
      createHookProps({ projectId: "invalid" })
    );

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);

    expect(result.current.error).toBe(
      INVALID_PROJECT_MESSAGE
    );
  });

  it("starts loading when an invalid project becomes valid", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook(
      createHookProps({ projectId: "invalid" })
    );

    expect(mockedGetClustering).not.toHaveBeenCalled();

    rerender(createHookProps());

    await waitForCompletion(result);

    expect(result.current.data).not.toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("does not request again for unchanged parameters", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(createHookProps());

    expect(mockedGetClustering).toHaveBeenCalledTimes(1);
  });
});

// ==================================================
// 9. RESOLUTION CHANGES
// ==================================================

describe("useClustering resolution changes", () => {
  it("loads a new decomposition when resolution changes", async () => {
    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockResolvedValueOnce(
        createClusteringResult({ resolution: 2 })
      );

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(createHookProps({ resolution: 2 }));

    await waitForCompletion(result);

    expect(result.current.data.resolution).toBe(2);

    expect(mockedGetClustering).toHaveBeenLastCalledWith(
      PROJECT_ID,
      2,
      expect.any(Object)
    );
  });

  it("clears data when resolution becomes invalid", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(createHookProps({ resolution: 0 }));

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);

    expect(result.current.error).toBe(
      INVALID_RESOLUTION_MESSAGE
    );
  });

  it("recovers when resolution becomes valid", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook(
      createHookProps({ resolution: -1 })
    );

    rerender(createHookProps({ resolution: 1 }));

    await waitForCompletion(result);

    expect(result.current.error).toBeNull();
    expect(result.current.data).not.toBeNull();
  });
});

// ==================================================
// 10. CONCURRENT REQUESTS
// ==================================================

describe("useClustering concurrent requests", () => {
  it("aborts the previous request when project changes", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { rerender } = renderClusteringHook();

    const firstSignal =
      mockedGetClustering.mock.calls[0][2].signal;

    expect(firstSignal.aborted).toBe(false);

    rerender(
      createHookProps({
        projectId: SECOND_PROJECT_ID,
      })
    );

    expect(firstSignal.aborted).toBe(true);
    expect(mockedGetClustering).toHaveBeenCalledTimes(2);
  });

  it("ignores a stale successful project response", async () => {
    const first = deferred();
    const second = deferred();

    mockedGetClustering
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderClusteringHook();

    rerender(
      createHookProps({
        projectId: SECOND_PROJECT_ID,
      })
    );

    const latest = createClusteringResult({
      projectId: SECOND_PROJECT_ID,
    });

    await act(async () => {
      second.resolve(latest);
    });

    await act(async () => {
      first.resolve(createClusteringResult());
    });

    expect(result.current.data).toEqual(latest);
    expect(result.current.error).toBeNull();
  });

  it("ignores a stale rejected request", async () => {
    const first = deferred();
    const second = deferred();

    mockedGetClustering
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderClusteringHook();

    rerender(
      createHookProps({
        projectId: SECOND_PROJECT_ID,
      })
    );

    const latest = createClusteringResult({
      projectId: SECOND_PROJECT_ID,
    });

    await act(async () => {
      second.resolve(latest);
    });

    await act(async () => {
      first.reject(new Error("Old request failed"));
    });

    expect(result.current.data).toEqual(latest);
    expect(result.current.error).toBeNull();
  });

  it("ignores an obsolete resolution response", async () => {
    const first = deferred();
    const second = deferred();

    mockedGetClustering
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderClusteringHook();

    rerender(createHookProps({ resolution: 2 }));

    await act(async () => {
      second.resolve(
        createClusteringResult({ resolution: 2 })
      );
    });

    await act(async () => {
      first.resolve(createClusteringResult());
    });

    expect(result.current.data.resolution).toBe(2);
    expect(result.current.error).toBeNull();
  });

  it("ignores an obsolete response after reload", async () => {
    const first = deferred();
    const second = deferred();

    mockedGetClustering
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderClusteringHook();

    act(() => {
      result.current.reload();
    });

    const latest = createRefinedClustering();

    await act(async () => {
      second.resolve(latest);
    });

    await act(async () => {
      first.resolve(createClusteringResult());
    });

    expect(result.current.data).toEqual(latest);
  });

  it("keeps loading when an obsolete request resolves first", async () => {
    const first = deferred();
    const second = deferred();

    mockedGetClustering
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderClusteringHook();

    rerender(createHookProps({ resolution: 2 }));

    await act(async () => {
      first.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      second.resolve(
        createClusteringResult({ resolution: 2 })
      );
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data.resolution).toBe(2);
  });
});

// ==================================================
// 11. CLEANUP AND CANCELLATION
// ==================================================

describe("useClustering cleanup", () => {
  it("aborts an active request on unmount", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { unmount } = renderClusteringHook();

    const signal =
      mockedGetClustering.mock.calls[0][2].signal;

    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it("aborts a request when resolution changes", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { rerender } = renderClusteringHook();

    const signal =
      mockedGetClustering.mock.calls[0][2].signal;

    rerender(createHookProps({ resolution: 2 }));

    expect(signal.aborted).toBe(true);
  });

  it("aborts a request when reloading", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { result } = renderClusteringHook();

    const signal =
      mockedGetClustering.mock.calls[0][2].signal;

    act(() => {
      result.current.reload();
    });

    expect(signal.aborted).toBe(true);
    expect(mockedGetClustering).toHaveBeenCalledTimes(2);
  });

  it("aborts when parameters become invalid", () => {
    mockedGetClustering.mockReturnValue(
      deferred().promise
    );

    const { rerender } = renderClusteringHook();

    const signal =
      mockedGetClustering.mock.calls[0][2].signal;

    rerender(createHookProps({ resolution: 0 }));

    expect(signal.aborted).toBe(true);
    expect(mockedGetClustering).toHaveBeenCalledTimes(1);
  });

  it("ignores a response received after unmount", async () => {
    const pending = deferred();

    mockedGetClustering.mockReturnValue(pending.promise);

    const { unmount } = renderClusteringHook();

    unmount();

    await act(async () => {
      pending.resolve(createClusteringResult());
    });

    expect(
      mockedGetClustering.mock.calls[0][2].signal.aborted
    ).toBe(true);
  });

  it("ignores a rejection received after unmount", async () => {
    const pending = deferred();

    mockedGetClustering.mockReturnValue(pending.promise);

    const { unmount } = renderClusteringHook();

    unmount();

    await act(async () => {
      pending.reject(new Error("Aborted request"));
    });

    expect(
      mockedGetClustering.mock.calls[0][2].signal.aborted
    ).toBe(true);
  });
});

// ==================================================
// 12. REACT STRICT MODE
// ==================================================

describe("useClustering StrictMode compatibility", () => {
  it("loads valid data under StrictMode", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result } = renderHook(
      () => useClustering(PROJECT_ID),
      { wrapper: StrictMode }
    );

    await waitForCompletion(result);

    expect(result.current.data).not.toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("cleans up the first StrictMode effect", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result } = renderHook(
      () => useClustering(PROJECT_ID),
      { wrapper: StrictMode }
    );

    await waitForCompletion(result);

    expect(mockedGetClustering).toHaveBeenCalledTimes(2);

    const firstSignal =
      mockedGetClustering.mock.calls[0][2].signal;

    const secondSignal =
      mockedGetClustering.mock.calls[1][2].signal;

    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);
  });
});

// ==================================================
// 13. RETURNING TO PREVIOUS PARAMETERS
// ==================================================

describe("useClustering returning to previous parameters", () => {
  it("starts a fresh loading state when returning to a previous resolution", async () => {
    const second = deferred();
    const third = deferred();

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(createHookProps({ resolution: 2 }));

    expect(result.current.loading).toBe(true);

    rerender(createHookProps({ resolution: 1 }));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();

    await act(async () => {
      third.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data.resolution).toBe(1);
  });
});

describe("useClustering request identity regressions", () => {
  it("starts fresh loading when returning to a previous project", async () => {
    const second = deferred();
    const third = deferred();

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(
      createHookProps({
        projectId: SECOND_PROJECT_ID,
      })
    );

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();

    rerender(createHookProps());

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    expect(
      mockedGetClustering.mock.calls[1][2].signal.aborted
    ).toBe(true);

    const latest = createRefinedClustering();

    await act(async () => {
      third.resolve(latest);
    });

    await act(async () => {
      second.resolve(
        createClusteringResult({
          projectId: SECOND_PROJECT_ID,
        })
      );
    });

    expect(result.current.data).toEqual(latest);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("starts fresh loading after an invalid resolution", async () => {
    const pending = deferred();

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockReturnValueOnce(pending.promise);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(createHookProps({ resolution: 0 }));

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_RESOLUTION_MESSAGE
    );

    rerender(createHookProps({ resolution: 1 }));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      pending.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).not.toBeNull();
  });

  it("starts fresh loading after an invalid project ID", async () => {
    const pending = deferred();

    mockedGetClustering
      .mockResolvedValueOnce(createClusteringResult())
      .mockReturnValueOnce(pending.promise);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(
      createHookProps({
        projectId: "invalid",
      })
    );

    expect(result.current.data).toBeNull();

    expect(result.current.error).toBe(
      INVALID_PROJECT_MESSAGE
    );

    rerender(createHookProps());

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    await act(async () => {
      pending.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).not.toBeNull();
  });

  it("does not reload when only UUID casing changes", async () => {
    mockedGetClustering.mockResolvedValue(
      createClusteringResult()
    );

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    rerender(
      createHookProps({
        projectId: PROJECT_ID.toUpperCase(),
      })
    );

    expect(mockedGetClustering).toHaveBeenCalledTimes(1);
    expect(result.current.loading).toBe(false);
    expect(result.current.data).not.toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("does not reuse an old error when returning to previous parameters", async () => {
    const second = deferred();
    const third = deferred();

    mockedGetClustering
      .mockRejectedValueOnce(new Error("Old error"))
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise);

    const { result, rerender } = renderClusteringHook();

    await waitForCompletion(result);

    expect(result.current.error).toBe("Old error");

    rerender(createHookProps({ resolution: 2 }));

    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();

    rerender(createHookProps({ resolution: 1 }));

    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
    expect(result.current.data).toBeNull();

    await act(async () => {
      third.resolve(createClusteringResult());
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.data).not.toBeNull();
  });
});
