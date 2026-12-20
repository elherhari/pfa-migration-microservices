import {
  Upload,
  Network,
  FileCode,
  ChartBar,
  SlidersHorizontal,
  ArrowRight,
  Layers,
  FileText,
  Info,
} from "lucide-react";

import "../styles/home.css";

const features = [
  {
    icon: FileCode,
    title: "Analyse statique",
    description:
      "Identifier les classes Java, leurs rôles et leurs dépendances avec JavaParser.",
    color: "blue",
  },
  {
    icon: Network,
    title: "Graphe de dépendances",
    description:
      "Représenter les relations structurelles entre les classes avec JGraphT.",
    color: "purple",
  },
  {
    icon: Layers,
    title: "Décomposition intelligente",
    description:
      "Identifier des microservices candidats avec l'algorithme Louvain.",
    color: "green",
  },
  {
    icon: ChartBar,
    title: "Évaluation quantitative",
    description:
      "Mesurer la cohésion, le couplage et la qualité de la décomposition.",
    color: "orange",
  },
  {
    icon: SlidersHorizontal,
    title: "Aide à la décision",
    description:
      "Ajuster les propositions de décomposition et comparer les résultats.",
    color: "cyan",
  },
  {
    icon: FileText,
    title: "Rapport de migration",
    description:
      "Synthétiser les résultats et les recommandations de migration.",
    color: "pink",
  },
];

const workflow = [
  "Importer",
  "Analyser",
  "Décomposer",
  "Évaluer",
  "Valider",
];

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="page-heading">
        <div className="page-eyebrow">
          PLATEFORME D'ANALYSE ARCHITECTURALE
        </div>

        <h1>Vue d'ensemble</h1>

        <p>
          Analysez votre application monolithique Java et
          identifiez une décomposition adaptée vers les
          microservices.
        </p>
      </section>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-tag">
            <Network size={16} />
            Migration intelligente
          </div>

          <h2>
            Du monolithe aux microservices
          </h2>

          <p>
            Une approche fondée sur l'analyse statique,
            les graphes de dépendances et le clustering
            pour accompagner vos décisions architecturales.
          </p>

          <button
            className="hero-button"
            disabled
            title="Disponible après intégration de la page d'importation"
          >
            <Upload size={19} />
            Importer un projet ZIP
            <ArrowRight size={18} />
          </button>

          <small className="hero-note">
            Importation disponible à la prochaine étape
            d'intégration.
          </small>
        </div>

        <div className="hero-illustration" aria-hidden="true">
          <Network size={150} strokeWidth={1} />
        </div>
      </section>

      <section className="workflow-section">
        <h2>Processus de migration</h2>

        <div className="workflow-steps">
          {workflow.map((step, index) => (
            <div className="workflow-step" key={step}>
              <span className="workflow-number">
                {index + 1}
              </span>

              <span>{step}</span>

              {index < workflow.length - 1 && (
                <ArrowRight
                  size={17}
                  className="workflow-arrow"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="features-section">
        <div className="section-heading">
          <h2>Fonctionnalités de la plateforme</h2>

          <p>
            Une démarche complète d'analyse et d'aide
            à la décision architecturale.
          </p>
        </div>

        <div className="features-grid">
          {features.map(
            ({ icon: Icon, title, description, color }) => (
              <article className="feature-card" key={title}>
                <div className={`feature-icon icon-${color}`}>
                  <Icon size={25} />
                </div>

                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            )
          )}
        </div>
      </section>

      <section className="information-panel">
        <Info size={22} />

        <div>
          <h3>Une plateforme d'aide à la décision</h3>

          <p>
            MicroShift propose et évalue des microservices
            candidats. La plateforme ne génère pas
            automatiquement des microservices exécutables.
          </p>
        </div>
      </section>
    </div>
  );
}