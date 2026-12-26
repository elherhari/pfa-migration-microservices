
import "../styles/clustering.css";
import "../styles/clustering-compact.css";

import { useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  Layers,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  LoaderCircle,
  TriangleAlert,
  Network,
  Info,
} from "lucide-react";

import { useClustering } from "../hooks/useClustering";

import {
  DEFAULT_RESOLUTION,
  getClusterById,
} from "../utils/clusteringUtils";

import {
  isValidProjectId,
  buildProjectPath,
} from "../utils/projectRoutes";

import ClusteringDisclosure from "../components/clustering/ClusteringDisclosure";

import ClusteringSummary from "../components/clustering/ClusteringSummary";

import ModularityPanel from "../components/clustering/ModularityPanel";

import CategoryDistribution from "../components/clustering/CategoryDistribution";

import ClusterGrid from "../components/clustering/ClusterGrid";

import ClusterDetails from "../components/clustering/ClusterDetails";

import ExternalClassesPanel from "../components/clustering/ExternalClassesPanel";

import ClusterDependenciesPanel from "../components/clustering/ClusterDependenciesPanel";

import ClusteringWeightsPanel from "../components/clustering/ClusteringWeightsPanel";

import ClusteringWarnings from "../components/clustering/ClusteringWarnings";

import RefinementDecisions from "../components/clustering/RefinementDecisions";

function ClusteringWorkspace({ projectId }) {
  const {
    data,
    loading,
    error,
    reload,
  } = useClustering(
    projectId,
    DEFAULT_RESOLUTION
  );

  const [
    selectedClusterId,
    setSelectedClusterId,
  ] = useState(null);

  const activeClusterId =
    data &&
    getClusterById(
      data.clusters,
      selectedClusterId
    )
      ? selectedClusterId
      : null;

  function handleReload() {
    setSelectedClusterId(null);
    reload();
  }

  return (
    <div className="clustering-page clustering-page--compact">
      <div className="clustering-page-header">
        <div className="clustering-page-heading">
          <div className="clustering-page-icon">
            <Layers
              size={28}
              aria-hidden="true"
            />
          </div>

          <div>
            <span className="clustering-page-eyebrow">
              Décomposition intelligente
            </span>

            <h1>Décomposition en microservices</h1>

            <p>
              Explorez les microservices candidats
              proposés à partir des dépendances
              de votre application monolithique.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="clustering-page-button"
          onClick={handleReload}
          disabled={loading}
        >
          <RefreshCw
            size={18}
            aria-hidden="true"
          />

          Actualiser
        </button>
      </div>

      <div className="clustering-page-project">
        <div>
          <span>Identifiant du projet</span>

          <code>{projectId}</code>
        </div>

        <div>
          <span>Algorithme</span>

          <strong>Louvain + raffinement</strong>
        </div>

        <div>
          <span>Résolution</span>

          <strong>1,0</strong>
        </div>
      </div>

      {loading ? (
        <section
          className="clustering-page-state"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle
            size={42}
            className="clustering-page-spinner"
            aria-hidden="true"
          />

          <h2>Décomposition en cours</h2>

          <p>
            Analyse des dépendances et identification
            des microservices candidats.
          </p>
        </section>
      ) : error ? (
        <section
          className="clustering-page-state clustering-page-state--error"
          role="alert"
        >
          <TriangleAlert
            size={42}
            aria-hidden="true"
          />

          <h2>Impossible de charger la décomposition</h2>

          <p>{error}</p>

          <button
            type="button"
            className="clustering-page-button clustering-page-button--primary"
            onClick={handleReload}
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
            />

            Réessayer
          </button>
        </section>
      ) : data ? (
        <div className="clustering-page-content">
          <div className="clustering-page-notice">
            <Info
              size={21}
              aria-hidden="true"
            />

            <div>
              <strong>
                Proposition de décomposition
              </strong>

              <p>
                Les clusters représentent des
                microservices candidats. Ils doivent
                être évalués et validés avant toute
                migration effective.
              </p>
            </div>
          </div>

          <ClusteringSummary clustering={data} />

          {data.warnings.length > 0 && (
            <ClusteringWarnings clustering={data} />
          )}

          <ModularityPanel clustering={data} />

          <ClusterGrid
            clustering={data}
            selectedClusterId={activeClusterId}
            onSelectCluster={setSelectedClusterId}
          />

          {activeClusterId && (
            <ClusterDetails
              clustering={data}
              selectedClusterId={activeClusterId}
              onClose={() => setSelectedClusterId(null)}
            />
          )}

          <ClusteringWeightsPanel clustering={data} />

          <div className="clustering-advanced">
            <h2>Analyse détaillée</h2>
            <ClusteringDisclosure label="Répartition détaillée des classes">
              <CategoryDistribution clustering={data} />
            </ClusteringDisclosure>
            <ClusteringDisclosure label={`Classes non affectées exclusivement (${data.sharedClasses.length + data.transversalClasses.length + data.orphanClasses.length + data.entryPoints.length})`}>
              <ExternalClassesPanel clustering={data} />
            </ClusteringDisclosure>
            <ClusteringDisclosure label={`Dépendances inter-clusters (${data.clusterDependencies.length})`}>
              <ClusterDependenciesPanel clustering={data} />
            </ClusteringDisclosure>
          </div>

          {data.refinementDecisions.length > 0 && (
            <RefinementDecisions clustering={data} />
          )}
        </div>
      ) : null}

      <div className="clustering-page-navigation">
        <Link
          to={buildProjectPath(
            projectId,
            "analysis"
          )}
          className="clustering-page-button"
        >
          <ArrowLeft
            size={18}
            aria-hidden="true"
          />

          Retour à l'analyse
        </Link>

        {data && data.nodeCount > 0 && (
          <Link
            to={buildProjectPath(
              projectId,
              "graph"
            )}
            className="clustering-page-button clustering-page-button--primary"
          >
            <Network
              size={18}
              aria-hidden="true"
            />

            Visualiser le graphe

            <ArrowRight
              size={18}
              aria-hidden="true"
            />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function ClusteringPage() {
  const { projectId } = useParams();

  if (!isValidProjectId(projectId)) {
    return (
      <div className="clustering-page">
        <section
          className="clustering-page-state clustering-page-state--error"
          role="alert"
        >
          <TriangleAlert
            size={42}
            aria-hidden="true"
          />

          <h1>Identifiant du projet invalide</h1>

          <p>
            Veuillez importer un projet valide
            pour accéder à sa décomposition.
          </p>

          <Link
            to="/upload"
            className="clustering-page-button clustering-page-button--primary"
          >
            Importer un projet
          </Link>
        </section>
      </div>
    );
  }

  const normalizedProjectId =
    projectId.toLowerCase();

  return (
    <ClusteringWorkspace
      key={normalizedProjectId}
      projectId={normalizedProjectId}
    />
  );
}
