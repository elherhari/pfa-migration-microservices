import {
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import { ChevronDown } from "lucide-react";
import { useGraph } from "../hooks/useGraph";

import { isValidProjectId } from "../utils/projectRoutes";

import {
  GRAPH_CATEGORIES,
  EDGE_LABELS,
  getVisibleGraphIds,
} from "../utils/graphFilters";

import {
  EXTERNAL_CATEGORY_COLORS,
} from "../utils/graphUtils";

import GraphCanvas from "../components/graph/GraphCanvas";
import GraphSelectionDetails from "../components/graph/GraphSelectionDetails";

import "../styles/graph.css";

function GraphDisclosure({ label, children, active = false }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return (
    <div className="ms-graph-disclosure">
      <button
        type="button"
        className="ms-graph-disclosure-toggle"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((previous) => !previous)}
      >
        <span>{label}{active && <span className="ms-graph-active-filter"> · Filtre actif</span>}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={contentId} className="ms-graph-disclosure-content" hidden={!expanded}>
        {children}
      </div>
    </div>
  );
}

function GraphExplorer({ data }) {
  const canvasRef = useRef(null);
  const searchRef = useRef(null);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [clusterId, setClusterId] = useState("");
  const [edgeType, setEdgeType] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const { elements, summary } = data;

  const clusters = elements.filter(
    (element) => element.classes === "cluster"
  );

  const visibleIds = useMemo(
    () =>
      getVisibleGraphIds(elements, {
        query,
        category,
        clusterId,
        edgeType,
      }),
    [elements, query, category, clusterId, edgeType]
  );

  const visibleClasses = elements.filter(
    (element) =>
      element.classes.includes("java-class") &&
      visibleIds.has(element.data.id)
  );

  const visibleEdges = elements.filter(
    (element) =>
      element.group === "edges" &&
      visibleIds.has(element.data.id)
  );

  const selectedElement = elements.find(
    (element) =>
      element.data.id === selectedId &&
      visibleIds.has(selectedId)
  );

  function resetFilters() {
    setQuery("");
    setCategory("");
    setClusterId("");
    setEdgeType("");
    setSelectedId(null);
  }

  const statistics = [
    ["Classes", summary.nodeCount],
    ["Dépendances", summary.edgeCount],
    ["Clusters", summary.clusterCount],
  ];
  const additionalStatistics = [
    ["Groupes cycliques", summary.cyclicGroupCount],
    ["Classes isolées", summary.isolatedCount],
    ["Composantes", summary.connectedComponentCount],
  ];

  return (
    <>
      <div
        className="ms-graph-statistics"
        aria-label="Statistiques du graphe"
      >
        {statistics.map(([label, value]) => (
          <div className="ms-graph-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <GraphDisclosure label="Statistiques complémentaires">
        <div className="ms-graph-statistics" aria-label="Statistiques complémentaires du graphe">
          {additionalStatistics.map(([label, value]) => (
            <div className="ms-graph-stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </GraphDisclosure>

      {summary.nodeCount === 0 ? (
        <section className="ms-graph-state">
          <h2>Graphe vide</h2>

          <p>
            Aucune classe exploitable n'a été détectée
            dans ce projet.
          </p>
        </section>
      ) : (
        <section className="ms-graph-workspace">
          <div className="ms-graph-toolbar">
            <div className="ms-graph-filter">
              <label htmlFor="graph-search">
                Rechercher une classe
              </label>

              <input
                id="graph-search"
                ref={searchRef}
                type="search"
                placeholder="Nom, package, type..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedId(null);
                }}
              />
            </div>

            <div className="ms-graph-filter">
              <label htmlFor="graph-cluster">
                Cluster d'appartenance
              </label>

              <select
                id="graph-cluster"
                value={clusterId}
                onChange={(event) => {
                  setClusterId(event.target.value);
                  setSelectedId(null);
                }}
              >
                <option value="">Tous les clusters</option>

                {clusters.map(({ data: cluster }) => (
                  <option
                    key={cluster.id}
                    value={cluster.clusterId}
                  >
                    {cluster.clusterId} — {cluster.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ms-graph-filter">
              <label htmlFor="graph-edge-type">
                Dépendances
              </label>

              <select
                id="graph-edge-type"
                value={edgeType}
                onChange={(event) => {
                  setEdgeType(event.target.value);
                  setSelectedId(null);
                }}
              >
                <option value="">Toutes</option>

                {Object.entries(EDGE_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>

            <button type="button" onClick={resetFilters}>
              Réinitialiser les filtres
            </button>
          </div>

          <div className="ms-graph-controls">
            <span role="status">
              {visibleClasses.length} classes sur {summary.nodeCount}
              {" · "}
              {visibleEdges.length} dépendances sur {summary.edgeCount}
            </span>

            <div className="ms-graph-actions">
              <button
                type="button"
                onClick={() => canvasRef.current?.zoomIn()}
                aria-label="Agrandir le graphe"
              >
                +
              </button>

              <button
                type="button"
                onClick={() => canvasRef.current?.zoomOut()}
                aria-label="Réduire le graphe"
              >
                −
              </button>

              <button
                type="button"
                onClick={() => canvasRef.current?.fit()}
              >
                Recentrer
              </button>

              <button
                type="button"
                onClick={() => canvasRef.current?.reorganize()}
              >
                Réorganiser
              </button>
            </div>
          </div>

          <div className="ms-graph-legend">
            {clusters.map(({ data: cluster }) => (
              <span key={cluster.id}>
                <i
                  style={{
                    backgroundColor: cluster.color,
                  }}
                />

                {cluster.label}
              </span>
            ))}

            {GRAPH_CATEGORIES
              .filter(
                (item) =>
                  EXTERNAL_CATEGORY_COLORS[item.value]
              )
              .map((item) => (
                <span key={item.value}>
                  <i
                    style={{
                      backgroundColor:
                        EXTERNAL_CATEGORY_COLORS[item.value],
                    }}
                  />

                  {item.label}
                </span>
              ))}
          </div>

          <div className="ms-graph-edge-legend">
            <span>
              <i className="ms-graph-line internal" />
              Intra-clusters
            </span>

            <span>
              <i className="ms-graph-line external" />
              Inter-clusters
            </span>

            <span>
              <i className="ms-graph-line outside" />
              Hors clusters
            </span>

            <span>
              <i className="ms-graph-cycle-marker" />
              Classe cyclique
            </span>
          </div>

          <GraphDisclosure label="Filtres et inspection avancés" active={Boolean(category)}>
            <div className="ms-graph-inspection">
              <div className="ms-graph-filter">
                <label htmlFor="graph-category">
                  Catégorie
                </label>

                <select
                  id="graph-category"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setSelectedId(null);
                  }}
                >
                  <option value="">Toutes</option>

                  {GRAPH_CATEGORIES.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ms-graph-filter">
                <label htmlFor="graph-class-selection">
                  Classe à inspecter
                </label>

                <select
                  id="graph-class-selection"
                  value={
                    selectedElement?.classes.includes("java-class")
                      ? selectedId
                      : ""
                  }
                  onChange={(event) =>
                    setSelectedId(event.target.value || null)
                  }
                >
                  <option value="">Sélectionner une classe</option>

                  {visibleClasses.map(({ data: node }) => (
                    <option key={node.id} value={node.id}>
                      {node.classId}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ms-graph-filter">
                <label htmlFor="graph-edge-selection">
                  Dépendance à inspecter
                </label>

                <select
                  id="graph-edge-selection"
                  value={
                    selectedElement?.group === "edges"
                      ? selectedId
                      : ""
                  }
                  onChange={(event) =>
                    setSelectedId(event.target.value || null)
                  }
                >
                  <option value="">
                    Sélectionner une dépendance
                  </option>

                  {visibleEdges.map(({ data: edge }) => (
                    <option key={edge.id} value={edge.id}>
                      {edge.sourceLabel} → {edge.targetLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </GraphDisclosure>

          <div className="ms-graph-help">
            Molette : zoom · Glisser : déplacement ·
            Cliquer : consulter les détails
          </div>

          <div className={`ms-graph-content${selectedElement ? " ms-graph-content--selected" : ""}`}>
            <div className="ms-graph-visualization">
              <GraphCanvas
                ref={canvasRef}
                elements={elements}
                visibleIds={visibleIds}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />

              {visibleClasses.length === 0 && (
                <p className="ms-graph-empty-filter">
                  Aucune classe ne correspond aux filtres.
                </p>
              )}
            </div>

            {selectedElement && (
              <GraphSelectionDetails
                element={selectedElement}
                onClose={() => {
                  setSelectedId(null);
                  searchRef.current?.focus();
                }}
              />
            )}
          </div>
        </section>
      )}
    </>
  );
}

export default function GraphPage() {
  const { projectId } = useParams();

  const {
    data,
    loading,
    error,
    reload,
  } = useGraph(projectId);

  const validProject = isValidProjectId(projectId);

  return (
    <div className="ms-graph-page ms-graph-page--compact">
      <div className="ms-graph-page-header">
        <div>
          <span className="ms-graph-eyebrow">
            Visualisation architecturale
          </span>

          <h1>
            {validProject
              ? "Graphe de dépendances"
              : "Identifiant du projet invalide"}
          </h1>

          {validProject && (
            <p>
              Identifiant du projet : <code>{projectId}</code>
            </p>
          )}

          <p>
            Explorez les relations entre les classes Java
            et les microservices candidats.
          </p>
        </div>

        {validProject && (
          <button
            type="button"
            className="ms-graph-refresh"
            disabled={loading}
            onClick={reload}
          >
            Actualiser
          </button>
        )}
      </div>

      {!validProject ? (
        <section className="ms-graph-state" role="alert">
          <h2>Projet invalide</h2>

          <p>
            Importez un projet pour accéder à son graphe.
          </p>

          <Link to="/upload">Importer un projet</Link>
        </section>
      ) : loading ? (
        <section
          className="ms-graph-state"
          role="status"
        >
          <h2>Construction du graphe</h2>

          <p>Chargement des dépendances et des clusters...</p>
        </section>
      ) : error ? (
        <section
          className="ms-graph-state ms-graph-error"
          role="alert"
        >
          <h2>Impossible de charger le graphe</h2>

          <p>{error}</p>

          <button type="button" onClick={reload}>
            Réessayer
          </button>
        </section>
      ) : data ? (
        <GraphExplorer data={data} />
      ) : null}

      {validProject && (
        <nav
          className="ms-graph-navigation"
          aria-label="Navigation du projet"
        >
          <Link to={`/projects/${projectId}/clustering`}>
            Retour à la décomposition
          </Link>

          <Link to={`/projects/${projectId}/metrics`}>
            Continuer vers l'évaluation
          </Link>
        </nav>
      )}
    </div>
  );
}