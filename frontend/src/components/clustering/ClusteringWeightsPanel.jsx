
import "../../styles/clustering.css";

import {
  Weight,
  Layers,
  ArrowLeftRight,
  Network,
  Info,
} from "lucide-react";

import {
  getWeightDistribution,
  formatWeight,
} from "../../utils/clusteringUtils";

const WEIGHT_DETAILS = {
  intra: {
    icon: Layers,
    description:
      "Poids des dépendances internes aux clusters.",
  },

  inter: {
    icon: ArrowLeftRight,
    description:
      "Poids des dépendances entre clusters distincts.",
  },

  outside: {
    icon: Network,
    description:
      "Poids des dépendances impliquant des classes non affectées exclusivement à un cluster.",
  },
};

function formatPercentage(value) {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export default function ClusteringWeightsPanel({
  clustering,
}) {
  const { weights } = clustering;

  const distribution =
    getWeightDistribution(weights);

  const hasWeights = weights.total > 0;

  return (
    <section
      className="clustering-weights-panel"
      aria-label="Répartition des poids"
    >
      <div className="clustering-weights-header">
        <div className="clustering-weights-heading">
          <div className="clustering-weights-icon">
            <Weight
              size={23}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Répartition des poids</h2>

            <p>
              Distribution des dépendances pondérées
              dans la décomposition proposée.
            </p>
          </div>
        </div>
      </div>

      <div className="clustering-weights-total">
        <span>Poids total des dépendances</span>

        <strong>
          {formatWeight(weights.total)}
        </strong>

        <p>
          Somme des poids intra-clusters,
          inter-clusters et hors clusters.
        </p>
      </div>

      {hasWeights ? (
        <div className="clustering-weights-visualization">
          <div
            className="clustering-weights-bar"
            aria-hidden="true"
          >
            {distribution
              .filter((item) => item.weight > 0)
              .map((item) => (
                <div
                  key={item.key}
                  className="clustering-weights-segment"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.color,
                  }}
                  title={`${item.label} : ${formatPercentage(
                    item.percentage
                  )} %`}
                />
              ))}
          </div>

          <div
            className="clustering-weights-legend"
            aria-hidden="true"
          >
            {distribution.map((item) => (
              <div
                key={item.key}
                className="clustering-weights-legend-item"
              >
                <span
                  className="clustering-weights-dot"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span>{item.label}</span>

                <strong>
                  {formatPercentage(
                    item.percentage
                  )} %
                </strong>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="clustering-weights-empty"
          role="status"
        >
          <Info
            size={22}
            aria-hidden="true"
          />

          <div>
            <h3>Aucun poids à répartir</h3>

            <p>
              Le poids total des dépendances est nul.
              Aucune proportion significative ne peut
              être calculée.
            </p>
          </div>
        </div>
      )}

      <div className="clustering-weights-grid">
        {distribution.map((item) => {
          const details = WEIGHT_DETAILS[item.key];

          const Icon = details.icon;

          return (
            <article
              key={item.key}
              className="clustering-weight-card"
              aria-label={item.label}
              style={{
                "--weight-color": item.color,
              }}
            >
              <div className="clustering-weight-card-header">
                <div className="clustering-weight-card-icon">
                  <Icon
                    size={22}
                    aria-hidden="true"
                  />
                </div>

                <h3>{item.label}</h3>
              </div>

              <div className="clustering-weight-card-values">
                <strong className="clustering-weight-value">
                  {formatWeight(item.weight)}
                </strong>

                <span className="clustering-weight-percentage">
                  {hasWeights
                    ? `${formatPercentage(
                        item.percentage
                      )} %`
                    : "N/A"}
                </span>
              </div>

              <div
                className="clustering-weight-progress"
                aria-hidden="true"
              >
                <div
                  className="clustering-weight-progress-fill"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>

              <p className="clustering-weight-description">
                {details.description}
              </p>
            </article>
          );
        })}
      </div>

      <div className="clustering-weights-information">
        <Info
          size={20}
          aria-hidden="true"
        />

        <div>
          <h3>Interprétation des poids</h3>

          <p>
            Les poids sont calculés selon la nature
            des dépendances statiques détectées
            entre les classes.
          </p>

          <p>
            Une proportion intra-clusters élevée
            indique une concentration plus importante
            des dépendances pondérées à l'intérieur
            des clusters.
          </p>

          <p>
            Ces proportions ne constituent pas
            directement les scores de cohésion,
            de couplage ou de qualité globale
            de la décomposition.
          </p>

          <p>
            Les pourcentages affichés sont arrondis
            à une décimale.
          </p>
        </div>
      </div>
    </section>
  );
}
