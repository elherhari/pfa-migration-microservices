
import "../../styles/clustering.css";

import {
  Boxes,
  Code,
  Layers,
  Repeat,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Users,
} from "lucide-react";

import {
  getClusterColor,
  getClusterStatistics,
  getClusterDependencyStatistics,
  getSharedPlacementsForCluster,
  formatWeight,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../utils/analysisUtils";

const percentageFormatter =
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

function formatPercentage(value) {
  return `${percentageFormatter.format(value)} %`;
}

export default function ClusterCard({
  cluster,
  placements,
  dependencies,
  selected = false,
  onSelect,
}) {
  const color = getClusterColor(cluster.id);

  const statistics = getClusterStatistics(cluster);

  const dependencyStatistics =
    getClusterDependencyStatistics(
      dependencies,
      cluster.id
    );

  const sharedPlacements =
    getSharedPlacementsForCluster(
      placements,
      cluster.id
    );

  const indicators = [
    {
      id: "core",
      label: "Classes métier",
      value: statistics.coreCount,
      icon: Code,
      color: "core",
    },
    {
      id: "satellites",
      label: "Classes satellites",
      value: statistics.satelliteCount,
      icon: Layers,
      color: "satellite",
    },
    {
      id: "shared",
      label: "Classes partagées",
      value: sharedPlacements.length,
      icon: Users,
      color: "shared",
    },
    {
      id: "cycles",
      label: "Groupes cycliques",
      value: statistics.cyclicGroupCount,
      icon: Repeat,
      color: "cycle",
    },
  ];

  return (
    <article
      className={
        `cluster-card${selected ? " cluster-card--selected" : ""}`
      }
      aria-label={`${cluster.id} — ${cluster.suggestedName}`}
      style={{
        "--cluster-color": color.color,
        "--cluster-background": color.background,
      }}
    >
      <div className="cluster-card-header">
        <div className="cluster-card-icon">
          <Boxes
            size={24}
            aria-hidden="true"
          />
        </div>

        <div className="cluster-card-heading">
          <span className="cluster-card-id">
            {cluster.id}
          </span>

          <h3 className="cluster-card-name">
            {cluster.suggestedName}
          </h3>

          <p className="cluster-card-subtitle">
            Microservice candidat
          </p>
        </div>
      </div>

      <div className="cluster-card-total">
        <span>Classes affectées</span>

        <strong>
          {formatNumber(statistics.totalCount)}
        </strong>
      </div>

      <div
        className="cluster-card-composition"
        aria-label="Composition du cluster"
      >
        <div
          className="cluster-card-composition-track"
          aria-hidden="true"
        >
          <div
            className="cluster-card-composition-core"
            style={{
              width: `${statistics.corePercentage}%`,
            }}
          />

          <div
            className="cluster-card-composition-satellite"
            style={{
              width: `${statistics.satellitePercentage}%`,
            }}
          />
        </div>

        <div className="cluster-card-composition-legend">
          <span>
            <span
              className="cluster-card-legend-dot cluster-card-legend-dot--core"
              aria-hidden="true"
            />

            Métier :{" "}
            {formatPercentage(
              statistics.corePercentage
            )}
          </span>

          <span>
            <span
              className="cluster-card-legend-dot cluster-card-legend-dot--satellite"
              aria-hidden="true"
            />

            Satellites :{" "}
            {formatPercentage(
              statistics.satellitePercentage
            )}
          </span>
        </div>
      </div>

      <div className="cluster-card-indicators">
        {indicators.map((indicator) => {
          const Icon = indicator.icon;

          return (
            <div
              key={indicator.id}
              className={
                `cluster-card-indicator ` +
                `cluster-card-indicator--${indicator.color}`
              }
              aria-label={indicator.label}
            >
              <Icon
                size={18}
                aria-hidden="true"
              />

              <div>
                <strong>
                  {formatNumber(indicator.value)}
                </strong>

                <span>{indicator.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="cluster-card-dependencies"
        aria-label="Dépendances inter-clusters"
      >
        <h4>Dépendances inter-clusters</h4>

        <div className="cluster-card-dependency">
          <ArrowDownLeft
            size={18}
            aria-hidden="true"
          />

          <div className="cluster-card-dependency-label">
            <span>Entrantes</span>

            <small>
              Poids :{" "}
              {formatWeight(
                dependencyStatistics.incomingWeight
              )}
            </small>
          </div>

          <strong>
            {formatNumber(
              dependencyStatistics.incomingCount
            )}
          </strong>
        </div>

        <div className="cluster-card-dependency">
          <ArrowUpRight
            size={18}
            aria-hidden="true"
          />

          <div className="cluster-card-dependency-label">
            <span>Sortantes</span>

            <small>
              Poids :{" "}
              {formatWeight(
                dependencyStatistics.outgoingWeight
              )}
            </small>
          </div>

          <strong>
            {formatNumber(
              dependencyStatistics.outgoingCount
            )}
          </strong>
        </div>
      </div>

      {statistics.cyclicGroupCount > 0 && (
        <div className="cluster-card-cycle-notice">
          <Repeat
            size={16}
            aria-hidden="true"
          />

          <span>
            {statistics.cyclicGroupCount === 1
              ? "Un groupe cyclique conservé"
              : `${formatNumber(
                  statistics.cyclicGroupCount
                )} groupes cycliques conservés`}
          </span>
        </div>
      )}

      <footer className="cluster-card-footer">
        <button
          type="button"
          className="cluster-card-button"
          aria-label={`Explorer ${cluster.id} — ${cluster.suggestedName}`}
          aria-pressed={selected}
          onClick={() => onSelect(cluster.id)}
        >
          <span>
            {selected
              ? "Cluster sélectionné"
              : "Explorer le cluster"}
          </span>

          <ArrowRight
            size={18}
            aria-hidden="true"
          />
        </button>
      </footer>
    </article>
  );
}
