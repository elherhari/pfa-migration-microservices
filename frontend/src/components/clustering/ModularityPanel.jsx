import "../../styles/clustering.css";
import ClusteringDisclosure from "./ClusteringDisclosure";
import {
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  SlidersHorizontal,
  GitMerge,
} from "lucide-react";

import {
  getClusteringSummary,
  formatModularity,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../utils/analysisUtils";

const MODULARITY_EPSILON = 1e-9;

/**
 * Détermine la variation de modularité après
 * le raffinement des clusters.
 */
function getVariationInfo(delta) {
  if (Math.abs(delta) <= MODULARITY_EPSILON) {
    return {
      type: "neutral",
      icon: Minus,
      value: formatModularity(0),
      message:
        "Modularité inchangée après raffinement.",
    };
  }

  if (delta > 0) {
    return {
      type: "positive",
      icon: TrendingUp,
      value: `+${formatModularity(delta)}`,
      message:
        "La modularité a augmenté après raffinement.",
    };
  }

  return {
    type: "negative",
    icon: TrendingDown,
    value: formatModularity(delta),
    message:
      "La modularité a diminué après raffinement.",
  };
}

/**
 * Présente la modularité initiale et finale,
 * leur variation et les paramètres associés.
 */
export default function ModularityPanel({
  clustering,
}) {
  const summary = getClusteringSummary(clustering);

  const variation = getVariationInfo(
    summary.modularityDelta
  );

  const VariationIcon = variation.icon;

  const hasCoreClasses = summary.coreCount > 0;

  const formattedResolution =
    new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 6,
    }).format(summary.resolution);

  return (
    <section
      className="modularity-panel"
      aria-label="Modularité de la décomposition"
    >
      <div className="modularity-header">
        <div className="modularity-header-icon">
          <ChartNoAxesCombined
            size={24}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2 className="modularity-title">
            Modularité de la décomposition
          </h2>

          <p className="modularity-subtitle">
            Qualité de la structure communautaire
          </p>
        </div>
      </div>

      <div className="modularity-values">
        <article
          className={
            "modularity-value-card " +
            "modularity-value-card--final"
          }
          aria-label="Modularité finale"
        >
          <h3>Modularité finale</h3>

          <p className="modularity-value">
            {formatModularity(
              summary.modularityFinal
            )}
          </p>

          <span className="modularity-value-description">
            Après raffinement
          </span>
        </article>
      </div>

      {!hasCoreClasses && (
        <div
          className="modularity-empty-notice"
          role="status"
        >
          <Info
            size={20}
            aria-hidden="true"
          />

          <div>
            <strong>
              Aucune classe métier détectée
            </strong>

            <p>
              Aucun cluster métier ne peut être
              proposé. Les valeurs de modularité
              ne permettent donc pas d'évaluer une
              décomposition métier.
            </p>
          </div>
        </div>
      )}

      <ClusteringDisclosure label="Détails de modularité et raffinement">
        <article
          className="modularity-value-card"
          aria-label="Modularité Louvain"
        >
          <h3>Modularité Louvain</h3>

          <p className="modularity-value">
            {formatModularity(
              summary.modularityLouvain
            )}
          </p>

          <span className="modularity-value-description">
            Avant raffinement
          </span>
        </article>
        <div
          className={
            `modularity-variation ` +
            `modularity-variation--${variation.type}`
          }
          aria-label="Variation de modularité"
        >
          <div className="modularity-variation-heading">
            <VariationIcon
              size={20}
              aria-hidden="true"
            />

            <span>Variation de modularité</span>

            <strong>{variation.value}</strong>
          </div>

          <p>{variation.message}</p>
        </div>

        <div className="modularity-parameters">
          <div className="modularity-parameter">
            <SlidersHorizontal
              size={18}
              aria-hidden="true"
            />

            <span>Résolution utilisée</span>

            <strong>{formattedResolution}</strong>
          </div>

          <div className="modularity-parameter">
            <GitMerge
              size={18}
              aria-hidden="true"
            />

            <span>Décisions de raffinement</span>

            <strong>
              {formatNumber(summary.refinementCount)}
            </strong>
          </div>
        </div>
        <div className="modularity-information">
          <Info
            size={20}
            aria-hidden="true"
          />

          <div>
            <h3>
              Comment interpréter la modularité ?
            </h3>

            <p>
              Une modularité plus élevée indique
              généralement une structure communautaire
              plus marquée dans le graphe.
            </p>

            <p>
              Une diminution après raffinement ne
              constitue pas nécessairement un échec,
              car le raffinement tient également
              compte de contraintes structurelles.
            </p>

            <p>
              La modularité ne représente ni un
              pourcentage de réussite ni une garantie
              de qualité de la migration.
            </p>
          </div>
        </div>
      </ClusteringDisclosure>
    </section>
  );
}
