
import "../../styles/clustering.css";

import {
  Boxes,
  Info,
} from "lucide-react";

import ClusterCard from "./ClusterCard";

import {
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClusterGrid({
  clustering,
  selectedClusterId = null,
  onSelectCluster,
}) {
  const {
    clusters,
    placements,
    clusterDependencies,
  } = clustering;

  const clusterCount = clusters.length;

  return (
    <section
      className="cluster-grid-section"
      aria-label="Clusters proposés"
    >
      <div className="cluster-grid-header">
        <div className="cluster-grid-header-main">
          <div className="cluster-grid-header-icon">
            <Boxes
              size={24}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2 className="cluster-grid-title">
              Microservices candidats
            </h2>

            <p className="cluster-grid-subtitle">
              Explorez les clusters proposés par
              la décomposition automatique.
            </p>
          </div>
        </div>

        <span className="cluster-grid-count">
          {formatNumber(clusterCount)}{" "}
          {clusterCount === 1
            ? "cluster"
            : "clusters"}
        </span>
      </div>

      {clusterCount === 0 ? (
        <div
          className="cluster-grid-empty"
          role="status"
        >
          <div className="cluster-grid-empty-icon">
            <Boxes
              size={32}
              aria-hidden="true"
            />
          </div>

          <h3>Aucun cluster proposé</h3>

          <p>
            Aucune communauté métier n'a été
            identifiée dans ce projet.
          </p>

          <p>
            Consultez la répartition des classes
            pour examiner les catégories détectées.
          </p>
        </div>
      ) : (
        <>
          <div className="cluster-grid-information">
            <Info
              size={18}
              aria-hidden="true"
            />

            <p>
              Les clusters représentent des
              microservices candidats. Leur
              pertinence doit être évaluée avant
              toute migration effective.
            </p>
          </div>

          <div className="cluster-grid">
            {clusters.map((cluster) => (
              <ClusterCard
                key={cluster.id}
                cluster={cluster}
                placements={placements}
                dependencies={clusterDependencies}
                selected={
                  selectedClusterId === cluster.id
                }
                onSelect={onSelectCluster}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
