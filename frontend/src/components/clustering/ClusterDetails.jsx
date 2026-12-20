
import "../../styles/clustering.css";

import {
  Boxes,
  X,
  Code,
  Layers,
  Users,
  Repeat,
  ArrowDownLeft,
  ArrowUpRight,
  Info,
  MousePointerClick,
} from "lucide-react";

import ClusterClassTable from "./ClusterClassTable";
import ClusterCyclicGroups from "./ClusterCyclicGroups";

import {
  getClusterById,
  getClusterColor,
  getClusterStatistics,
  getClusterPlacements,
  getSharedPlacementsForCluster,
  getClusterDependencyStatistics,
  formatWeight,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClusterDetails({
  clustering,
  selectedClusterId = null,
  onClose,
}) {
  const cluster = getClusterById(
    clustering.clusters,
    selectedClusterId
  );

  if (!cluster) {
    return (
      <section
        className="cluster-details-empty"
        aria-label="Détails du cluster"
      >
        <div className="cluster-details-empty-icon">
          <MousePointerClick
            size={32}
            aria-hidden="true"
          />
        </div>

        <h2>Aucun cluster sélectionné</h2>

        <p>
          Sélectionnez un cluster parmi les
          microservices candidats pour explorer
          sa composition et ses groupes cycliques.
        </p>
      </section>
    );
  }

  const color = getClusterColor(cluster.id);

  const statistics = getClusterStatistics(cluster);

  const assignedPlacements = getClusterPlacements(
    clustering.placements,
    cluster.id
  );

  const sharedPlacements =
    getSharedPlacementsForCluster(
      clustering.placements,
      cluster.id
    );

  const dependencyStatistics =
    getClusterDependencyStatistics(
      clustering.clusterDependencies,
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

  const dependencyIndicators = [
    {
      id: "incoming",
      label: "Dépendances entrantes",
      count: dependencyStatistics.incomingCount,
      weight: dependencyStatistics.incomingWeight,
      edgeCount:
        dependencyStatistics.incomingEdgeCount,
      icon: ArrowDownLeft,
    },
    {
      id: "outgoing",
      label: "Dépendances sortantes",
      count: dependencyStatistics.outgoingCount,
      weight: dependencyStatistics.outgoingWeight,
      edgeCount:
        dependencyStatistics.outgoingEdgeCount,
      icon: ArrowUpRight,
    },
  ];

  return (
    <section
      className="cluster-details"
      aria-label="Détails du cluster"
      style={{
        "--cluster-color": color.color,
        "--cluster-background": color.background,
      }}
    >
      <div className="cluster-details-header">
        <div className="cluster-details-header-main">
          <div className="cluster-details-header-icon">
            <Boxes
              size={28}
              aria-hidden="true"
            />
          </div>

          <div className="cluster-details-heading">
            <span className="cluster-details-id">
              {cluster.id}
            </span>

            <h2 className="cluster-details-title">
              {cluster.suggestedName}
            </h2>

            <p className="cluster-details-subtitle">
              Exploration du microservice candidat
            </p>
          </div>
        </div>

        <button
          type="button"
          className="cluster-details-close"
          aria-label="Fermer les détails du cluster"
          onClick={onClose}
        >
          <X
            size={20}
            aria-hidden="true"
          />

          <span>Fermer</span>
        </button>
      </div>

      <div className="cluster-details-overview">
        <div className="cluster-details-total">
          <span>Classes affectées au cluster</span>

          <strong>
            {formatNumber(statistics.totalCount)}
          </strong>

          <p>Classes métier et satellites</p>
        </div>

        <div className="cluster-details-indicators">
          {indicators.map((indicator) => {
            const Icon = indicator.icon;

            return (
              <article
                key={indicator.id}
                className={
                  `cluster-details-indicator ` +
                  `cluster-details-indicator--${indicator.color}`
                }
                aria-label={indicator.label}
              >
                <Icon
                  size={22}
                  aria-hidden="true"
                />

                <strong>
                  {formatNumber(indicator.value)}
                </strong>

                <span>{indicator.label}</span>
              </article>
            );
          })}
        </div>
      </div>

      <section
        className="cluster-details-dependencies"
        aria-label="Résumé des dépendances du cluster"
      >
        <h3>Dépendances inter-clusters</h3>

        <div className="cluster-details-dependency-grid">
          {dependencyIndicators.map((indicator) => {
            const Icon = indicator.icon;

            return (
              <article
                key={indicator.id}
                className="cluster-details-dependency-card"
                aria-label={indicator.label}
              >
                <div className="cluster-details-dependency-heading">
                  <Icon
                    size={22}
                    aria-hidden="true"
                  />

                  <h4>{indicator.label}</h4>
                </div>

                <dl className="cluster-details-dependency-values">
                  <div>
                    <dt>Clusters liés</dt>

                    <dd>
                      {formatNumber(indicator.count)}
                    </dd>
                  </div>

                  <div>
                    <dt>Dépendances entre classes</dt>

                    <dd>
                      {formatNumber(
                        indicator.edgeCount
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt>Poids total</dt>

                    <dd>
                      {formatWeight(indicator.weight)}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      <div className="cluster-details-information">
        <Info
          size={20}
          aria-hidden="true"
        />

        <p>
          Les classes partagées sont utilisées par
          plusieurs clusters. Elles ne sont pas
          comptabilisées parmi les classes
          directement affectées à ce cluster.
        </p>
      </div>

      <div className="cluster-details-content">
        <ClusterClassTable
          key={`${cluster.id}-assigned`}
          placements={assignedPlacements}
          title="Classes affectées au cluster"
        />

        <ClusterClassTable
          key={`${cluster.id}-shared`}
          placements={sharedPlacements}
          title="Classes partagées avec ce cluster"
        />

        <ClusterCyclicGroups
          key={`${cluster.id}-cycles`}
          cluster={cluster}
          placements={clustering.placements}
        />
      </div>
    </section>
  );
}
