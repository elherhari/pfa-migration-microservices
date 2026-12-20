import { useEffect, useState } from "react";
import axios from "axios";
import { Menu, RefreshCw } from "lucide-react";

export default function Header({ onMenuClick }) {
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    axios
      .get("/api/health", {
        signal: controller.signal,
        timeout: 5000,
      })
      .then((response) => {
        setStatus(
          response.data?.status === "UP" ? "up" : "down"
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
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
          <strong>Accueil</strong>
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