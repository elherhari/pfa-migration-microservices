import { describe, it, expect, vi } from "vitest";
import axios from "axios";

import apiClient from "../../services/apiClient.js";

import {
  ApiError,
  isCancelledError,
} from "../../services/apiErrors.js";

function createResponse(config, data) {
  return {
    data,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  };
}

describe("Configuration apiClient", () => {
  it("utilise la bonne URL de base", () => {
    expect(apiClient.defaults.baseURL).toBe("/api");
  });

  it("utilise un timeout de 60 secondes", () => {
    expect(apiClient.defaults.timeout).toBe(60000);
  });

  it("accepte les réponses JSON", () => {
  expect(
    apiClient.defaults.headers.Accept
  ).toBe("application/json");
});

  it("construit correctement une URL API", () => {
    expect(
      apiClient.getUri({ url: "/health" })
    ).toBe("/api/health");
  });
});

describe("Intercepteur de réponses Axios", () => {
  it("conserve une réponse réussie", async () => {
    const data = { status: "UP" };

    const adapter = vi.fn(async (config) =>
      createResponse(config, data)
    );

    const response = await apiClient.get("/health", {
      adapter,
    });

    expect(response.status).toBe(200);
    expect(response.data).toEqual(data);
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it("transmet la configuration à l'adaptateur", async () => {
    const adapter = vi.fn(async (config) =>
      createResponse(config, {})
    );

    await apiClient.get("/health", { adapter });

    const config = adapter.mock.calls[0][0];

    expect(config.baseURL).toBe("/api");
    expect(config.url).toBe("/health");
    expect(config.method).toBe("get");
    expect(config.timeout).toBe(60000);
    expect(config.headers.get("Accept")).toBe(
      "application/json"
    );
  });

  it("autorise un timeout spécifique", async () => {
    const adapter = vi.fn(async (config) =>
      createResponse(config, {})
    );

    await apiClient.get("/health", {
      adapter,
      timeout: 5000,
    });

    expect(
      adapter.mock.calls[0][0].timeout
    ).toBe(5000);
  });

  it("normalise une erreur HTTP 404", async () => {
    const adapter = vi.fn(async (config) => {
      throw new axios.AxiosError(
        "Not Found",
        "ERR_BAD_REQUEST",
        config,
        {},
        {
          status: 404,
          statusText: "Not Found",
          data: { error: "Projet introuvable." },
          headers: {},
          config,
        }
      );
    });

    await expect(
      apiClient.get("/projects/unknown", { adapter })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      code: "HTTP_404",
      message: "Projet introuvable.",
    });
  });

  it("normalise une erreur HTTP 500", async () => {
    const adapter = vi.fn(async (config) => {
      throw new axios.AxiosError(
        "Server Error",
        "ERR_BAD_RESPONSE",
        config,
        {},
        {
          status: 500,
          statusText: "Internal Server Error",
          data: { error: "Internal details" },
          headers: {},
          config,
        }
      );
    });

    await expect(
      apiClient.get("/health", { adapter })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      code: "HTTP_500",
      message: "Une erreur interne du serveur est survenue.",
    });
  });

  it("normalise une erreur réseau", async () => {
    const adapter = vi.fn(async () => {
      throw new axios.AxiosError(
        "Network Error",
        "ERR_NETWORK"
      );
    });

    await expect(
      apiClient.get("/health", { adapter })
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK_ERROR",
    });
  });

  it.each([
    "ECONNABORTED",
    "ETIMEDOUT",
  ])("normalise un timeout %s", async (code) => {
    const adapter = vi.fn(async () => {
      throw new axios.AxiosError("Timeout", code);
    });

    await expect(
      apiClient.get("/health", { adapter })
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "TIMEOUT",
    });
  });

  it("normalise une annulation Axios", async () => {
    const adapter = vi.fn(async () => {
      throw new axios.CanceledError("Annulation");
    });

    await expect(
      apiClient.get("/health", { adapter })
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "REQUEST_CANCELLED",
      cancelled: true,
    });
  });

  it("annule une requête avant son envoi", async () => {
    const controller = new AbortController();

    controller.abort();

    const adapter = vi.fn(async (config) =>
      createResponse(config, {})
    );

    await expect(
      apiClient.get("/health", {
        adapter,
        signal: controller.signal,
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "REQUEST_CANCELLED",
      cancelled: true,
    });

    expect(adapter).not.toHaveBeenCalled();
  });

  it("transmet le signal d'annulation", async () => {
    const controller = new AbortController();

    const adapter = vi.fn(async (config) =>
      createResponse(config, {})
    );

    await apiClient.get("/health", {
      adapter,
      signal: controller.signal,
    });

    expect(
      adapter.mock.calls[0][0].signal
    ).toBe(controller.signal);
  });

  it("normalise une annulation pendant une requête", async () => {
    const controller = new AbortController();

    const adapter = vi.fn((config) =>
      new Promise((resolve, reject) => {
        config.signal.addEventListener(
          "abort",
          () => {
            reject(
              new axios.CanceledError("Annulation")
            );
          },
          { once: true }
        );
      })
    );

    const request = apiClient.get("/health", {
      adapter,
      signal: controller.signal,
    });

    const assertion = expect(request).rejects.toMatchObject({
      code: "REQUEST_CANCELLED",
      cancelled: true,
    });

    controller.abort();

    await assertion;
  });

  it("conserve une ApiError déjà normalisée", async () => {
    const original = new ApiError("Erreur existante", {
      code: "CUSTOM_ERROR",
    });

    const adapter = vi.fn(async () => {
      throw original;
    });

    await expect(
      apiClient.get("/health", { adapter })
    ).rejects.toBe(original);
  });

  it("permet d'identifier une erreur annulée", async () => {
    const adapter = vi.fn(async () => {
      throw new axios.CanceledError();
    });

    const error = await apiClient
      .get("/health", { adapter })
      .catch((value) => value);

    expect(error).toBeInstanceOf(ApiError);
    expect(isCancelledError(error)).toBe(true);
  });
});