import apiClient from "./apiClient";
import { ApiError } from "./apiErrors";
import { isValidProjectId } from "../utils/projectRoutes";

function validateProjectId(projectId) {
  if (!isValidProjectId(projectId)) {
    throw new ApiError(
      "L'identifiant du projet est invalide.",
      {
        code: "INVALID_PROJECT_ID",
      }
    );
  }

  return projectId.toLowerCase();
}

function validateResolution(resolution) {
  if (
    typeof resolution !== "number" ||
    !Number.isFinite(resolution) ||
    resolution <= 0
  ) {
    throw new ApiError(
      "La résolution doit être un nombre strictement positif et fini.",
      {
        code: "INVALID_RESOLUTION",
      }
    );
  }

  return resolution;
}

export function validateUploadFile(file)  {
  if (
    typeof File === "undefined" ||
    !(file instanceof File)
  ) {
    throw new ApiError(
      "Veuillez sélectionner un fichier.",
      {
        code: "INVALID_FILE",
      }
    );
  }

  if (!file.name.toLowerCase().endsWith(".zip")) {
    throw new ApiError(
      "Veuillez sélectionner une archive au format ZIP.",
      {
        code: "INVALID_FILE_TYPE",
      }
    );
  }

  if (file.size === 0) {
    throw new ApiError(
      "Le fichier sélectionné est vide.",
      {
        code: "EMPTY_FILE",
      }
    );
  }

  const maxSize = 100 * 1024 * 1024;

  if (file.size > maxSize) {
    throw new ApiError(
      "Le fichier dépasse la taille maximale de 100 Mo.",
      {
        code: "FILE_TOO_LARGE",
      }
    );
  }
}

export async function uploadProject(
  file,
  { signal, onUploadProgress } = {}
) {
  validateUploadFile(file);

  const formData = new FormData();

  formData.append("file", file);

  const response = await apiClient.post(
    "/projects/upload",
    formData,
    {
      timeout: 120000,
      signal,
      onUploadProgress,
    }
  );

  return response.data;
}

export async function getAnalysis(
  projectId,
  { signal } = {}
) {
  const id = validateProjectId(projectId);

  const response = await apiClient.get(
    `/projects/${id}/analysis`,
    { signal }
  );

  return response.data;
}

export async function getGraph(
  projectId,
  { signal } = {}
) {
  const id = validateProjectId(projectId);

  const response = await apiClient.get(
    `/projects/${id}/graph`,
    { signal }
  );

  return response.data;
}

export async function getClustering(
  projectId,
  resolution = 1.0,
  { signal } = {}
) {
  const id = validateProjectId(projectId);
  const validResolution = validateResolution(resolution);

  const response = await apiClient.get(
    `/projects/${id}/clustering`,
    {
      params: {
        resolution: validResolution,
      },
      signal,
    }
  );

  return response.data;
}

export async function getMetrics(
  projectId,
  resolution = 1.0,
  { signal } = {}
) {
  const id = validateProjectId(projectId);
  const validResolution = validateResolution(resolution);

  const response = await apiClient.get(
    `/projects/${id}/metrics`,
    {
      params: {
        resolution: validResolution,
      },
      signal,
    }
  );

  return response.data;
}