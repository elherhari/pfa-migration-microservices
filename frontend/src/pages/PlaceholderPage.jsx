import { Construction, ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import {
  PROJECT_SECTIONS,
  isValidProjectId,
} from "../utils/projectRoutes";

import NotFoundPage from "./NotFoundPage";

export default function PlaceholderPage({ sectionKey }) {
  const { projectId } = useParams();

  const section = PROJECT_SECTIONS.find(
    (item) => item.key === sectionKey
  );

  if (!section) {
    return <NotFoundPage />;
  }

  if (!isValidProjectId(projectId)) {
    return (
      <NotFoundPage
        title="Identifiant de projet invalide"
        description="L'identifiant fourni ne respecte pas le format UUID attendu."
      />
    );
  }

  return (
    <div className="workspace-page">
      <section className="page-heading">
        <div className="page-eyebrow">
          ESPACE PROJET
        </div>

        <h1>{section.title}</h1>
        <p>{section.description}</p>
      </section>

      <div className="project-identifier">
        <strong>Identifiant du projet :</strong>
        <code>{projectId}</code>
      </div>

      <section className="workspace-panel">
        <div className="workspace-icon">
          <Construction size={36} />
        </div>

        <h2>Fonctionnalité en cours d'intégration</h2>

        <p>
          La navigation est disponible. Les données
          réelles et les fonctionnalités seront intégrées
          dans les prochaines étapes.
        </p>

        <span className="development-label">
          Développement en cours
        </span>

        <Link className="primary-link" to="/">
          <ArrowLeft size={18} />
          Retour à l'accueil
        </Link>
      </section>
    </div>
  );
}