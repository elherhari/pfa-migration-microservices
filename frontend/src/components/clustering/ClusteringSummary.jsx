import "../../styles/clustering.css";
import {
  Boxes,
  Code,
  CheckCircle,
  Repeat,
} from "lucide-react";

import {
  getClusteringSummary,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../utils/analysisUtils";

/**
 * Présente les principaux indicateurs de la
 * décomposition automatique du monolithe.
 */
export default function ClusteringSummary({
  clustering,
}) {
  const summary = getClusteringSummary(clustering);

  const indicators = [
    {
      id: "clusters",
      label: "Clusters proposés",
      value: summary.clusterCount,
      description: "Microservices candidats",
      icon: Boxes,
      color: "primary",
    },
    {
      id: "core",
      label: "Classes métier",
      value: summary.coreCount,
      description: "Noyaux métier des clusters",
      icon: Code,
      color: "primary",
    },
    {
      id: "assigned",
      label: "Classes affectées",
      value: `${formatNumber(summary.assignedCount)} / ${formatNumber(summary.nodeCount)}`,
      description: "Classes métier et satellites",
      icon: CheckCircle,
      color: "success",
    },
    {
      id: "cycles",
      label: "Groupes cycliques",
      value: summary.cyclicGroupCount,
      description: "Groupes conservés dans les clusters",
      icon: Repeat,
      color: "warning",
    },
  ];

  return (
    <section
      className="clustering-summary"
      aria-label="Résumé de la décomposition"
    >
      <div className="clustering-summary-grid">
        {indicators.map((indicator) => {
          const Icon = indicator.icon;

          return (
            <article
              key={indicator.id}
              className="clustering-summary-card"
              aria-label={indicator.label}
            >
              <div
                className={
                  `clustering-summary-icon ` +
                  `clustering-summary-icon--${indicator.color}`
                }
              >
                <Icon
                  size={22}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>

              <div className="clustering-summary-content">
                <h3 className="clustering-summary-label">
                  {indicator.label}
                </h3>

                <p className="clustering-summary-value">
                  {typeof indicator.value === "number"
                    ? formatNumber(indicator.value)
                    : indicator.value}
                </p>

                <p className="clustering-summary-description">
                  {indicator.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
