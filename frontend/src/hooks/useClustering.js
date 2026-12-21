
import { useEffect, useState } from "react";

import { getClustering } from "../services/projectService";
import { isCancelledError } from "../services/apiErrors";

import { isValidProjectId } from "../utils/projectRoutes";

import {
  DEFAULT_RESOLUTION,
} from "../utils/clusteringUtils";

import {
  INVALID_CLUSTERING_RESPONSE_MESSAGE,
  isValidClusteringResponse,
} from "../utils/clusteringValidator";

/**
 * Vérifie que la résolution respecte le contrat
 * du backend : nombre fini strictement positif.
 */
function isValidResolution(resolution) {
  return (
    typeof resolution === "number" &&
    Number.isFinite(resolution) &&
    resolution > 0
  );
}

/**
 * Charge et valide la décomposition automatique
 * d'un projet pour une résolution donnée.
 *
 * Chaque changement de paramètres possède une
 * génération distincte afin d'éviter la réutilisation
 * involontaire d'un ancien résultat.
 */
export function useClustering(
  projectId,
  resolution = DEFAULT_RESOLUTION
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const validProjectId = isValidProjectId(projectId);
  const validResolution = isValidResolution(resolution);

  const canRequest =
    validProjectId && validResolution;

  const normalizedProjectId = validProjectId
    ? projectId.toLowerCase()
    : null;

  // Identité des paramètres courants.
  const parameterKey = canRequest
    ? `${normalizedProjectId}:${resolution}`
    : null;

  // Suivi des changements de paramètres.
  const [requestIdentity, setRequestIdentity] = useState(
    () => ({
      parameterKey,
      generation: 0,
    })
  );

  let generation = requestIdentity.generation;

  if (requestIdentity.parameterKey !== parameterKey) {
    generation += 1;

    setRequestIdentity({
      parameterKey,
      generation,
    });
  }

  // Une ancienne combinaison de paramètres ne peut
  // plus réutiliser la clé d'une requête précédente.
  const requestKey = canRequest
    ? `${parameterKey}:${attempt}:${generation}`
    : null;

  const currentResult =
    canRequest && result?.key === requestKey
      ? result
      : null;

  const data = currentResult?.data ?? null;

  const loading =
    canRequest && currentResult === null;

  let error = null;

  if (!validProjectId) {
    error = "L'identifiant du projet est invalide.";
  } else if (!validResolution) {
    error =
      "La résolution doit être un nombre fini strictement positif.";
  } else {
    error = currentResult?.error ?? null;
  }

  useEffect(() => {
    if (!canRequest) {
      return;
    }

    const controller = new AbortController();

    let active = true;

    async function loadClustering() {
      try {
        const response = await getClustering(
          normalizedProjectId,
          resolution,
          {
            signal: controller.signal,
          }
        );

        // Ignore les réponses obsolètes ou annulées.
        if (!active || controller.signal.aborted) {
          return;
        }

        if (
          !isValidClusteringResponse(
            response,
            normalizedProjectId,
            resolution
          )
        ) {
          setResult({
            key: requestKey,
            data: null,
            error: INVALID_CLUSTERING_RESPONSE_MESSAGE,
          });

          return;
        }

        setResult({
          key: requestKey,
          data: response,
          error: null,
        });
      } catch (requestError) {
        // Une annulation provoquée par le nettoyage
        // de l'effet ne doit pas modifier l'interface.
        if (!active || controller.signal.aborted) {
          return;
        }

        const message = isCancelledError(requestError)
          ? "La requête de décomposition a été annulée. Veuillez réessayer."
          : requestError?.message ||
            "Impossible de charger la décomposition du projet.";

        setResult({
          key: requestKey,
          data: null,
          error: message,
        });
      }
    }

    loadClustering();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    canRequest,
    normalizedProjectId,
    resolution,
    requestKey,
  ]);

  function reload() {
    setAttempt((previous) => previous + 1);
  }

  return {
    data,
    loading,
    error,
    reload,
  };
}
