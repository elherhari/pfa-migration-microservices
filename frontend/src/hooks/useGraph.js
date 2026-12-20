import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getGraph,
  getClustering,
} from "../services/projectService";

import { isValidProjectId } from "../utils/projectRoutes";

import { DEFAULT_RESOLUTION } from "../utils/clusteringUtils";

import {
  isValidClusteringResponse,
  INVALID_CLUSTERING_RESPONSE_MESSAGE,
} from "../utils/clusteringValidator";

import {
  isValidGraphResponse,
  hasMatchingGraphClustering,
  INVALID_GRAPH_RESPONSE_MESSAGE,
  INCONSISTENT_GRAPH_RESPONSE_MESSAGE,
} from "../utils/graphValidator";

import {
  buildGraphElements,
  getGraphSummary,
} from "../utils/graphUtils";

export const GRAPH_LOADING_ERROR =
  "Impossible de charger le graphe de dépendances.";

export function useGraph(
  projectId,
  resolution = DEFAULT_RESOLUTION
) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(null);

  const validParameters =
    isValidProjectId(projectId) &&
    Number.isFinite(resolution) &&
    resolution > 0;

  const request = useMemo(
    () => ({
      projectId,
      resolution,
      version,
    }),
    [projectId, resolution, version]
  );

  const reload = useCallback(() => {
    setVersion((previous) => previous + 1);
  }, []);

  useEffect(() => {
    if (!validParameters) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const [graph, clustering] = await Promise.all([
          getGraph(request.projectId, {
            signal: controller.signal,
          }),

          getClustering(
            request.projectId,
            request.resolution,
            {
              signal: controller.signal,
            }
          ),
        ]);

        if (!active || controller.signal.aborted) {
          return;
        }

        if (!isValidGraphResponse(graph, request.projectId)) {
          throw new Error(INVALID_GRAPH_RESPONSE_MESSAGE);
        }

        if (
          !isValidClusteringResponse(
            clustering,
            request.projectId,
            request.resolution
          )
        ) {
          throw new Error(INVALID_CLUSTERING_RESPONSE_MESSAGE);
        }

        if (!hasMatchingGraphClustering(graph, clustering)) {
          throw new Error(INCONSISTENT_GRAPH_RESPONSE_MESSAGE);
        }

        setState({
          request,
          data: {
            graph,
            clustering,
            elements: buildGraphElements(graph, clustering),
            summary: getGraphSummary(graph, clustering),
          },
          error: null,
        });
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setState({
          request,
          data: null,
          error:
            typeof error?.message === "string" && error.message
              ? error.message
              : GRAPH_LOADING_ERROR,
        });

        controller.abort();
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [request, validParameters]);

  if (!validParameters) {
    return {
      data: null,
      loading: false,
      error: null,
      reload,
    };
  }

  if (state?.request !== request) {
    return {
      data: null,
      loading: true,
      error: null,
      reload,
    };
  }

  return {
    data: state.data,
    loading: false,
    error: state.error,
    reload,
  };
}