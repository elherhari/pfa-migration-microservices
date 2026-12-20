import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu, RefreshCw } from "lucide-react";

import { getPageLabel } from "../../utils/projectRoutes";
import { checkHealth } from "../../services/healthService";
import { isCancelledError } from "../../services/apiErrors";

export default function Header({ onMenuClick }) {
  const location = useLocation();

  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  const pageLabel = getPageLabel(location.pathname);

  useEffect(() => {
    const controller = new AbortController();

    checkHealth({
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setStatus(
            data?.status === "UP" ? "up" : "down"
          );
        }
      })
      .catch((error) => {
        if (
          !controller.signal.aborted &&
          !isCancelledError(error)
        ) {
          setStatus("down");
        }
      });

    return () => controller.abort();
  }, [attempt]);

  const labels = {
    loading: "Vérification...",
    up: "API connectée",
    down: "API indisponible",
  };

  function refreshStatus() {
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  }

  return (
    <header className="main-header">
      <div className="header-left">
        <button
          className="mobile-menu-button"
          onClick={onMenuClick}
          aria-label="Ouvrir le menu"
        >
          <Menu size={24} />
        </button>

        <div className="breadcrumb">
          <span>Espace de travail</span>
          <span>/</span>
          <strong>{pageLabel}</strong>
        </div>
      </div>

      <div className="header-right">
        <div
          className={`api-status status-${status}`}
          role="status"
        >
          <span className="status-dot" />
          {labels[status]}
        </div>

        <button
          className="icon-button"
          onClick={refreshStatus}
          disabled={status === "loading"}
          aria-label="Actualiser le statut du backend"
          title="Actualiser le statut"
        >
          <RefreshCw size={17} />
        </button>
      </div>
    </header>
  );
}