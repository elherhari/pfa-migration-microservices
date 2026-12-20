import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import {
  renderHook,
  act,
  waitFor,
} from "@testing-library/react";

import useAnalysis from "../../hooks/useAnalysis";

import {
  getAnalysis,
} from "../../services/projectService";

import {
  ApiError,
} from "../../services/apiErrors";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  INVALID_PROJECT_ID,
  createAnalysisResult,
  createEmptyAnalysis,
  createPartialAnalysis,
  createLargeAnalysis,
  createDeferred,
} from "../fixtures/analysisFixtures";

vi.mock(
  "../../services/projectService",
  async (importOriginal) => {
    const actual = await importOriginal();

    return {
      ...actual,
      getAnalysis: vi.fn(),
    };
  }
);

beforeEach(() => {
  vi.mocked(getAnalysis).mockReset();

  vi.mocked(getAnalysis).mockResolvedValue(
    createAnalysisResult()
  );
});

describe("useAnalysis - initialisation", () => {
  it("commence avec un état de chargement", () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("expose une fonction de rechargement", () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    expect(typeof result.current.reload)
      .toBe("function");
  });

  it("transmet le bon UUID et un signal actif", () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    renderHook(() => useAnalysis(PROJECT_ID));

    expect(getAnalysis).toHaveBeenCalledTimes(1);

    expect(getAnalysis).toHaveBeenCalledWith(
      PROJECT_ID,
      {
        signal: expect.any(AbortSignal),
      }
    );

    const signal =
      vi.mocked(getAnalysis).mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);
  });
});

describe("useAnalysis - validation UUID", () => {
  it.each([
    ["invalide", INVALID_PROJECT_ID],
    ["vide", ""],
    ["null", null],
    ["undefined", undefined],
    ["numérique", 123],
    ["objet", {}],
    ["tableau", []],
    ["UUID incomplet", "12345678-1234"],
  ])(
    "refuse un identifiant %s",
    (_label, projectId) => {
      const { result } = renderHook(() =>
        useAnalysis(projectId)
      );

      expect(result.current.loading).toBe(false);
      expect(result.current.data).toBeNull();

      expect(result.current.error).toBe(
        "L'identifiant du projet est invalide."
      );

      expect(getAnalysis).not.toHaveBeenCalled();
    }
  );

  it("ne déclenche pas de requête au rechargement d'un UUID invalide", () => {
    const { result } = renderHook(() =>
      useAnalysis(INVALID_PROJECT_ID)
    );

    act(() => {
      result.current.reload();
    });

    expect(getAnalysis).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });
});

describe("useAnalysis - résultats", () => {
  it.each([
    ["standard", createAnalysisResult],
    ["vide", createEmptyAnalysis],
    ["partielle", createPartialAnalysis],
    ["volumineuse", createLargeAnalysis],
  ])(
    "récupère une analyse %s",
    async (_label, factory) => {
      const response = factory();

      vi.mocked(getAnalysis)
        .mockResolvedValueOnce(response);

      const { result } = renderHook(() =>
        useAnalysis(PROJECT_ID)
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(response);
      expect(result.current.error).toBeNull();
    }
  );

  it("conserve les erreurs de parsing dans les données", async () => {
    const response = createPartialAnalysis();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(response);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data.parseErrors)
      .toHaveLength(2);

    expect(result.current.error).toBeNull();
  });

  it("conserve les volumes de la fixture volumineuse", async () => {
    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createLargeAnalysis());

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data.classCount).toBe(41);

    expect(result.current.data.dependencyCount)
      .toBe(98);

    expect(
      Object.keys(result.current.data.countByType)
    ).toHaveLength(9);
  });

  it("termine le chargement après réception de la réponse", async () => {
    const pending = createDeferred();
    const response = createAnalysisResult();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    expect(result.current.loading).toBe(true);

    await act(async () => {
      pending.resolve(response);
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(response);
    expect(result.current.error).toBeNull();
  });
});

describe("useAnalysis - erreurs", () => {
  it.each([
    [400, "Requête invalide."],
    [404, "Projet introuvable."],
    [500, "Erreur interne du serveur."],
    [503, "Service indisponible."],
  ])(
    "gère une erreur HTTP %s",
    async (status, message) => {
      vi.mocked(getAnalysis)
        .mockRejectedValueOnce(
          new ApiError(message, {
            status,
            code: `HTTP_${status}`,
          })
        );

      const { result } = renderHook(() =>
        useAnalysis(PROJECT_ID)
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe(message);
      expect(result.current.data).toBeNull();
    }
  );

  it.each([
    ["NETWORK_ERROR", "Serveur inaccessible."],
    ["TIMEOUT", "Délai de réponse dépassé."],
  ])(
    "gère une erreur %s",
    async (code, message) => {
      vi.mocked(getAnalysis)
        .mockRejectedValueOnce(
          new ApiError(message, { code })
        );

      const { result } = renderHook(() =>
        useAnalysis(PROJECT_ID)
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe(message);
      expect(result.current.data).toBeNull();
    }
  );

  it("gère une erreur JavaScript standard", async () => {
    vi.mocked(getAnalysis)
      .mockRejectedValueOnce(
        new Error("Erreur inattendue.")
      );

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.error)
        .toBe("Erreur inattendue.");
    });

    expect(result.current.loading).toBe(false);
  });

  it("utilise un message par défaut si nécessaire", async () => {
    vi.mocked(getAnalysis)
      .mockRejectedValueOnce(new Error(""));

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.error).toBe(
        "Impossible de récupérer l'analyse du projet."
      );
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
  });
});

describe("useAnalysis - rechargement", () => {
  it("déclenche une nouvelle requête", async () => {
    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.reload();
    });

    expect(getAnalysis).toHaveBeenCalledTimes(2);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it("masque les anciennes données pendant le rechargement", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createAnalysisResult())
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    act(() => {
      result.current.reload();
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("remplace les anciennes données", async () => {
    const updated = createLargeAnalysis();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createAnalysisResult())
      .mockResolvedValueOnce(updated);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.data?.classCount).toBe(5);
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(updated);
    });

    expect(result.current.loading).toBe(false);
  });

  it("efface l'erreur précédente pendant une nouvelle tentative", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockRejectedValueOnce(new Error("Erreur."))
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.error).toBe("Erreur.");
    });

    act(() => {
      result.current.reload();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("permet de récupérer après une erreur", async () => {
    vi.mocked(getAnalysis)
      .mockRejectedValueOnce(new Error("Erreur."))
      .mockResolvedValueOnce(createAnalysisResult());

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.error).toBe("Erreur.");
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.data?.classCount).toBe(5);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it("gère un échec après un premier succès", async () => {
    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createAnalysisResult())
      .mockRejectedValueOnce(new Error("Nouvelle erreur."));

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.error)
        .toBe("Nouvelle erreur.");
    });

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it("conserve une référence stable vers reload", async () => {
    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    const initialReload = result.current.reload;

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.reload).toBe(initialReload);

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.reload).toBe(initialReload);
  });
});

describe("useAnalysis - changement de projet", () => {
  it("charge le nouveau projet", async () => {
    const second = createLargeAnalysis({
      projectId: SECOND_PROJECT_ID,
    });

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createAnalysisResult())
      .mockResolvedValueOnce(second);

    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    await waitFor(() => {
      expect(result.current.data?.projectId)
        .toBe(PROJECT_ID);
    });

    rerender({
      projectId: SECOND_PROJECT_ID,
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(second);
    });

    expect(getAnalysis).toHaveBeenCalledTimes(2);

    expect(getAnalysis).toHaveBeenLastCalledWith(
      SECOND_PROJECT_ID,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("masque les données du projet précédent", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(createAnalysisResult())
      .mockReturnValueOnce(pending.promise);

    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    rerender({
      projectId: SECOND_PROJECT_ID,
    });

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("ne recharge pas si le projet reste identique", async () => {
    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    rerender({
      projectId: PROJECT_ID,
    });

    expect(getAnalysis).toHaveBeenCalledTimes(1);
  });

  it("gère le passage d'un UUID invalide à un UUID valide", async () => {
    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: INVALID_PROJECT_ID,
        },
      }
    );

    expect(getAnalysis).not.toHaveBeenCalled();

    rerender({
      projectId: PROJECT_ID,
    });

    await waitFor(() => {
      expect(result.current.data?.projectId)
        .toBe(PROJECT_ID);
    });

    expect(result.current.error).toBeNull();
    expect(getAnalysis).toHaveBeenCalledTimes(1);
  });

  it("gère le passage d'un UUID valide à un UUID invalide", async () => {
    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    rerender({
      projectId: INVALID_PROJECT_ID,
    });

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);

    expect(result.current.error).toBe(
      "L'identifiant du projet est invalide."
    );

    expect(getAnalysis).toHaveBeenCalledTimes(1);
  });
});

describe("useAnalysis - annulation et concurrence", () => {
  it("annule la requête au démontage", () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { unmount } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    const signal =
      vi.mocked(getAnalysis).mock.calls[0][1].signal;

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it("annule l'ancienne requête au rechargement", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    const firstSignal =
      vi.mocked(getAnalysis).mock.calls[0][1].signal;

    act(() => {
      result.current.reload();
    });

    const secondSignal =
      vi.mocked(getAnalysis).mock.calls[1][1].signal;

    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);

    await act(async () => {
      second.resolve(createAnalysisResult());
    });

    expect(result.current.loading).toBe(false);
  });

  it("annule la requête lors d'un changement de projet", () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    const signal =
      vi.mocked(getAnalysis).mock.calls[0][1].signal;

    rerender({
      projectId: SECOND_PROJECT_ID,
    });

    expect(signal.aborted).toBe(true);
    expect(getAnalysis).toHaveBeenCalledTimes(2);
  });

  it("ignore une ancienne réponse après rechargement", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    act(() => {
      result.current.reload();
    });

    const updated = createLargeAnalysis();

    await act(async () => {
      second.resolve(updated);
    });

    await act(async () => {
      first.resolve(createAnalysisResult());
    });

    expect(result.current.data).toEqual(updated);
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it("ignore une ancienne erreur après rechargement", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    act(() => {
      result.current.reload();
    });

    const updated = createLargeAnalysis();

    await act(async () => {
      second.resolve(updated);
    });

    await act(async () => {
      first.reject(new Error("Ancienne erreur."));
    });

    expect(result.current.data).toEqual(updated);
    expect(result.current.error).toBeNull();
  });

  it("ignore une ancienne réponse pendant le nouveau chargement", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    act(() => {
      result.current.reload();
    });

    await act(async () => {
      first.resolve(createAnalysisResult());
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();

    await act(async () => {
      second.resolve(createLargeAnalysis());
    });

    expect(result.current.data.classCount).toBe(41);
  });

  it("protège le nouveau projet contre une ancienne réponse", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook(
      ({ projectId }) => useAnalysis(projectId),
      {
        initialProps: {
          projectId: PROJECT_ID,
        },
      }
    );

    rerender({
      projectId: SECOND_PROJECT_ID,
    });

    const updated = createLargeAnalysis({
      projectId: SECOND_PROJECT_ID,
    });

    await act(async () => {
      second.resolve(updated);
    });

    await act(async () => {
      first.resolve(createAnalysisResult());
    });

    expect(result.current.data).toEqual(updated);

    expect(result.current.data.projectId)
      .toBe(SECOND_PROJECT_ID);
  });

  it("ignore une annulation provenant d'une requête obsolète", async () => {
    const first = createDeferred();
    const second = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    act(() => {
      result.current.reload();
    });

    await act(async () => {
      first.reject(
        new ApiError("Requête annulée.", {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        })
      );
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();

    await act(async () => {
      second.resolve(createAnalysisResult());
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("ignore une réponse reçue après démontage", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { result, unmount } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    const previousState = result.current;

    unmount();

    await act(async () => {
      pending.resolve(createAnalysisResult());
    });

    expect(result.current).toBe(previousState);
  });
});

describe("useAnalysis - régression annulation active", () => {
  it("termine le chargement si le service annule une requête encore active", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    const signal =
      vi.mocked(getAnalysis).mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);

    await act(async () => {
      pending.reject(
        new ApiError("Requête annulée.", {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        })
      );
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBe(
  "La requête d'analyse a été annulée. Veuillez réessayer."
);
  });

  it("permet de relancer après une annulation active", async () => {
    const pending = createDeferred();

    vi.mocked(getAnalysis)
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(createAnalysisResult());

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await act(async () => {
      pending.reject(
        new ApiError("Requête annulée.", {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        })
      );
    });

    expect(result.current.loading).toBe(false);

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.data?.classCount).toBe(5);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
describe("useAnalysis - validation des réponses API", () => {
  const INVALID_RESPONSE_MESSAGE =
    "La réponse d'analyse du serveur est invalide. Veuillez réessayer.";

  it.each([
    ["null", () => null],

    ["undefined", () => undefined],

    ["objet vide", () => ({})],

    ["tableau", () => []],

    ["chaîne de caractères", () => "invalid response"],

    ["nombre", () => 123],

    ["booléen", () => true],

    [
      "identifiant de projet absent",
      () => ({
        ...createAnalysisResult(),
        projectId: undefined,
      }),
    ],

    [
      "identifiant de projet invalide",
      () => ({
        ...createAnalysisResult(),
        projectId: INVALID_PROJECT_ID,
      }),
    ],

    [
      "identifiant d'un autre projet",
      () => createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      }),
    ],

    [
      "nombre de classes absent",
      () => ({
        ...createAnalysisResult(),
        classCount: undefined,
      }),
    ],

    [
      "nombre de classes négatif",
      () => ({
        ...createAnalysisResult(),
        classCount: -1,
      }),
    ],

    [
      "nombre de classes non entier",
      () => ({
        ...createAnalysisResult(),
        classCount: 5.5,
      }),
    ],

    [
      "nombre de classes sous forme de chaîne",
      () => ({
        ...createAnalysisResult(),
        classCount: "5",
      }),
    ],

    [
      "nombre de dépendances négatif",
      () => ({
        ...createAnalysisResult(),
        dependencyCount: -1,
      }),
    ],

    [
      "nombre de dépendances incohérent",
      () => ({
        ...createAnalysisResult(),
        dependencyCount: 100,
      }),
    ],

    [
      "nombre de classes incohérent",
      () => ({
        ...createAnalysisResult(),
        classCount: 100,
      }),
    ],

    [
      "distribution des types absente",
      () => ({
        ...createAnalysisResult(),
        countByType: undefined,
      }),
    ],

    [
      "distribution des types null",
      () => ({
        ...createAnalysisResult(),
        countByType: null,
      }),
    ],

    [
      "distribution des types sous forme de tableau",
      () => ({
        ...createAnalysisResult(),
        countByType: [],
      }),
    ],

    [
      "tableau de classes absent",
      () => ({
        ...createAnalysisResult(),
        classes: undefined,
      }),
    ],

    [
      "tableau de classes null",
      () => ({
        ...createAnalysisResult(),
        classes: null,
      }),
    ],

    [
      "classes sous forme d'objet",
      () => ({
        ...createAnalysisResult(),
        classes: {},
      }),
    ],

    [
      "tableau de dépendances absent",
      () => ({
        ...createAnalysisResult(),
        dependencies: undefined,
      }),
    ],

    [
      "tableau de dépendances null",
      () => ({
        ...createAnalysisResult(),
        dependencies: null,
      }),
    ],

    [
      "dépendances sous forme d'objet",
      () => ({
        ...createAnalysisResult(),
        dependencies: {},
      }),
    ],

    [
      "erreurs de parsing absentes",
      () => ({
        ...createAnalysisResult(),
        parseErrors: undefined,
      }),
    ],

    [
      "erreurs de parsing null",
      () => ({
        ...createAnalysisResult(),
        parseErrors: null,
      }),
    ],

    [
      "erreurs de parsing sous forme de chaîne",
      () => ({
        ...createAnalysisResult(),
        parseErrors: "Parsing error",
      }),
    ],

    [
      "erreur de parsing non textuelle",
      () => ({
        ...createAnalysisResult(),
        parseErrors: [123],
      }),
    ],
  ])(
    "refuse une réponse contenant : %s",
    async (_label, createResponse) => {
      vi.mocked(getAnalysis)
        .mockResolvedValueOnce(createResponse());

      const { result } = renderHook(() =>
        useAnalysis(PROJECT_ID)
      );

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe(
        INVALID_RESPONSE_MESSAGE
      );

      expect(result.current.data).toBeNull();
    }
  );

  it("permet de récupérer après une réponse invalide", async () => {
    const validResponse = createAnalysisResult();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(validResponse);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe(
      INVALID_RESPONSE_MESSAGE
    );

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(
        validResponse
      );
    });

    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(getAnalysis).toHaveBeenCalledTimes(2);
  });

  it("accepte une analyse vide mais valide", async () => {
    const response = createEmptyAnalysis();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(response);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(response);
    expect(result.current.error).toBeNull();
  });

  it("accepte une analyse partielle valide", async () => {
    const response = createPartialAnalysis();

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(response);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(response);
    expect(result.current.error).toBeNull();
  });

  it("accepte un UUID équivalent en majuscules", async () => {
    const response = createAnalysisResult({
      projectId: PROJECT_ID.toUpperCase(),
    });

    vi.mocked(getAnalysis)
      .mockResolvedValueOnce(response);

    const { result } = renderHook(() =>
      useAnalysis(PROJECT_ID)
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(response);
    expect(result.current.error).toBeNull();
  });
});