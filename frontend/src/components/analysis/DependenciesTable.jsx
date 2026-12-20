import {
  useMemo,
  useState,
} from "react";

import {
  Network,
  Search,
  Filter,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ArrowDownUp,
  X,
} from "lucide-react";

import {
  filterDependencies,
  getDependencyKindLabel,
  getSimpleName,
  formatNumber,
} from "../../utils/analysisUtils";

export default function DependenciesTable({
  dependencies = [],
}) {
  const [search, setSearch] = useState("");
  const [selectedKind, setSelectedKind] =
    useState("ALL");

  const [sortOrder, setSortOrder] =
    useState("DESC");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableKinds = useMemo(() => {
    return [
      ...new Set(
        dependencies.flatMap((dependency) =>
          Object.keys(dependency.kinds ?? {})
        )
      ),
    ].sort((a, b) =>
      getDependencyKindLabel(a).localeCompare(
        getDependencyKindLabel(b)
      )
    );
  }, [dependencies]);
  // Réinitialiser une nature qui n'existe plus.
  if (
    selectedKind !== "ALL" &&
    !availableKinds.includes(selectedKind)
  ) {
    setSelectedKind("ALL");
    setPage(1);
  }

  const filteredDependencies = useMemo(() => {
    return filterDependencies(
      dependencies,
      search,
      selectedKind
    ).sort((a, b) => {
      const weightDifference =
        sortOrder === "DESC"
          ? b.weight - a.weight
          : a.weight - b.weight;

      return (
        weightDifference ||
        a.from.localeCompare(b.from) ||
        a.to.localeCompare(b.to)
      );
    });
  }, [
    dependencies,
    search,
    selectedKind,
    sortOrder,
  ]);

  const totalReferences = useMemo(() => {
    return dependencies.reduce(
      (total, dependency) =>
        total + dependency.weight,
      0
    );
  }, [dependencies]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDependencies.length / pageSize
    )
  );

  // Conserver définitivement une page valide.
  const currentPage = Math.min(page, totalPages);

  if (page !== currentPage) {
    setPage(currentPage);
  }

  const startIndex =
    (currentPage - 1) * pageSize;

  const visibleDependencies =
    filteredDependencies.slice(
      startIndex,
      startIndex + pageSize
    );

  function resetFilters() {
    setSearch("");
    setSelectedKind("ALL");
    setSortOrder("DESC");
    setPage(1);
  }

  return (
    <section className="analysis-panel">
      <div className="analysis-panel-header">
        <div className="analysis-panel-title">
          <div className="analysis-panel-icon">
            <Network
              size={23}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Dépendances détectées</h2>

            <p>
              Relations orientées entre les
              classes du monolithe.
            </p>
          </div>
        </div>

        <span className="analysis-panel-count">
          {formatNumber(dependencies.length)}
          {" dépendances"}
        </span>
      </div>

      <div className="analysis-dependency-summary">
        <article>
          <strong>
            {formatNumber(dependencies.length)}
          </strong>
          <span>Relations orientées</span>
        </article>

        <article>
          <strong>
            {formatNumber(totalReferences)}
          </strong>
          <span>Références détectées</span>
        </article>

        <article>
          <strong>
            {formatNumber(availableKinds.length)}
          </strong>
          <span>Natures de dépendances</span>
        </article>
      </div>

      <div className="analysis-table-toolbar">
        <div className="analysis-search-field">
          <Search
            size={19}
            aria-hidden="true"
          />

          <input
            type="search"
            aria-label="Rechercher une dépendance"
            placeholder="Classe source ou cible..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="analysis-filter-field">
          <Filter
            size={18}
            aria-hidden="true"
          />

          <select
            aria-label="Filtrer par nature de dépendance"
            value={selectedKind}
            onChange={(event) => {
              setSelectedKind(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">
              Toutes les natures
            </option>

            {availableKinds.map((kind) => (
              <option key={kind} value={kind}>
                {getDependencyKindLabel(kind)}
              </option>
            ))}
          </select>
        </div>

        <div className="analysis-filter-field">
          <ArrowDownUp
            size={18}
            aria-hidden="true"
          />

          <select
            aria-label="Trier les dépendances par poids"
            value={sortOrder}
            onChange={(event) => {
              setSortOrder(event.target.value);
              setPage(1);
            }}
          >
            <option value="DESC">
              Poids décroissant
            </option>

            <option value="ASC">
              Poids croissant
            </option>
          </select>
        </div>

        {(search ||
          selectedKind !== "ALL" ||
          sortOrder !== "DESC") && (
          <button
            type="button"
            className="analysis-secondary-button"
            onClick={resetFilters}
          >
            <X size={16} aria-hidden="true" />
            Réinitialiser
          </button>
        )}
      </div>

      <div
        className="analysis-results-count"
        aria-live="polite"
      >
        {formatNumber(filteredDependencies.length)}
        {" dépendance(s) sur "}
        {formatNumber(dependencies.length)}
      </div>

      {visibleDependencies.length === 0 ? (
        <div className="analysis-empty-state">
          <Network
            size={36}
            aria-hidden="true"
          />

          <h3>Aucune dépendance trouvée</h3>

          <p>
            Aucune relation ne correspond
            aux critères sélectionnés.
          </p>

          <button
            type="button"
            className="analysis-secondary-button"
            onClick={resetFilters}
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          <div className="analysis-table-wrapper">
            <table className="analysis-table analysis-dependencies-table">
              <thead>
                <tr>
                  <th scope="col">
                    Classe source
                  </th>

                  <th scope="col">
                    Relation
                  </th>

                  <th scope="col">
                    Classe cible
                  </th>

                  <th
                    scope="col"
                    aria-sort={
                      sortOrder === "DESC"
                        ? "descending"
                        : "ascending"
                    }
                  >
                    Poids
                  </th>

                  <th scope="col">
                    Natures de dépendance
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleDependencies.map(
                  (dependency) => (
                    <tr
                      key={
                        `${dependency.from}->${dependency.to}`
                      }
                    >
                      <td>
                        <strong
                          className="analysis-dependency-class"
                          title={dependency.from}
                        >
                          {getSimpleName(
                            dependency.from
                          )}
                        </strong>
                      </td>

                      <td>
                        <span className="analysis-dependency-arrow">
                          <ArrowRight
                            size={20}
                            aria-hidden="true"
                          />

                          <span>utilise</span>
                        </span>
                      </td>

                      <td>
                        <strong
                          className="analysis-dependency-class"
                          title={dependency.to}
                        >
                          {getSimpleName(
                            dependency.to
                          )}
                        </strong>
                      </td>

                      <td>
                        <span className="analysis-weight-badge">
                          {formatNumber(
                            dependency.weight
                          )}
                        </span>
                      </td>

                      <td>
                        <div className="analysis-dependency-kinds">
                          {Object.entries(
                            dependency.kinds ?? {}
                          )
                            .sort(
                              ([kindA, countA],
                               [kindB, countB]) =>
                                countB - countA ||
                                kindA.localeCompare(kindB)
                            )
                            .map(([kind, count]) => (
                              <span
                                key={kind}
                                className="analysis-kind-tag"
                                title={kind}
                              >
                                {getDependencyKindLabel(
                                  kind
                                )}
                                {" : "}
                                <strong>
                                  {formatNumber(count)}
                                </strong>
                              </span>
                            ))}
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          <div className="analysis-pagination">
            <div className="analysis-page-size">
              <label htmlFor="dependencies-page-size">
                Lignes par page :
              </label>

              <select
                id="dependencies-page-size"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(
                    Number(event.target.value)
                  );
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <span className="analysis-pagination-info">
              {startIndex + 1}
              {"–"}
              {Math.min(
                startIndex + pageSize,
                filteredDependencies.length
              )}
              {" sur "}
              {filteredDependencies.length}
            </span>

            <div className="analysis-pagination-controls">
              <button
                type="button"
                aria-label="Page précédente des dépendances"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
              >
                <ChevronLeft
                  size={19}
                  aria-hidden="true"
                />
              </button>

              <span>
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                aria-label="Page suivante des dépendances"
                disabled={
                  currentPage >= totalPages
                }
                onClick={() =>
                  setPage(currentPage + 1)
                }
              >
                <ChevronRight
                  size={19}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </>
      )}

      <p className="analysis-detail-note">
        Une relation A vers B signifie que la
        classe A utilise la classe B.
        Le poids représente le nombre total
        de références détectées par l'analyse
        statique, et non le poids de clustering.
      </p>
    </section>
  );
}