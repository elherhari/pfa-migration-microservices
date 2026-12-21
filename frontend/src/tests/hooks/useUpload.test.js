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
} from "@testing-library/react";

import useUpload from "../../hooks/useUpload";

import {
  uploadProject,
} from "../../services/projectService";

import {
  ApiError,
} from "../../services/apiErrors";

import {
  MAX_UPLOAD_SIZE,
  createZipFile,
  createTextFile,
  createEmptyZip,
  createOversizedZip,
  createUploadResult,
  createNoJavaResult,
  createDeferred,
} from "../fixtures/uploadFixtures";

vi.mock(
  "../../services/projectService",
  async (importOriginal) => {
    const actual = await importOriginal();

    return {
      ...actual,
      uploadProject: vi.fn(),
    };
  }
);

beforeEach(() => {
  uploadProject.mockReset();

  uploadProject.mockImplementation(
    async () => createUploadResult()
  );
});

function renderReadyHook(
  file = createZipFile()
) {
  const hook = renderHook(() => useUpload());

  act(() => {
    hook.result.current.selectFile(file);
  });

  return {
    ...hook,
    file,
  };
}

function beginUpload(hook) {
  let promise;

  act(() => {
    promise = hook.result.current.startUpload();
  });

  return promise;
}

async function finishUpload(hook) {
  let response;

  await act(async () => {
    response =
      await hook.result.current.startUpload();
  });

  return response;
}

function emitProgress(event, callIndex = 0) {
  const options =
    uploadProject.mock.calls[callIndex][1];

  act(() => {
    options.onUploadProgress(event);
  });
}

describe("useUpload - initialisation", () => {
  it("initialise le fichier à null", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.file).toBeNull();
  });

  it("initialise le statut à idle", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.status).toBe("idle");
  });

  it("initialise la progression à null", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.progress).toBeNull();
  });

  it("initialise l'erreur à null", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.error).toBeNull();
  });

  it("initialise le résultat à null", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.result).toBeNull();
  });

  it("n'est pas occupé initialement", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    expect(result.current.isBusy).toBe(false);
  });

  it("n'appelle pas automatiquement le serveur", () => {
    renderHook(() => useUpload());

    expect(uploadProject).not.toHaveBeenCalled();
  });
});

describe("useUpload - sélection et validation", () => {
  it("accepte un fichier ZIP valide", () => {
    const hook = renderReadyHook();

    expect(hook.result.current.file).toBe(
      hook.file
    );

    expect(hook.result.current.status).toBe(
      "ready"
    );

    expect(hook.result.current.error).toBeNull();
  });

  it("accepte une extension ZIP en majuscules", () => {
    const hook = renderReadyHook(
      createZipFile("PROJECT.ZIP")
    );

    expect(hook.result.current.status).toBe(
      "ready"
    );
  });

  it("accepte exactement 100 Mo", () => {
    const hook = renderReadyHook(
      createZipFile(
        "maximum.zip",
        MAX_UPLOAD_SIZE
      )
    );

    expect(hook.result.current.status).toBe(
      "ready"
    );
  });

  it.each([
    [
      "extension invalide",
      createTextFile,
      "INVALID_FILE_TYPE",
    ],
    [
      "fichier vide",
      createEmptyZip,
      "EMPTY_FILE",
    ],
    [
      "fichier trop volumineux",
      createOversizedZip,
      "FILE_TOO_LARGE",
    ],
    [
      "fichier absent",
      () => null,
      "INVALID_FILE",
    ],
    [
      "objet non File",
      () => ({ name: "project.zip" }),
      "INVALID_FILE",
    ],
  ])(
    "refuse un fichier : %s",
    (_label, factory, code) => {
      const { result } = renderHook(
        () => useUpload()
      );

      act(() => {
        result.current.selectFile(factory());
      });

      expect(result.current.file).toBeNull();

      expect(result.current.status).toBe(
        "error"
      );

      expect(result.current.error).toBeInstanceOf(
        ApiError
      );

      expect(result.current.error.code).toBe(
        code
      );

      expect(result.current.isBusy).toBe(false);

      expect(uploadProject).not.toHaveBeenCalled();
    }
  );

  it("remplace le fichier sélectionné", () => {
    const hook = renderReadyHook();

    const secondFile =
      createZipFile("second.zip");

    act(() => {
      hook.result.current.selectFile(
        secondFile
      );
    });

    expect(hook.result.current.file).toBe(
      secondFile
    );

    expect(hook.result.current.status).toBe(
      "ready"
    );
  });

  it("supprime le fichier précédent si le nouveau est invalide", () => {
    const hook = renderReadyHook();

    act(() => {
      hook.result.current.selectFile(
        createTextFile()
      );
    });

    expect(hook.result.current.file).toBeNull();

    expect(hook.result.current.status).toBe(
      "error"
    );
  });

  it("efface une erreur après une sélection valide", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    act(() => {
      result.current.selectFile(
        createTextFile()
      );
    });

    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.selectFile(
        createZipFile()
      );
    });

    expect(result.current.error).toBeNull();

    expect(result.current.status).toBe("ready");
  });

  it("réinitialise l'état après suppression du fichier", () => {
    const hook = renderReadyHook();

    act(() => {
      hook.result.current.removeFile();
    });

    expect(hook.result.current).toMatchObject({
      file: null,
      status: "idle",
      progress: null,
      error: null,
      result: null,
      isBusy: false,
    });
  });

  it("efface une erreur lors de la suppression", () => {
    const { result } = renderHook(
      () => useUpload()
    );

    act(() => {
      result.current.selectFile(
        createTextFile()
      );
    });

    act(() => {
      result.current.removeFile();
    });

    expect(result.current.error).toBeNull();

    expect(result.current.status).toBe("idle");
  });
});

describe("useUpload - importation", () => {
  it("ne démarre pas sans fichier", async () => {
    const hook = renderHook(() => useUpload());

    const response = await finishUpload(hook);

    expect(response).toBeNull();

    expect(uploadProject).not.toHaveBeenCalled();

    expect(hook.result.current.status).toBe(
      "idle"
    );
  });

  it("transmet le fichier et les options au service", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    expect(uploadProject).toHaveBeenCalledTimes(
      1
    );

    expect(uploadProject).toHaveBeenCalledWith(
      hook.file,
      {
        signal: expect.any(AbortSignal),
        onUploadProgress: expect.any(Function),
      }
    );
  });

  it("passe à uploading pendant la requête", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    expect(hook.result.current.status).toBe(
      "uploading"
    );

    expect(hook.result.current.isBusy).toBe(
      true
    );

    expect(hook.result.current.progress).toBeNull();

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("retourne la réponse exacte du serveur", async () => {
    const expected = createUploadResult();

    uploadProject.mockResolvedValueOnce(
      expected
    );

    const hook = renderReadyHook();

    const response = await finishUpload(hook);

    expect(response).toBe(expected);

    expect(hook.result.current.result).toBe(
      expected
    );
  });

  it("passe à success après une réponse valide", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    expect(hook.result.current.status).toBe(
      "success"
    );

    expect(hook.result.current.progress).toBe(
      100
    );

    expect(hook.result.current.isBusy).toBe(
      false
    );

    expect(hook.result.current.error).toBeNull();
  });

  it("conserve le fichier après une importation réussie", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    expect(hook.result.current.file).toBe(
      hook.file
    );
  });

  it("accepte une réponse contenant zéro fichier Java", async () => {
    const expected = createNoJavaResult();

    uploadProject.mockResolvedValueOnce(
      expected
    );

    const hook = renderReadyHook();

    const response = await finishUpload(hook);

    expect(response).toEqual(expected);

    expect(hook.result.current.status).toBe(
      "success"
    );

    expect(
      hook.result.current.result.javaFileCount
    ).toBe(0);
  });
});

describe("useUpload - progression", () => {
  it.each([
    [0, 100, 0],
    [25, 100, 25],
    [50, 100, 50],
    [99, 100, 99],
    [1, 3, 33],
    [-10, 100, 0],
    [150, 100, 100],
  ])(
    "calcule la progression %s/%s à %s pour cent",
    async (loaded, total, expected) => {
      const deferred = createDeferred();

      uploadProject.mockReturnValueOnce(
        deferred.promise
      );

      const hook = renderReadyHook();

      const pending = beginUpload(hook);

      emitProgress({ loaded, total });

      expect(
        hook.result.current.progress
      ).toBe(expected);

      expect(
        hook.result.current.status
      ).toBe(
        expected === 100
          ? "processing"
          : "uploading"
      );

      await act(async () => {
        deferred.resolve(createUploadResult());
        await pending;
      });
    }
  );

  it("utilise event.progress lorsque total est absent", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    emitProgress({ progress: 0.75 });

    expect(hook.result.current.progress).toBe(
      75
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("utilise event.progress lorsque total vaut zéro", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    emitProgress({
      total: 0,
      progress: 0.4,
    });

    expect(hook.result.current.progress).toBe(
      40
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it.each([
    ["absente", {}],
    ["NaN", { progress: NaN }],
    ["Infinity", { progress: Infinity }],
    ["texte", { progress: "0.5" }],
  ])(
    "ignore une progression %s",
    async (_label, event) => {
      const deferred = createDeferred();

      uploadProject.mockReturnValueOnce(
        deferred.promise
      );

      const hook = renderReadyHook();

      const pending = beginUpload(hook);

      emitProgress(event);

      expect(
        hook.result.current.progress
      ).toBeNull();

      expect(
        hook.result.current.status
      ).toBe("uploading");

      await act(async () => {
        deferred.resolve(createUploadResult());
        await pending;
      });
    }
  );

  it("reste occupé pendant le traitement serveur", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    emitProgress({
      loaded: 100,
      total: 100,
    });

    expect(hook.result.current.status).toBe(
      "processing"
    );

    expect(hook.result.current.isBusy).toBe(
      true
    );

    expect(hook.result.current.result).toBeNull();

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });

    expect(hook.result.current.status).toBe(
      "success"
    );

    expect(hook.result.current.isBusy).toBe(
      false
    );
  });
});

describe("useUpload - validation de la réponse", () => {
  it.each([
    ["réponse absente", () => null],
    ["réponse undefined", () => undefined],
    ["objet vide", () => ({})],

    [
      "UUID invalide",
      () => createUploadResult({
        projectId: "invalid-id",
      }),
    ],

    [
      "nom absent",
      () => createUploadResult({
        originalFilename: undefined,
      }),
    ],

    [
      "nom non textuel",
      () => createUploadResult({
        originalFilename: 123,
      }),
    ],

    [
      "nombre d'entrées négatif",
      () => createUploadResult({
        totalEntries: -1,
      }),
    ],

    [
      "nombre d'entrées décimal",
      () => createUploadResult({
        totalEntries: 2.5,
      }),
    ],

    [
      "nombre d'entrées textuel",
      () => createUploadResult({
        totalEntries: "104",
      }),
    ],

    [
      "nombre Java négatif",
      () => createUploadResult({
        javaFileCount: -1,
      }),
    ],

    [
      "nombre Java décimal",
      () => createUploadResult({
        javaFileCount: 2.5,
      }),
    ],

    [
      "nombre Java textuel",
      () => createUploadResult({
        javaFileCount: "42",
      }),
    ],

    [
      "liste Java absente",
      () => createUploadResult({
        javaFiles: undefined,
      }),
    ],

    [
      "liste Java non tableau",
      () => createUploadResult({
        javaFiles: "Main.java",
      }),
    ],
  ])(
    "refuse une réponse invalide : %s",
    async (_label, factory) => {
      uploadProject.mockResolvedValueOnce(
        factory()
      );

      const hook = renderReadyHook();

      const response = await finishUpload(hook);

      expect(response).toBeNull();

      expect(
        hook.result.current.status
      ).toBe("error");

      expect(
        hook.result.current.error.code
      ).toBe("INVALID_UPLOAD_RESPONSE");

      expect(
        hook.result.current.result
      ).toBeNull();

      expect(
        hook.result.current.isBusy
      ).toBe(false);

      expect(
        hook.result.current.file
      ).toBe(hook.file);
    }
  );
});

describe("useUpload - gestion des erreurs", () => {
  it.each([
    ["HTTP_400", 400],
    ["HTTP_413", 413],
    ["HTTP_500", 500],
    ["NETWORK_ERROR", null],
    ["TIMEOUT", null],
  ])(
    "gère correctement l'erreur %s",
    async (code, status) => {
      const error = new ApiError(
        "Erreur simulée",
        { code, status }
      );

      uploadProject.mockRejectedValueOnce(
        error
      );

      const hook = renderReadyHook();

      const response = await finishUpload(hook);

      expect(response).toBeNull();

      expect(
        hook.result.current.error
      ).toBe(error);

      expect(
        hook.result.current.status
      ).toBe("error");

      expect(
        hook.result.current.result
      ).toBeNull();

      expect(
        hook.result.current.file
      ).toBe(hook.file);

      expect(
        hook.result.current.isBusy
      ).toBe(false);
    }
  );

  it("normalise une erreur JavaScript inattendue", async () => {
    uploadProject.mockRejectedValueOnce(
      new Error("Erreur inattendue")
    );

    const hook = renderReadyHook();

    await finishUpload(hook);

    expect(
      hook.result.current.error
    ).toBeInstanceOf(ApiError);

    expect(
      hook.result.current.error.code
    ).toBe("UNKNOWN_ERROR");
  });

  it("permet de relancer après une erreur", async () => {
    uploadProject.mockRejectedValueOnce(
      new ApiError("Erreur réseau", {
        code: "NETWORK_ERROR",
      })
    );

    const hook = renderReadyHook();

    await finishUpload(hook);

    expect(hook.result.current.status).toBe(
      "error"
    );

    await finishUpload(hook);

    expect(hook.result.current.status).toBe(
      "success"
    );

    expect(hook.result.current.error).toBeNull();

    expect(uploadProject).toHaveBeenCalledTimes(
      2
    );
  });
});

describe("useUpload - annulation", () => {
  it("ignore une annulation sans requête active", () => {
    const hook = renderReadyHook();

    act(() => {
      hook.result.current.cancelUpload();
    });

    expect(hook.result.current.status).toBe(
      "ready"
    );
  });

  it("annule le signal de la requête active", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    const signal =
      uploadProject.mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);

    act(() => {
      hook.result.current.cancelUpload();
    });

    expect(signal.aborted).toBe(true);

    expect(hook.result.current.status).toBe(
      "cancelled"
    );

    await act(async () => {
      deferred.resolve(createUploadResult());

      expect(await pending).toBeNull();
    });
  });

  it("conserve le fichier et réinitialise la progression", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    emitProgress({ progress: 0.5 });

    act(() => {
      hook.result.current.cancelUpload();
    });

    expect(hook.result.current).toMatchObject({
      file: hook.file,
      status: "cancelled",
      progress: null,
      error: null,
      result: null,
      isBusy: false,
    });

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("gère une annulation provenant du service", async () => {
    uploadProject.mockRejectedValueOnce(
      new ApiError("Requête annulée.", {
        code: "REQUEST_CANCELLED",
        cancelled: true,
      })
    );

    const hook = renderReadyHook();

    const response = await finishUpload(hook);

    expect(response).toBeNull();

    expect(hook.result.current.status).toBe(
      "cancelled"
    );

    expect(hook.result.current.error).toBeNull();

    expect(hook.result.current.progress).toBeNull();

    expect(hook.result.current.isBusy).toBe(
      false
    );
  });

  it("ignore une progression reçue après annulation", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    act(() => {
      hook.result.current.cancelUpload();
    });

    emitProgress({ progress: 1 });

    expect(hook.result.current.progress).toBeNull();

    expect(hook.result.current.status).toBe(
      "cancelled"
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("ignore une erreur tardive après annulation", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    act(() => {
      hook.result.current.cancelUpload();
    });

    await act(async () => {
      deferred.reject(
        new Error("Erreur tardive")
      );

      expect(await pending).toBeNull();
    });

    expect(hook.result.current.status).toBe(
      "cancelled"
    );

    expect(hook.result.current.error).toBeNull();
  });

  it("permet une nouvelle importation après annulation", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    act(() => {
      hook.result.current.cancelUpload();
    });

    await finishUpload(hook);

    expect(hook.result.current.status).toBe(
      "success"
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });

    expect(hook.result.current.status).toBe(
      "success"
    );

    expect(uploadProject).toHaveBeenCalledTimes(
      2
    );
  });
});

describe("useUpload - concurrence", () => {
  it("empêche deux requêtes simultanées", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const first = beginUpload(hook);

    const second = await finishUpload(hook);

    expect(second).toBeNull();

    expect(uploadProject).toHaveBeenCalledTimes(
      1
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await first;
    });
  });

  it("empêche le remplacement du fichier pendant l'envoi", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    act(() => {
      hook.result.current.selectFile(
        createZipFile("another.zip")
      );
    });

    expect(hook.result.current.file).toBe(
      hook.file
    );

    expect(hook.result.current.status).toBe(
      "uploading"
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("empêche la suppression du fichier pendant l'envoi", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    act(() => {
      hook.result.current.removeFile();
    });

    expect(hook.result.current.file).toBe(
      hook.file
    );

    expect(hook.result.current.isBusy).toBe(
      true
    );

    await act(async () => {
      deferred.resolve(createUploadResult());
      await pending;
    });
  });

  it("ignore la réponse d'une ancienne requête après un nouvel envoi", async () => {
    const firstDeferred = createDeferred();
    const secondDeferred = createDeferred();

    uploadProject
      .mockReturnValueOnce(firstDeferred.promise)
      .mockReturnValueOnce(secondDeferred.promise);

    const hook = renderReadyHook();

    const first = beginUpload(hook);

    act(() => {
      hook.result.current.cancelUpload();
    });

    const second = beginUpload(hook);

    await act(async () => {
      firstDeferred.resolve(
        createUploadResult({
          originalFilename: "old.zip",
        })
      );

      expect(await first).toBeNull();
    });

    expect(hook.result.current.status).toBe(
      "uploading"
    );

    expect(hook.result.current.result).toBeNull();

    const expected = createUploadResult({
      originalFilename: "new.zip",
    });

    await act(async () => {
      secondDeferred.resolve(expected);
      await second;
    });

    expect(hook.result.current.result).toBe(
      expected
    );
  });

  it("ignore la progression d'une ancienne requête", async () => {
    const firstDeferred = createDeferred();
    const secondDeferred = createDeferred();

    uploadProject
      .mockReturnValueOnce(firstDeferred.promise)
      .mockReturnValueOnce(secondDeferred.promise);

    const hook = renderReadyHook();

    const first = beginUpload(hook);

    act(() => {
      hook.result.current.cancelUpload();
    });

    const second = beginUpload(hook);

    emitProgress({ progress: 0.3 }, 1);

    emitProgress({ progress: 1 }, 0);

    expect(hook.result.current.progress).toBe(
      30
    );

    expect(hook.result.current.status).toBe(
      "uploading"
    );

    await act(async () => {
      firstDeferred.resolve(createUploadResult());
      secondDeferred.resolve(createUploadResult());

      await first;
      await second;
    });
  });
});

describe("useUpload - réinitialisation", () => {
  it("réinitialise toutes les données après un succès", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    act(() => {
      hook.result.current.removeFile();
    });

    expect(hook.result.current).toMatchObject({
      file: null,
      status: "idle",
      progress: null,
      error: null,
      result: null,
      isBusy: false,
    });
  });

  it("efface l'ancien résultat lors d'une nouvelle sélection", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    const secondFile =
      createZipFile("second.zip");

    act(() => {
      hook.result.current.selectFile(
        secondFile
      );
    });

    expect(hook.result.current).toMatchObject({
      file: secondFile,
      status: "ready",
      progress: null,
      error: null,
      result: null,
      isBusy: false,
    });
  });

  it("efface le résultat après une nouvelle sélection invalide", async () => {
    const hook = renderReadyHook();

    await finishUpload(hook);

    act(() => {
      hook.result.current.selectFile(
        createTextFile()
      );
    });

    expect(hook.result.current.result).toBeNull();

    expect(hook.result.current.file).toBeNull();

    expect(hook.result.current.status).toBe(
      "error"
    );
  });
});

describe("useUpload - nettoyage", () => {
  it("annule une requête active au démontage", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    const signal =
      uploadProject.mock.calls[0][1].signal;

    hook.unmount();

    expect(signal.aborted).toBe(true);

    await act(async () => {
      deferred.resolve(createUploadResult());

      expect(await pending).toBeNull();
    });
  });

  it("ignore une erreur reçue après démontage", async () => {
    const deferred = createDeferred();

    uploadProject.mockReturnValueOnce(
      deferred.promise
    );

    const hook = renderReadyHook();

    const pending = beginUpload(hook);

    hook.unmount();

    await act(async () => {
      deferred.reject(
        new Error("Erreur après démontage")
      );

      expect(await pending).toBeNull();
    });
  });

  it("se démonte sans erreur lorsqu'aucune requête n'est active", () => {
    const hook = renderHook(() => useUpload());

    expect(() => {
      hook.unmount();
    }).not.toThrow();

    expect(uploadProject).not.toHaveBeenCalled();
  });
});