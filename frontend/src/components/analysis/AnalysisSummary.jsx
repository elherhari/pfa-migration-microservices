import {
  FileCode,
  Network,
  Layers,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import {
  formatNumber,
  getTypeDistribution,
} from "../../utils/analysisUtils";

export default function AnalysisSummary({ analysis }) {
  const typeCount = getTypeDistribution(
    analysis.countByType
  ).length;

  const errorCount =
    analysis.parseErrors?.length ?? 0;

  const indicators = [
    {
      label: "Classes analysées",
      value: analysis.classCount,
      description: "Classes Java détectées",
      icon: FileCode,
      color: "blue",
    },
    {
      label: "Dépendances",
      value: analysis.dependencyCount,
      description: "Relations entre les classes",
      icon: Network,
      color: "purple",
    },
    {
      label: "Types de classes",
      value: typeCount,
      description: "Catégories architecturales",
      icon: Layers,
      color: "cyan",
    },
    {
      label: "Erreurs de parsing",
      value: errorCount,
      description:
        errorCount === 0
          ? "Aucune erreur détectée"
          : "Des fichiers nécessitent une vérification",
      icon:
        errorCount === 0
          ? ShieldCheck
          : AlertTriangle,
      color:
        errorCount === 0
          ? "green"
          : "orange",
    },
  ];

  return (
    <section
      className="analysis-summary"
      aria-label="Indicateurs de l'analyse statique"
    >
      {indicators.map((indicator) => {
        const Icon = indicator.icon;

        return (
          <article
            key={indicator.label}
            className="analysis-stat-card"
          >
            <div className="analysis-stat-header">
              <div
                className={
                  `analysis-stat-icon ` +
                  `analysis-stat-icon-${indicator.color}`
                }
              >
                <Icon
                  size={24}
                  aria-hidden="true"
                />
              </div>

              <span className="analysis-stat-label">
                {indicator.label}
              </span>
            </div>

            <strong className="analysis-stat-value">
              {formatNumber(indicator.value)}
            </strong>

            <p className="analysis-stat-description">
              {indicator.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}