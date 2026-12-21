import { useCallback, useEffect, useMemo, useState } from "react";
import { getMetrics } from "../services/projectService";
import { isValidProjectId } from "../utils/projectRoutes";
import { isValidMetricsResponse, INVALID_METRICS_RESPONSE_MESSAGE } from "../utils/metricsValidator";

export const METRICS_LOADING_ERROR = "Impossible de charger l'évaluation.";
export function useMetrics(projectId, resolution = 1) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(null);
  const valid = isValidProjectId(projectId) && Number.isFinite(resolution) && resolution > 0;
  const request = useMemo(() => ({ projectId, resolution, version }), [projectId, resolution, version]);
  const reload = useCallback(() => setVersion((previous) => previous + 1), []);

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    let active = true;
    async function load() {
      try {
        const data = await getMetrics(request.projectId, request.resolution, { signal: controller.signal });
        if (!active) return;
        if (!isValidMetricsResponse(data, request.projectId, request.resolution)) {
          throw new Error(INVALID_METRICS_RESPONSE_MESSAGE);
        }
        setState({ request, data, error: null });
      } catch (error) {
        if (!active) return;
        setState({ request, data: null, error: error?.message || METRICS_LOADING_ERROR });
      }
    }
    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [request, valid]);

  if (!valid) return { data: null, loading: false, error: null, reload };
  if (state?.request !== request) return { data: null, loading: true, error: null, reload };
  return { data: state.data, loading: false, error: state.error, reload };
}
