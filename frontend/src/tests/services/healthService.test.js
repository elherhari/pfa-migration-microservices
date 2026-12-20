import { describe, it, expect, vi } from "vitest";

import apiClient from "../../services/apiClient.js";
import { ApiError } from "../../services/apiErrors.js";
import { checkHealth } from "../../services/healthService.js";

vi.mock("../../services/apiClient.js", () => ({
  default: {
    get: vi.fn(),
  },
}));

describe("checkHealth", () => {
  it("appelle le bon endpoint", async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { status: "UP" },
    });

    await checkHealth();

    expect(apiClient.get).toHaveBeenCalledTimes(1);

    expect(apiClient.get).toHaveBeenCalledWith(
      "/health",
      {
        timeout: 5000,
        signal: undefined,
      }
    );
  });

  it("retourne uniquement les données de la réponse", async () => {
    const data = { status: "UP" };

    apiClient.get.mockResolvedValueOnce({
      status: 200,
      data,
      headers: {},
    });

    expect(await checkHealth()).toEqual(data);
  });

  it("conserve une réponse DOWN", async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { status: "DOWN" },
    });

    expect(await checkHealth()).toEqual({
      status: "DOWN",
    });
  });

  it("transmet le signal d'annulation", async () => {
    const controller = new AbortController();

    apiClient.get.mockResolvedValueOnce({
      data: { status: "UP" },
    });

    await checkHealth({
      signal: controller.signal,
    });

    expect(apiClient.get).toHaveBeenCalledWith(
      "/health",
      {
        timeout: 5000,
        signal: controller.signal,
      }
    );
  });

  it.each([
    "NETWORK_ERROR",
    "TIMEOUT",
    "HTTP_503",
    "REQUEST_CANCELLED",
  ])("propage une erreur %s", async (code) => {
    const error = new ApiError("Erreur Health", {
      code,
      cancelled: code === "REQUEST_CANCELLED",
    });

    apiClient.get.mockRejectedValueOnce(error);

    await expect(checkHealth()).rejects.toBe(error);
  });

  it("ne relance pas automatiquement une requête échouée", async () => {
    apiClient.get.mockRejectedValueOnce(
      new ApiError("Backend indisponible", {
        code: "NETWORK_ERROR",
      })
    );

    await expect(checkHealth()).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    expect(apiClient.get).toHaveBeenCalledTimes(1);
  });
});