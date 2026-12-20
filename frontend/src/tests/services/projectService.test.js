import { describe, it, expect, vi } from "vitest";

import apiClient from "../../services/apiClient.js";

import {
  ApiError,
} from "../../services/apiErrors.js";

import {
  validateUploadFile,
  uploadProject,
  getAnalysis,
  getGraph,
  getClustering,
  getMetrics,
} from "../../services/projectService.js";

vi.mock("../../services/apiClient.js", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

const MAX_SIZE = 100 * 1024 * 1024;

const UPLOAD_RESULT = {
  projectId: PROJECT_ID,
  originalFilename: "project.zip",
  totalEntries: 10,
  javaFileCount: 3,
  javaFiles: [
    "Controller.java",
    "Service.java",
    "Repository.java",
  ],
};

const GET_SERVICES = [
  ["analysis", getAnalysis],
  ["graph", getGraph],
  ["clustering", getClustering],
  ["metrics", getMetrics],
];

const RESOLUTION_SERVICES = [
  ["clustering", getClustering],
  ["metrics", getMetrics],
];

function createZip(name = "project.zip") {
  return new File(["test content"], name, {
    type: "application/zip",
  });
}

function createFileWithSize(size) {
  const file = createZip();

  Object.defineProperty(file, "size", {
    value: size,
    configurable: true,
  });

  return file;
}

describe("validateUploadFile", () => {
  it("accepte un fichier ZIP non vide", () => {
    expect(() =>
      validateUploadFile(createZip())
    ).not.toThrow();
  });

  it("accepte une extension ZIP en majuscules", () => {
    expect(() =>
      validateUploadFile(createZip("project.ZIP"))
    ).not.toThrow();
  });

  it("accepte un fichier ZIP sans type MIME déclaré", () => {
    const file = new File(
      ["test content"],
      "project.zip"
    );

    expect(() =>
      validateUploadFile(file)
    ).not.toThrow();
  });

  it.each([
    null,
    undefined,
    {},
    "project.zip",
    123,
    new Blob(["content"]),
  ])("rejette une valeur qui n'est pas un File : %j", (value) => {
    expect(() =>
      validateUploadFile(value)
    ).toThrow(
      expect.objectContaining({
        name: "ApiError",
        code: "INVALID_FILE",
      })
    );
  });

  it.each([
    "project.txt",
    "project.pdf",
    "project.rar",
    "project.zip.exe",
    "project",
  ])("rejette une extension invalide : %s", (name) => {
    const file = new File(["content"], name);

    expect(() =>
      validateUploadFile(file)
    ).toThrow(
      expect.objectContaining({
        code: "INVALID_FILE_TYPE",
      })
    );
  });

  it("rejette un fichier ZIP vide", () => {
    const file = new File([], "empty.zip");

    expect(() =>
      validateUploadFile(file)
    ).toThrow(
      expect.objectContaining({
        code: "EMPTY_FILE",
      })
    );
  });

  it("accepte une taille inférieure à 100 Mio", () => {
    const file = createFileWithSize(MAX_SIZE - 1);

    expect(() =>
      validateUploadFile(file)
    ).not.toThrow();
  });

  it("accepte exactement 100 Mio", () => {
    const file = createFileWithSize(MAX_SIZE);

    expect(() =>
      validateUploadFile(file)
    ).not.toThrow();
  });

  it("rejette une taille supérieure de seulement un octet", () => {
    const file = createFileWithSize(MAX_SIZE + 1);

    expect(() =>
      validateUploadFile(file)
    ).toThrow(
      expect.objectContaining({
        code: "FILE_TOO_LARGE",
      })
    );
  });
});

describe("uploadProject", () => {
  it("appelle le bon endpoint POST", async () => {
    apiClient.post.mockResolvedValueOnce({
      data: UPLOAD_RESULT,
    });

    await uploadProject(createZip());

    expect(apiClient.post).toHaveBeenCalledTimes(1);

    expect(apiClient.post).toHaveBeenCalledWith(
      "/projects/upload",
      expect.any(FormData),
      {
        timeout: 120000,
        signal: undefined,
        onUploadProgress: undefined,
      }
    );
  });

  it("transmet le fichier dans le champ multipart file", async () => {
    const file = createZip();

    apiClient.post.mockResolvedValueOnce({
      data: UPLOAD_RESULT,
    });

    await uploadProject(file);

    const formData = apiClient.post.mock.calls[0][1];

    expect(formData).toBeInstanceOf(FormData);
    expect(formData.has("file")).toBe(true);
    expect(formData.get("file")).toBe(file);

    expect([...formData.keys()]).toEqual(["file"]);
  });

  it("retourne les données de l'importation", async () => {
    apiClient.post.mockResolvedValueOnce({
      status: 200,
      data: UPLOAD_RESULT,
    });

    expect(
      await uploadProject(createZip())
    ).toEqual(UPLOAD_RESULT);
  });

  it("transmet le signal et le callback de progression", async () => {
    const controller = new AbortController();
    const onUploadProgress = vi.fn();

    apiClient.post.mockResolvedValueOnce({
      data: UPLOAD_RESULT,
    });

    await uploadProject(createZip(), {
      signal: controller.signal,
      onUploadProgress,
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/projects/upload",
      expect.any(FormData),
      {
        timeout: 120000,
        signal: controller.signal,
        onUploadProgress,
      }
    );
  });

  it("permet de transmettre les événements de progression", async () => {
    const onUploadProgress = vi.fn();

    const event = {
      loaded: 50,
      total: 100,
    };

    apiClient.post.mockImplementationOnce(
      async (url, data, config) => {
        config.onUploadProgress(event);

        return { data: UPLOAD_RESULT };
      }
    );

    await uploadProject(createZip(), {
      onUploadProgress,
    });

    expect(onUploadProgress).toHaveBeenCalledWith(event);
  });

  it("ne fixe pas manuellement Content-Type", async () => {
    apiClient.post.mockResolvedValueOnce({
      data: UPLOAD_RESULT,
    });

    await uploadProject(createZip());

    const config = apiClient.post.mock.calls[0][2];

    expect(config).not.toHaveProperty("headers");
  });

  it("rejette un fichier absent avant toute requête", async () => {
    await expect(
      uploadProject(null)
    ).rejects.toMatchObject({
      code: "INVALID_FILE",
    });

    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("rejette un fichier non ZIP avant toute requête", async () => {
    const file = new File(["content"], "project.txt");

    await expect(
      uploadProject(file)
    ).rejects.toMatchObject({
      code: "INVALID_FILE_TYPE",
    });

    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("rejette un ZIP vide avant toute requête", async () => {
    const file = new File([], "empty.zip");

    await expect(
      uploadProject(file)
    ).rejects.toMatchObject({
      code: "EMPTY_FILE",
    });

    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("rejette un ZIP trop volumineux avant toute requête", async () => {
    const file = createFileWithSize(MAX_SIZE + 1);

    await expect(
      uploadProject(file)
    ).rejects.toMatchObject({
      code: "FILE_TOO_LARGE",
    });

    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("conserve une réponse avec zéro fichier Java", async () => {
    const data = {
      ...UPLOAD_RESULT,
      javaFileCount: 0,
      javaFiles: [],
    };

    apiClient.post.mockResolvedValueOnce({ data });

    expect(
      await uploadProject(createZip())
    ).toEqual(data);
  });

  it.each([
    "HTTP_400",
    "HTTP_413",
    "HTTP_500",
    "NETWORK_ERROR",
    "TIMEOUT",
    "REQUEST_CANCELLED",
  ])("propage une erreur d'importation %s", async (code) => {
    const error = new ApiError("Erreur Upload", {
      code,
      cancelled: code === "REQUEST_CANCELLED",
    });

    apiClient.post.mockRejectedValueOnce(error);

    await expect(
      uploadProject(createZip())
    ).rejects.toBe(error);

    expect(apiClient.post).toHaveBeenCalledTimes(1);
  });
});

describe.each(GET_SERVICES)(
  "Service GET %s",
  (section, service) => {
    it("appelle le bon endpoint", async () => {
      const data = { projectId: PROJECT_ID };

      apiClient.get.mockResolvedValueOnce({ data });

      await service(PROJECT_ID);

      const expectedConfig =
        section === "clustering" || section === "metrics"
          ? {
              params: { resolution: 1.0 },
              signal: undefined,
            }
          : {
              signal: undefined,
            };

      expect(apiClient.get).toHaveBeenCalledTimes(1);

      expect(apiClient.get).toHaveBeenCalledWith(
        `/projects/${PROJECT_ID}/${section}`,
        expectedConfig
      );
    });

    it("retourne uniquement les données", async () => {
      const data = {
        projectId: PROJECT_ID,
        result: "success",
      };

      apiClient.get.mockResolvedValueOnce({
        status: 200,
        data,
        headers: {},
      });

      expect(
        await service(PROJECT_ID)
      ).toEqual(data);
    });

    it("normalise un UUID en majuscules", async () => {
      apiClient.get.mockResolvedValueOnce({
        data: {},
      });

      await service(PROJECT_ID.toUpperCase());

      expect(apiClient.get.mock.calls[0][0]).toBe(
        `/projects/${PROJECT_ID}/${section}`
      );
    });

    it("transmet le signal d'annulation", async () => {
      const controller = new AbortController();

      apiClient.get.mockResolvedValueOnce({
        data: {},
      });

      if (
        section === "clustering" ||
        section === "metrics"
      ) {
        await service(PROJECT_ID, 1.0, {
          signal: controller.signal,
        });
      } else {
        await service(PROJECT_ID, {
          signal: controller.signal,
        });
      }

      expect(
        apiClient.get.mock.calls[0][1].signal
      ).toBe(controller.signal);
    });

    it.each([
      "",
      "invalid-id",
      null,
      undefined,
      123,
      ` ${PROJECT_ID}`,
    ])("rejette un UUID invalide : %j", async (value) => {
      await expect(
        service(value)
      ).rejects.toMatchObject({
        name: "ApiError",
        code: "INVALID_PROJECT_ID",
      });

      expect(apiClient.get).not.toHaveBeenCalled();
    });

    it.each([
      "HTTP_404",
      "HTTP_500",
      "NETWORK_ERROR",
      "TIMEOUT",
      "REQUEST_CANCELLED",
    ])("propage une erreur %s", async (code) => {
      const error = new ApiError("Erreur GET", {
        code,
        cancelled: code === "REQUEST_CANCELLED",
      });

      apiClient.get.mockRejectedValueOnce(error);

      await expect(
        service(PROJECT_ID)
      ).rejects.toBe(error);

      expect(apiClient.get).toHaveBeenCalledTimes(1);
    });
  }
);

describe.each(RESOLUTION_SERVICES)(
  "Validation de la résolution pour %s",
  (section, service) => {
    it("utilise la résolution 1.0 par défaut", async () => {
      apiClient.get.mockResolvedValueOnce({
        data: {},
      });

      await service(PROJECT_ID);

      expect(apiClient.get).toHaveBeenCalledWith(
        `/projects/${PROJECT_ID}/${section}`,
        {
          params: { resolution: 1.0 },
          signal: undefined,
        }
      );
    });

    it.each([
      0.1,
      0.5,
      1.5,
      2,
      10,
    ])("accepte une résolution positive %s", async (resolution) => {
      apiClient.get.mockResolvedValueOnce({
        data: {},
      });

      await service(PROJECT_ID, resolution);

      expect(apiClient.get).toHaveBeenCalledWith(
        `/projects/${PROJECT_ID}/${section}`,
        {
          params: { resolution },
          signal: undefined,
        }
      );
    });

    it.each([
      0,
      -1,
      -0.5,
      NaN,
      Infinity,
      -Infinity,
      "1.0",
      "abc",
      null,
      true,
      {},
    ])("rejette une résolution invalide : %j", async (resolution) => {
      await expect(
        service(PROJECT_ID, resolution)
      ).rejects.toMatchObject({
        name: "ApiError",
        code: "INVALID_RESOLUTION",
      });

      expect(apiClient.get).not.toHaveBeenCalled();
    });

    it("utilise la résolution par défaut pour undefined", async () => {
      apiClient.get.mockResolvedValueOnce({
        data: {},
      });

      await service(PROJECT_ID, undefined);

      expect(
        apiClient.get.mock.calls[0][1].params.resolution
      ).toBe(1.0);
    });

    it("valide l'identifiant avant la résolution", async () => {
      await expect(
        service("invalid-id", -1)
      ).rejects.toMatchObject({
        code: "INVALID_PROJECT_ID",
      });

      expect(apiClient.get).not.toHaveBeenCalled();
    });
  }
);