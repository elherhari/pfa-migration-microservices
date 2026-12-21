import { useCallback, useEffect, useState } from "react";

import { getAnalysis } from "../services/projectService";
import { isCancelledError } from "../services/apiErrors";
import { isValidProjectId } from "../utils/projectRoutes";

import {
  isValidAnalysisResponse,
  INVALID_ANALYSIS_RESPONSE_MESSAGE,
} from "../utils/analysisValidator";

export default function useAnalysis(projectId) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const validProjectId = isValidProjectId(projectId);

  const requestKey = `${projectId}:${attempt}`;

  const currentResult =
    result?.requestKey === requestKey
      ? result
      : null;

  const data = currentResult?.data ?? null;

  const error = !validProjectId
    ? "L'identifiant du projet est invalide."
    : currentResult?.error ?? null;

  const loading =
    validProjectId && currentResult === null;

  useEffect(() => {
    if (!validProjectId) {
      return;
    }

    const controller = new AbortController();

    let active = true;

    async function loadAnalysis() {
      try {
        const response = await getAnalysis(projectId, {
          signal: controller.signal,
        });

        if (!active || controller.signal.aborted) {
          return;
        }

        if (!isValidAnalysisResponse(response, projectId)) {
          setResult({
            requestKey,
            data: null,
            error: INVALID_ANALYSIS_RESPONSE_MESSAGE,
          });

          return;
        }

        setResult({
          requestKey,
          data: response,
          error: null,
        });
      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setResult({
          requestKey,
          data: null,
          error: isCancelledError(err)
            ? "La requête d'analyse a été annulée. Veuillez réessayer."
            : err?.message ||
              "Impossible de récupérer l'analyse du projet.",
        });
      }
    }

    loadAnalysis();

    return () => {
      active = false;
      controller.abort();
    };
  }, [projectId, validProjectId, requestKey]);

  const reload = useCallback(() => {
    setAttempt((previous) => previous + 1);
  }, []);

  return {
    data,
    loading,
    error,
    reload,
  };
}