import { describe, it, expect } from "vitest";
import axios from "axios";

import {
  ApiError,
  normalizeApiError,
  isCancelledError,
} from "../../services/apiErrors.js";

function createHttpError(status, data = {}) {
  return new axios.AxiosError(
    "HTTP error",
    status >= 500
      ? "ERR_BAD_RESPONSE"
      : "ERR_BAD_REQUEST",
    {},
    {},
    {
      status,
      data,
      headers: {},
      config: {},
      statusText: "",
    }
  );
}

describe("ApiError", () => {
  it("est une instance de Error", () => {
    const error = new ApiError("Erreur de test");

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe("ApiError");
    expect(error.message).toBe("Erreur de test");
  });

  it("utilise les valeurs par défaut", () => {
    const error = new ApiError("Erreur");

    expect(error.status).toBeNull();
    expect(error.code).toBe("UNKNOWN_ERROR");
    expect(error.cancelled).toBe(false);
    expect(error.cause).toBeUndefined();
  });

  it("conserve les propriétés personnalisées", () => {
    const cause = new Error("Cause originale");

    const error = new ApiError("Erreur personnalisée", {
      status: 404,
      code: "HTTP_404",
      cancelled: false,
      cause,
    });

    expect(error.status).toBe(404);
    expect(error.code).toBe("HTTP_404");
    expect(error.cancelled).toBe(false);
    expect(error.cause).toBe(cause);
  });
});

describe("normalizeApiError", () => {
  it("conserve une ApiError déjà normalisée", () => {
    const original = new ApiError("Erreur existante");

    expect(normalizeApiError(original)).toBe(original);
  });

  it("normalise une annulation Axios", () => {
    const original = new axios.CanceledError("Annulation");

    const error = normalizeApiError(original);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("REQUEST_CANCELLED");
    expect(error.cancelled).toBe(true);
    expect(error.message).toBe("Requête annulée.");
    expect(error.cause).toBe(original);
  });

  it("reconnaît le code ERR_CANCELED", () => {
    const error = normalizeApiError({
      code: "ERR_CANCELED",
    });

    expect(error.code).toBe("REQUEST_CANCELLED");
    expect(error.cancelled).toBe(true);
  });

  it.each([
    "ECONNABORTED",
    "ETIMEDOUT",
  ])("normalise un timeout %s", (code) => {
    const original = new axios.AxiosError(
      "Timeout",
      code
    );

    const error = normalizeApiError(original);

    expect(error.code).toBe("TIMEOUT");
    expect(error.status).toBeNull();
    expect(error.cancelled).toBe(false);
    expect(error.message).toContain(
      "Le délai d'attente a été dépassé"
    );
    expect(error.cause).toBe(original);
  });

  it.each([
    [400, "La requête contient des paramètres invalides."],
    [401, "Une authentification est nécessaire."],
    [403, "Vous n'avez pas accès à cette ressource."],
    [404, "Le projet ou la ressource est introuvable."],
    [409, "Un conflit a été détecté."],
    [413, "Le fichier est trop volumineux (max 100 Mo)."],
    [415, "Le format du fichier n'est pas pris en charge."],
    [429, "Trop de requêtes. Veuillez réessayer plus tard."],
    [500, "Une erreur interne du serveur est survenue."],
    [502, "Le backend est temporairement indisponible."],
    [503, "Le service est temporairement indisponible."],
    [504, "Le serveur a dépassé le délai de réponse."],
  ])("normalise une erreur HTTP %s", (status, message) => {
    const original = createHttpError(status);
    const error = normalizeApiError(original);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(status);
    expect(error.code).toBe(`HTTP_${status}`);
    expect(error.message).toBe(message);
    expect(error.cancelled).toBe(false);
    expect(error.cause).toBe(original);
  });

  it.each([400, 404, 409, 413])(
    "conserve le message backend pour HTTP %s",
    (status) => {
      const error = normalizeApiError(
        createHttpError(status, {
          error: "  Message du backend.  ",
        })
      );

      expect(error.message).toBe("Message du backend.");
    }
  );

  it.each([500, 502, 503, 504])(
    "ne présente pas le détail backend pour HTTP %s",
    (status) => {
      const error = normalizeApiError(
        createHttpError(status, {
          error: "Détail technique interne",
        })
      );

      expect(error.message).not.toContain(
        "Détail technique interne"
      );

      expect(error.code).toBe(`HTTP_${status}`);
    }
  );

  it.each([
    "",
    "   ",
    null,
    undefined,
    123,
    {},
  ])("ignore un message backend invalide : %j", (value) => {
    const error = normalizeApiError(
      createHttpError(400, { error: value })
    );

    expect(error.message).toBe(
      "La requête contient des paramètres invalides."
    );
  });

  it("gère une réponse sans données", () => {
    const error = normalizeApiError(
      createHttpError(404, null)
    );

    expect(error.code).toBe("HTTP_404");
    expect(error.message).toBe(
      "Le projet ou la ressource est introuvable."
    );
  });

  it("gère un statut HTTP non répertorié", () => {
    const error = normalizeApiError(
      createHttpError(418)
    );

    expect(error.status).toBe(418);
    expect(error.code).toBe("HTTP_418");
    expect(error.message).toBe(
      "Une erreur est survenue lors de la requête."
    );
  });

  it("normalise une erreur réseau Axios", () => {
    const original = new axios.AxiosError(
      "Network Error",
      "ERR_NETWORK"
    );

    const error = normalizeApiError(original);

    expect(error.code).toBe("NETWORK_ERROR");
    expect(error.status).toBeNull();
    expect(error.message).toContain(
      "Impossible de communiquer avec le serveur"
    );
    expect(error.cause).toBe(original);
  });

  it("gère une requête sans réponse", () => {
    const original = new axios.AxiosError(
      "No response",
      undefined,
      {},
      {}
    );

    expect(
      normalizeApiError(original).code
    ).toBe("NETWORK_ERROR");
  });

  it("gère une erreur Axios sans requête ni réponse", () => {
    const original = new axios.AxiosError(
      "Configuration error",
      "ERR_BAD_OPTION"
    );

    expect(
      normalizeApiError(original).code
    ).toBe("UNKNOWN_ERROR");
  });

  it.each([
    null,
    undefined,
    "Erreur",
    {},
    new Error("Erreur inattendue"),
  ])("normalise une erreur inconnue : %j", (original) => {
    const error = normalizeApiError(original);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("UNKNOWN_ERROR");
    expect(error.message).toBe(
      "Une erreur inattendue est survenue."
    );
    expect(error.cause).toBe(original);
  });
});

describe("isCancelledError", () => {
  it("reconnaît une ApiError annulée", () => {
    const error = new ApiError("Annulation", {
      code: "REQUEST_CANCELLED",
      cancelled: true,
    });

    expect(isCancelledError(error)).toBe(true);
  });

  it("reconnaît une annulation Axios", () => {
    expect(
      isCancelledError(new axios.CanceledError())
    ).toBe(true);
  });

  it("reconnaît le code ERR_CANCELED", () => {
    expect(
      isCancelledError({ code: "ERR_CANCELED" })
    ).toBe(true);
  });

  it.each([
    null,
    undefined,
    {},
    new Error("Erreur"),
    new ApiError("Timeout", { code: "TIMEOUT" }),
    { cancelled: false },
    { code: "HTTP_404" },
  ])("ne considère pas cette erreur comme annulée : %j", (error) => {
    expect(isCancelledError(error)).toBe(false);
  });
});