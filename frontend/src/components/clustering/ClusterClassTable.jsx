
import "../../styles/clustering.css";

import { useId, useMemo, useState } from "react";

import {
  Search,
  Code,
  ChevronLeft,
  ChevronRight,
  SearchX,
  RotateCcw,
} from "lucide-react";

import {
  getCategoryInfo,
  filterPlacements,
} from "../../utils/clusteringUtils";

import {
  getClassTypeInfo,
  formatNumber,
} from "../../utils/analysisUtils";

const PAGE_SIZE = 8;

export default function ClusterClassTable({
  placements,
  title = "Classes du cluster",
}) {
  const searchId = useId();
  const typeId = useId();
  const categoryId = useId();

  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedCategory, setSelectedCategory] =
    useState("ALL");

  const [page, setPage] = useState(1);

  const availableTypes = useMemo(
    () =>
      [...new Set(
        placements.map((placement) => placement.type)
      )].sort(),
    [placements]
  );

  const availableCategories = useMemo(
    () =>
      [...new Set(
        placements.map((placement) => placement.category)
      )].sort(),
    [placements]
  );

  if (
    selectedType !== "ALL" &&
    !availableTypes.includes(selectedType)
  ) {
    setSelectedType("ALL");
    setPage(1);
  }

  if (
    selectedCategory !== "ALL" &&
    !availableCategories.includes(selectedCategory)
  ) {
    setSelectedCategory("ALL");
    setPage(1);
  }

  const filteredPlacements = useMemo(() => {
    return filterPlacements(
      placements,
      search,
      selectedCategory,
      selectedType
    );
  }, [
    placements,
    search,
    selectedCategory,
    selectedType,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPlacements.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  if (page !== currentPage) {
    setPage(currentPage);
  }

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visiblePlacements = filteredPlacements.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const hasFilters =
    search !== "" ||
    selectedType !== "ALL" ||
    selectedCategory !== "ALL";

  function resetFilters() {
    setSearch("");
    setSelectedType("ALL");
    setSelectedCategory("ALL");
    setPage(1);
  }

  return (
    <section
      className="cluster-class-table-panel"
      aria-label={title}
    >
      <div className="cluster-class-table-header">
        <div className="cluster-class-table-heading">
          <Code size={22} aria-hidden="true" />

          <div>
            <h3>{title}</h3>

            <p>
              Consultez les classes et leurs catégories
              de placement.
            </p>
          </div>
        </div>

        <span className="cluster-class-table-count">
          {formatNumber(placements.length)}{" "}
          {placements.length === 1 ? "classe" : "classes"}
        </span>
      </div>

      <div className="cluster-class-table-filters">
        <div className="cluster-class-filter">
          <label htmlFor={searchId}>
            Rechercher une classe
          </label>

          <div className="cluster-class-search">
            <Search size={18} aria-hidden="true" />

            <input
              id={searchId}
              type="search"
              value={search}
              placeholder="Nom, package, type..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="cluster-class-filter">
          <label htmlFor={typeId}>
            Type de classe
          </label>

          <select
            id={typeId}
            value={selectedType}
            onChange={(event) => {
              setSelectedType(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">
              Tous les types
            </option>

            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {getClassTypeInfo(type).label}
              </option>
            ))}
          </select>
        </div>

        <div className="cluster-class-filter">
          <label htmlFor={categoryId}>
            Catégorie
          </label>

          <select
            id={categoryId}
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">
              Toutes les catégories
            </option>

            {availableCategories.map((category) => (
              <option
                key={category}
                value={category}
              >
                {getCategoryInfo(category).label}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            className="cluster-class-reset"
            onClick={resetFilters}
          >
            <RotateCcw
              size={16}
              aria-hidden="true"
            />

            Réinitialiser
          </button>
        )}
      </div>

      <p
        className="cluster-class-results"
        role="status"
      >
        {formatNumber(filteredPlacements.length)}{" "}
        {filteredPlacements.length === 1
          ? "résultat"
          : "résultats"}{" "}
        sur {formatNumber(placements.length)}
      </p>

      {filteredPlacements.length === 0 ? (
        <div className="cluster-class-empty">
          <SearchX
            size={32}
            aria-hidden="true"
          />

          <h4>
            {placements.length === 0
              ? "Aucune classe disponible"
              : "Aucun résultat trouvé"}
          </h4>

          <p>
            {placements.length === 0
              ? "Aucune classe ne correspond à cette section."
              : "Modifiez votre recherche ou vos filtres."}
          </p>

          {hasFilters && (
            <button
              type="button"
              className="cluster-class-reset"
              onClick={resetFilters}
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="cluster-class-table-wrapper">
            <table
              className="cluster-class-table"
              aria-label={`Liste — ${title}`}
            >
              <thead>
                <tr>
                  <th scope="col">Classe</th>
                  <th scope="col">Type</th>
                  <th scope="col">Catégorie</th>
                  <th scope="col">Justification</th>
                </tr>
              </thead>

              <tbody>
                {visiblePlacements.map((placement) => {
                  const typeInfo =
                    getClassTypeInfo(placement.type);

                  const categoryInfo =
                    getCategoryInfo(placement.category);

                  return (
                    <tr key={placement.id}>
                      <td>
                        <div className="cluster-class-identity">
                          <strong>
                            {placement.label}
                          </strong>

                          <small>
                            {placement.id}
                          </small>
                        </div>
                      </td>

                      <td>
                        <span className="cluster-class-type">
                          {typeInfo.label}
                        </span>
                      </td>

                      <td>
                        <span
                          className="cluster-class-category"
                          style={{
                            color: categoryInfo.color,
                            backgroundColor:
                              categoryInfo.background,
                          }}
                        >
                          {categoryInfo.label}
                        </span>
                      </td>

                      <td>
                        <span className="cluster-class-reason">
                          {placement.reason || "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <footer className="cluster-class-pagination">
            <span className="cluster-class-page-range">
              {formatNumber(startIndex + 1)}
              {" – "}
              {formatNumber(
                Math.min(
                  startIndex + PAGE_SIZE,
                  filteredPlacements.length
                )
              )}
              {" sur "}
              {formatNumber(filteredPlacements.length)}
            </span>

            <div className="cluster-class-page-controls">
              <button
                type="button"
                aria-label="Page précédente"
                disabled={currentPage === 1}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
              >
                <ChevronLeft
                  size={18}
                  aria-hidden="true"
                />
              </button>

              <span aria-live="polite">
                Page {formatNumber(currentPage)}
                {" / "}
                {formatNumber(totalPages)}
              </span>

              <button
                type="button"
                aria-label="Page suivante"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setPage((previous) =>
                    Math.min(totalPages, previous + 1)
                  )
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
    </section>
  );
}
