import { useCallback, useEffect, useMemo, useState } from "react";
import { getAnalysis, getGraph, getClustering, getMetrics } from "../services/projectService";
import { isValidProjectId } from "../utils/projectRoutes";
import { buildReport, isValidReportResponse, INVALID_REPORT_RESPONSE } from "../utils/reportUtils";

export function useReport(projectId, resolution = 1) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(null);
  const valid = isValidProjectId(projectId) && Number.isFinite(resolution) && resolution > 0;
  const request = useMemo(() => ({ projectId, resolution, version }), [projectId, resolution, version]);
  const reload = useCallback(() => setVersion((previous) => previous + 1), []);

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let active = true;
    async function load() {
      try {
        const [analysis, graph, clustering, metrics] = await Promise.all([
          getAnalysis(request.projectId, options),
          getGraph(request.projectId, options),
          getClustering(request.projectId, request.resolution, options),
          getMetrics(request.projectId, request.resolution, options),
        ]);
        if (!active) return;
        const source = { analysis, graph, clustering, metrics };
        if (!isValidReportResponse(source, request.projectId, request.resolution)) throw new Error(INVALID_REPORT_RESPONSE);
        setState({
          request,
          data: { ...source, report: buildReport(source), generatedAt: new Date().toISOString() },
          error: null,
        });
      } catch (error) {
        if (!active) return;
        setState({ request, data: null, error: error?.message || "Impossible de préparer le rapport." });
        controller.abort();
      }
    }
    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [valid, request]);

  if (!valid) return { loading: false, data: null, error: null, reload };
  if (state?.request !== request) return { loading: true, data: null, error: null, reload };
  return { loading: false, data: state.data, error: state.error, reload };
}
