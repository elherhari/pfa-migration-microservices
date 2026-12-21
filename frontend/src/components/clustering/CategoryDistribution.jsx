import "../../styles/clustering.css";
import {
  ChartPie,
  Info,
} from "lucide-react";

import {
  getCategoryDistribution,
  getClusteringSummary,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
  calculatePercentage,
} from "../../utils/analysisUtils";

const CHART_RADIUS = 77;

const CHART_CIRCUMFERENCE =
  2 * Math.PI * CHART_RADIUS;

const percentageFormatter =
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

function formatPercentage(value) {
  return `${percentageFormatter.format(value)} %`;
}

/**
 * Construit les segments du graphique en anneau
 * à partir des effectifs réels des catégories.
 */
function buildChartSegments(distribution, total) {
  if (total === 0) {
    return [];
  }

  let offset = 0;

  return distribution
    .filter((item) => item.count > 0)
    .map((item) => {
      const length =
        (item.count / total) * CHART_CIRCUMFERENCE;

      const segment = {
        ...item,
        length,
        offset,
      };

      offset += length;

      return segment;
    });
}

/**
 * Présente la répartition des classes selon
 * les six catégories de placement.
 */
export default function CategoryDistribution({
  clustering,
}) {
  const distribution = getCategoryDistribution(
    clustering.placements
  );

  const summary = getClusteringSummary(clustering);

  const total = summary.nodeCount;

  const assignedPercentage = calculatePercentage(
    summary.assignedCount,
    total
  );

  const segments = buildChartSegments(
    distribution,
    total
  );

  return (
    <section
      className="category-distribution"
      aria-label="Répartition des classes"
    >
      <div className="category-distribution-header">
        <div className="category-distribution-header-icon">
          <ChartPie
            size={24}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2 className="category-distribution-title">
            Répartition des classes
          </h2>

          <p className="category-distribution-subtitle">
            Classification issue de la décomposition
            automatique
          </p>
        </div>
      </div>

      <div className="category-distribution-body">
        <div className="category-chart-container">
          <svg
            className="category-chart"
            viewBox="0 0 200 200"
            aria-hidden="true"
            focusable="false"
          >
            <circle
              className="category-chart-track"
              cx="100"
              cy="100"
              r={CHART_RADIUS}
              fill="none"
              strokeWidth="25"
            />

            {segments.map((segment) => (
              <circle
                key={segment.category}
                cx="100"
                cy="100"
                r={CHART_RADIUS}
                fill="none"
                stroke={segment.color}
                strokeWidth="25"
                strokeDasharray={
                  `${segment.length} ` +
                  `${CHART_CIRCUMFERENCE - segment.length}`
                }
                strokeDashoffset={-segment.offset}
                transform="rotate(-90 100 100)"
              />
            ))}

            <text
              x="100"
              y="97"
              textAnchor="middle"
              className="category-chart-total"
            >
              {formatNumber(total)}
            </text>

            <text
              x="100"
              y="119"
              textAnchor="middle"
              className="category-chart-label"
            >
              Classes analysées
            </text>
          </svg>
        </div>

        <ul
          className="category-distribution-list"
          aria-label="Détail des catégories de placement"
        >
          {distribution.map((item) => (
            <li
              key={item.category}
              className="category-distribution-item"
            >
              <div className="category-distribution-row">
                <span
                  className="category-distribution-dot"
                  style={{
                    backgroundColor: item.color,
                  }}
                  aria-hidden="true"
                />

                <span className="category-distribution-label">
                  {item.pluralLabel}
                </span>

                <strong className="category-distribution-count">
                  {formatNumber(item.count)}
                </strong>

                <span className="category-distribution-percentage">
                  {formatPercentage(item.percentage)}
                </span>
              </div>

              <div
                className="category-distribution-track"
                aria-hidden="true"
              >
                <div
                  className="category-distribution-fill"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>

              <p className="category-distribution-description">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="category-distribution-total">
        <span>Total des classes</span>

        <strong>{formatNumber(total)}</strong>
      </div>

      {total === 0 ? (
        <div
          className="category-distribution-notice"
          role="status"
        >
          <Info
            size={20}
            aria-hidden="true"
          />

          <p>
            Aucune classe à répartir dans ce projet.
          </p>
        </div>
      ) : (
        <div className="category-distribution-notice">
          <Info
            size={20}
            aria-hidden="true"
          />

          <p>
            <strong>
              {formatNumber(summary.assignedCount)}
            </strong>
            {" "}sur{" "}
            <strong>
              {formatNumber(total)}
            </strong>
            {" "}classes sont directement affectées
            aux clusters métier, soit{" "}
            <strong>
              {formatPercentage(assignedPercentage)}
            </strong>.
          </p>
        </div>
      )}
    </section>
  );
}
