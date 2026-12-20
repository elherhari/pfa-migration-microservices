
import "../../styles/clustering.css";

import { useId, useMemo, useState } from "react";

import {
  ArrowRight,
  ArrowLeftRight,
  GitBranch,
  Search,
  SearchX,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  Weight,
} from "lucide-react";

import {
  getClusterColor,
  getClusterDisplayName,
  formatWeight,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
  normalizeSearch,
} from "../../utils/analysisUtils";

const PAGE_SIZE = 8;

function ClusterBadge({ clusterId, clusters }) {
  const color = getClusterColor(clusterId);

  return (
    <span
      className="cluster-dependency-badge"
      style={{
        color: color.color,
        backgroundColor: color.background,
      }}
    >
      <strong>{clusterId}</strong>

      <span>
        {getClusterDisplayName(clusters, clusterId)}
      </span>
    </span>
  );
}

export default function ClusterDependenciesPanel({
  clustering,
}) {
  const searchId = useId();
  const sourceId = useId();
  const targetId = useId();
  const sortId = useId();

  const { clusters, clusterDependencies } = clustering;

  const [search, setSearch] = useState("");
  const [source, setSource] = useState("ALL");
  const [target, setTarget] = useState("ALL");
  const [sort, setSort] = useState("WEIGHT_DESC");
  const [page, setPage] = useState(1);

  const clusterIds = useMemo(
    () => new Set(clusters.map((cluster) => cluster.id)),
    [clusters]
  );

  if (source !== "ALL" && !clusterIds.has(source)) {
    setSource("ALL");
    setPage(1);
  }

  if (target !== "ALL" && !clusterIds.has(target)) {
    setTarget("ALL");
    setPage(1);
  }

  const totals = useMemo(() => {
    return clusterDependencies.reduce(
      (result, dependency) => ({
        edgeCount:
          result.edgeCount + dependency.edgeCount,
        weight:
          result.weight + dependency.weight,
      }),
      {
        edgeCount: 0,
        weight: 0,
      }
    );
  }, [clusterDependencies]);

  const filteredDependencies = useMemo(() => {
    const query = normalizeSearch(search);

    return clusterDependencies
      .filter((dependency) => {
        if (
          source !== "ALL" &&
          dependency.from !== source
        ) {
          return false;
        }

        if (
          target !== "ALL" &&
          dependency.to !== target
        ) {
          return false;
        }

        const searchableText = [
          dependency.from,
          dependency.to,
          getClusterDisplayName(
            clusters,
            dependency.from
          ),
          getClusterDisplayName(
            clusters,
            dependency.to
          ),
          ...dependency.examples,
        ].join(" ");

        return normalizeSearch(
          searchableText
        ).includes(query);
      })
      .sort((first, second) => {
        let comparison;

        switch (sort) {
          case "WEIGHT_ASC":
            comparison =
              first.weight - second.weight;
            break;

          case "EDGE_COUNT_DESC":
            comparison =
              second.edgeCount - first.edgeCount;
            break;

          case "SOURCE_ASC":
            comparison =
              first.from.localeCompare(second.from);
            break;

          default:
            comparison =
              second.weight - first.weight;
        }

        return (
          comparison ||
          first.from.localeCompare(second.from) ||
          first.to.localeCompare(second.to)
        );
      });
  }, [
    clusterDependencies,
    clusters,
    search,
    source,
    target,
    sort,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDependencies.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(page, totalPages);

  if (page !== currentPage) {
    setPage(currentPage);
  }

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const visibleDependencies =
    filteredDependencies.slice(
      startIndex,
      startIndex + PAGE_SIZE
    );

  const hasFilters =
    search !== "" ||
    source !== "ALL" ||
    target !== "ALL" ||
    sort !== "WEIGHT_DESC";

  function resetFilters() {
    setSearch("");
    setSource("ALL");
    setTarget("ALL");
    setSort("WEIGHT_DESC");
    setPage(1);
  }

  return (
    <section
      className="cluster-dependencies-panel"
      aria-label="Dépendances inter-clusters"
    >
      <div className="cluster-dependencies-header">
        <div className="cluster-dependencies-heading">
          <div className="cluster-dependencies-icon">
            <GitBranch
              size={23}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Dépendances inter-clusters</h2>

            <p>
              Explorez les relations orientées entre
              les microservices candidats.
            </p>
          </div>
        </div>
      </div>

      <div className="cluster-dependencies-summary">
        <article
          className="cluster-dependencies-stat"
          aria-label="Relations orientées"
        >
          <ArrowLeftRight
            size={21}
            aria-hidden="true"
          />

          <strong>
            {formatNumber(
              clusterDependencies.length
            )}
          </strong>

          <span>Relations orientées</span>
        </article>

        <article
          className="cluster-dependencies-stat"
          aria-label="Dépendances entre classes"
        >
          <Layers
            size={21}
            aria-hidden="true"
          />

          <strong>
            {formatNumber(totals.edgeCount)}
          </strong>

          <span>Dépendances entre classes</span>
        </article>

        <article
          className="cluster-dependencies-stat"
          aria-label="Poids inter-clusters"
        >
          <Weight
            size={21}
            aria-hidden="true"
          />

          <strong>
            {formatWeight(totals.weight)}
          </strong>

          <span>Poids inter-clusters</span>
        </article>
      </div>

      <div className="cluster-dependencies-filters">
        <div className="cluster-dependencies-filter">
          <label htmlFor={searchId}>
            Rechercher une dépendance
          </label>

          <div className="cluster-dependencies-search">
            <Search
              size={18}
              aria-hidden="true"
            />

            <input
              id={searchId}
              type="search"
              value={search}
              placeholder="Cluster, classe..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="cluster-dependencies-filter">
          <label htmlFor={sourceId}>
            Cluster source
          </label>

          <select
            id={sourceId}
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">
              Tous les clusters
            </option>

            {clusters.map((cluster) => (
              <option
                key={cluster.id}
                value={cluster.id}
              >
                {cluster.id} — {cluster.suggestedName}
              </option>
            ))}
          </select>
        </div>

        <div className="cluster-dependencies-filter">
          <label htmlFor={targetId}>
            Cluster cible
          </label>

          <select
            id={targetId}
            value={target}
            onChange={(event) => {
              setTarget(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">
              Tous les clusters
            </option>

            {clusters.map((cluster) => (
              <option
                key={cluster.id}
                value={cluster.id}
              >
                {cluster.id} — {cluster.suggestedName}
              </option>
            ))}
          </select>
        </div>

        <div className="cluster-dependencies-filter">
          <label htmlFor={sortId}>
            Trier par
          </label>

          <select
            id={sortId}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="WEIGHT_DESC">
              Poids décroissant
            </option>

            <option value="WEIGHT_ASC">
              Poids croissant
            </option>

            <option value="EDGE_COUNT_DESC">
              Nombre de dépendances
            </option>

            <option value="SOURCE_ASC">
              Cluster source
            </option>
          </select>
        </div>
      </div>

      {hasFilters && (
        <button
          type="button"
          className="cluster-dependencies-reset"
          onClick={resetFilters}
        >
          <RotateCcw
            size={16}
            aria-hidden="true"
          />

          Réinitialiser
        </button>
      )}

      <p
        className="cluster-dependencies-results"
        role="status"
      >
        {formatNumber(filteredDependencies.length)}
        {" "}
        {filteredDependencies.length === 1
          ? "résultat"
          : "résultats"}
        {" sur "}
        {formatNumber(clusterDependencies.length)}
      </p>

      {visibleDependencies.length === 0 ? (
        <div className="cluster-dependencies-empty">
          <SearchX
            size={36}
            aria-hidden="true"
          />

          <h3>
            {clusterDependencies.length === 0
              ? "Aucune dépendance inter-clusters"
              : "Aucun résultat trouvé"}
          </h3>

          <p>
            {clusterDependencies.length === 0
              ? "Aucune relation entre clusters n'est signalée dans cette décomposition."
              : "Modifiez votre recherche ou vos filtres."}
          </p>

          {hasFilters && (
            <button
              type="button"
              className="cluster-dependencies-reset"
              onClick={resetFilters}
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="cluster-dependencies-table-wrapper">
            <table
              className="cluster-dependencies-table"
              aria-label="Liste des dépendances inter-clusters"
            >
              <thead>
                <tr>
                  <th scope="col">Relation</th>
                  <th scope="col">Dépendances</th>
                  <th scope="col">Poids</th>
                  <th scope="col">Exemples</th>
                </tr>
              </thead>

              <tbody>
                {visibleDependencies.map(
                  (dependency) => (
                    <tr
                      key={JSON.stringify([
                        dependency.from,
                        dependency.to,
                      ])}
                    >
                      <td>
                        <div className="cluster-dependency-relation">
                          <ClusterBadge
                            clusterId={dependency.from}
                            clusters={clusters}
                          />

                          <ArrowRight
                            size={18}
                            aria-hidden="true"
                          />

                          <span className="cluster-dependency-direction">
                            vers
                          </span>

                          <ClusterBadge
                            clusterId={dependency.to}
                            clusters={clusters}
                          />
                        </div>
                      </td>

                      <td>
                        <strong className="cluster-dependency-edge-count">
                          {formatNumber(
                            dependency.edgeCount
                          )}
                        </strong>
                      </td>

                      <td>
                        <strong className="cluster-dependency-weight">
                          {formatWeight(
                            dependency.weight
                          )}
                        </strong>
                      </td>

                      <td>
                        {dependency.examples.length > 0 ? (
                          <ul className="cluster-dependency-examples">
                            {dependency.examples.map(
                              (example, index) => (
                                <li
                                  key={`${index}-${example}`}
                                >
                                  {example}
                                </li>
                              )
                            )}
                          </ul>
                        ) : (
                          <span className="cluster-dependency-no-example">
                            Aucun exemple disponible
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          <footer className="cluster-dependencies-pagination">
            <span>
              {formatNumber(startIndex + 1)}
              {" – "}
              {formatNumber(
                Math.min(
                  startIndex + PAGE_SIZE,
                  filteredDependencies.length
                )
              )}
              {" sur "}
              {formatNumber(
                filteredDependencies.length
              )}
            </span>

            <div className="cluster-dependencies-page-controls">
              <button
                type="button"
                aria-label="Page précédente"
                disabled={currentPage === 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
              >
                <ChevronLeft
                  size={18}
                  aria-hidden="true"
                />
              </button>

              <span aria-live="polite">
                Page {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                aria-label="Page suivante"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setPage(currentPage + 1)
                }
              >
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                />
              </button>
            </div>
          </footer>
        </>
      )}

      <div className="cluster-dependencies-information">
        <Info
          size={20}
          aria-hidden="true"
        />

        <div>
          <h3>Interprétation des dépendances</h3>

          <p>
            Une relation orientée représente les
            dépendances statiques détectées entre les
            classes de deux clusters distincts.
          </p>

          <p>
            Le poids agrège les dépendances pondérées.
            Il ne représente ni un nombre d'appels réseau
            ni une mesure du trafic réel.
          </p>

          <p>
            Les exemples affichés sont ceux fournis par
            le serveur et ne constituent pas
            nécessairement une liste exhaustive.
          </p>
        </div>
      </div>
    </section>
  );
}
