import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useLocation } from "react-router-dom";

import { ProjectContext } from "./ProjectContext";

import {
  getProjectRoute,
  isValidProjectId,
} from "../utils/projectRoutes";

const STORAGE_KEY = "microshift:currentProjectId";

function readStoredProjectId() {
  try {
    const storedId = localStorage.getItem(STORAGE_KEY);

    return isValidProjectId(storedId)
      ? storedId.toLowerCase()
      : null;
  } catch {
    return null;
  }
}

export default function ProjectProvider({ children }) {
  const location = useLocation();

  const projectRoute = getProjectRoute(location.pathname);

  const routeProjectId =
    projectRoute &&
    isValidProjectId(projectRoute.projectId)
      ? projectRoute.projectId.toLowerCase()
      : null;

  // Initialisation : l'UUID de l'URL est prioritaire.
  const [storedProjectId, setStoredProjectId] = useState(
    () => routeProjectId || readStoredProjectId()
  );

  const [previousRouteId, setPreviousRouteId] =
    useState(routeProjectId);

  // Synchronisation de l'état lors d'un changement de projet.
  if (routeProjectId !== previousRouteId) {
    setPreviousRouteId(routeProjectId);

    if (routeProjectId) {
      setStoredProjectId(routeProjectId);
    }
  }

  // L'identifiant présent dans l'URL reste prioritaire.
  const projectId = routeProjectId || storedProjectId;

  const setCurrentProject = useCallback((id) => {
    if (!isValidProjectId(id)) {
      return false;
    }

    setStoredProjectId(id.toLowerCase());

    return true;
  }, []);

  const clearCurrentProject = useCallback(() => {
    setStoredProjectId(null);
  }, []);

  // Synchronisation avec le stockage externe uniquement.
  useEffect(() => {
    try {
      if (projectId) {
        localStorage.setItem(STORAGE_KEY, projectId);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Le projet reste disponible en mémoire React.
    }
  }, [projectId]);

  return (
    <ProjectContext.Provider
      value={{
        projectId,
        hasProject: Boolean(projectId),
        setCurrentProject,
        clearCurrentProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}