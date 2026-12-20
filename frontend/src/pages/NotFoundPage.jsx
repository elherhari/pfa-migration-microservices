import { FileQuestion, House } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage({
  title = "Page introuvable",
  description = "La page demandée n'existe pas ou son adresse est incorrecte.",
}) {
  return (
    <div className="workspace-page">
      <section className="workspace-panel">
        <div className="workspace-icon">
          <FileQuestion size={42} />
        </div>

        <div className="error-code">404</div>

        <h1>{title}</h1>

        <p>{description}</p>

        <Link className="primary-link" to="/">
          <House size={18} />
          Retour à l'accueil
        </Link>
      </section>
    </div>
  );
}