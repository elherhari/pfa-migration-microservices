import { Upload, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import useProject from "../hooks/useProject";
import { buildProjectPath } from "../utils/projectRoutes";

export default function UploadPage() {
  const { projectId, hasProject } = useProject();

  return (
    <div className="workspace-page">
      <section className="page-heading">
        <div className="page-eyebrow">
          ÉTAPE 1 — IMPORTATION
        </div>

        <h1>Importer un projet</h1>

        <p>
          Importez votre application monolithique Java
          au format ZIP.
        </p>
      </section>

      <section className="workspace-panel">
        <div className="workspace-icon">
          <Upload size={36} />
        </div>

        <h2>Importation du code source</h2>

        <p>
          Cette interface accueillera le formulaire
          d'importation sécurisé des archives ZIP.
        </p>

        <span className="development-label">
          Interface en cours de développement
        </span>

        {hasProject && (
          <Link
            className="primary-link"
            to={buildProjectPath(projectId, "analysis")}
          >
            Reprendre le projet courant
            <ArrowRight size={18} />
          </Link>
        )}
      </section>
    </div>
  );
}