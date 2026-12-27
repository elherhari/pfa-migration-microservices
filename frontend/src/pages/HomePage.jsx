import { Upload, ArrowRight, Info } from "lucide-react";
import { Link } from "react-router-dom";

import "../styles/home.css";

const workflow = [
  {
    title: "Importation",
    description: "Déposer le code source Java au format ZIP.",
  },
  {
    title: "Analyse statique",
    description: "Identifier les classes et leurs dépendances avec JavaParser.",
  },
  {
    title: "Décomposition",
    description: "Proposer des microservices candidats avec Louvain et le raffinement.",
  },
  {
    title: "Graphe interactif",
    description: "Explorer les dépendances et les groupes de classes.",
  },
  {
    title: "Évaluation",
    description: "Évaluer la cohésion, le couplage et les autres critères structurels.",
  },
  {
    title: "Aide à la décision",
    description: "Consulter les recommandations et identifier un candidat pilote à étudier.",
  },
  {
    title: "Rapport",
    description: "Exporter la synthèse de l'analyse et les recommandations en PDF.",
  },
];

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="page-heading">
        <h1>Vue d'ensemble</h1>
      </section>

      <section className="hero-section">
        <div className="hero-content">
          <h2>Du monolithe aux microservices</h2>
          <p>
            Analysez votre application monolithique Java et
            identifiez des microservices candidats.
          </p>

          <Link className="hero-button" to="/upload">
            <Upload size={19} aria-hidden="true" />
            Importer un projet ZIP
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="workflow-section" aria-labelledby="home-workflow-heading">
        <h2 id="home-workflow-heading">Parcours d'analyse et de décision</h2>
        <ol className="workflow-steps" role="list">
          {workflow.map(({ title, description }, index) => (
            <li className="workflow-step" key={title}>
              <span className="workflow-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="home-scope-note">
        <Info size={18} aria-hidden="true" />
        <p>
          MicroShift propose et évalue des microservices candidats.
          La plateforme ne génère pas automatiquement des microservices exécutables.
        </p>
      </div>
    </div>
  );
}
