import axios from "axios";

export class ApiError extends Error {
  constructor(
    message,
    {
      status = null,
      code = "UNKNOWN_ERROR",
      cancelled = false,
      cause = undefined,
    } = {}
  ) {
    super(message, { cause });

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.cancelled = cancelled;
  }
}

const HTTP_MESSAGES = {
  400: "La requête contient des paramètres invalides.",
  401: "Une authentification est nécessaire.",
  403: "Vous n'avez pas accès à cette ressource.",
  404: "Le projet ou la ressource est introuvable.",
  409: "Un conflit a été détecté.",
  413: "Le fichier est trop volumineux (max 100 Mo).",
  415: "Le format du fichier n'est pas pris en charge.",
  429: "Trop de requêtes. Veuillez réessayer plus tard.",
  500: "Une erreur interne du serveur est survenue.",
  502: "Le backend est temporairement indisponible.",
  503: "Le service est temporairement indisponible.",
  504: "Le serveur a dépassé le délai de réponse.",
};

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (
    axios.isCancel(error) ||
    error?.code === "ERR_CANCELED"
  ) {
    return new ApiError("Requête annulée.", {
      code: "REQUEST_CANCELLED",
      cancelled: true,
      cause: error,
    });
  }

  if (
    error?.code === "ECONNABORTED" ||
    error?.code === "ETIMEDOUT"
  ) {
    return new ApiError(
      "Le délai d'attente a été dépassé. Veuillez réessayer.",
      {
        code: "TIMEOUT",
        cause: error,
      }
    );
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      const backendMessage =
        typeof data?.error === "string" &&
        data.error.trim()
          ? data.error.trim()
          : null;

      const message =
        (status >= 400 && status < 500
          ? backendMessage
          : null) ||
        HTTP_MESSAGES[status] ||
        "Une erreur est survenue lors de la requête.";

      return new ApiError(message, {
        status,
        code: `HTTP_${status}`,
        cause: error,
      });
    }

    if (error.request || error.code === "ERR_NETWORK") {
      return new ApiError(
        "Impossible de communiquer avec le serveur. Vérifiez votre connexion et la disponibilité du backend.",
        {
          code: "NETWORK_ERROR",
          cause: error,
        }
      );
    }
  }

  return new ApiError(
    "Une erreur inattendue est survenue.",
    {
      code: "UNKNOWN_ERROR",
      cause: error,
    }
  );
}

export function isCancelledError(error) {
  return (
    error?.cancelled === true ||
    error?.code === "ERR_CANCELED" ||
    axios.isCancel(error)
  );
}