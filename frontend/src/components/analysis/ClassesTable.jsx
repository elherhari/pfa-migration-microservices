import {
  useMemo,
  useState,
} from "react";

import {
  FileCode,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from "lucide-react";

import {
  filterClasses,
  getClassTypeInfo,
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClassesTable({
  classes = [],
  selectedClassId,
  onSelectClass,
}) {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] =
    useState("ALL");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableTypes = useMemo(() => {
    return [...new Set(
      classes.map((item) => item.type)
    )].sort();
  }, [classes]);
  // Réinitialiser un type qui n'existe plus.
  if (
    selectedType !== "ALL" &&
    !availableTypes.includes(selectedType)
  ) {
    setSelectedType("ALL");
    setPage(1);
  }


  const filteredClasses = useMemo(() => {
    return filterClasses(
      classes,
      search,
      selectedType
    ).sort((a, b) =>
      a.simpleName.localeCompare(b.simpleName) ||
      a.fqn.localeCompare(b.fqn)
    );
  }, [classes, search, selectedType]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredClasses.length / pageSize)
  );

  // Conserver définitivement une page valide.
  const currentPage = Math.min(page, totalPages);

  if (page !== currentPage) {
    setPage(currentPage);
  }

  const startIndex =
    (currentPage - 1) * pageSize;

  const visibleClasses = filteredClasses.slice(
    startIndex,
    startIndex + pageSize
  );

  function resetFilters() {
    setSearch("");
    setSelectedType("ALL");
    setPage(1);
  }

  return (
    <section className="analysis-panel">
      <div className="analysis-panel-header">
        <div className="analysis-panel-title">
          <div className="analysis-panel-icon">
            <FileCode size={23} aria-hidden="true" />
          </div>

          <div>
            <h2>Classes détectées</h2>
            <p>
              Explorez les classes Java identifiées
              dans le code source.
            </p>
          </div>
        </div>

        <span className="analysis-panel-count">
          {formatNumber(classes.length)} classes
        </span>
      </div>

      <div className="analysis-table-toolbar">
        <div className="analysis-search-field">
          <Search size={19} aria-hidden="true" />

          <input
            type="search"
            aria-label="Rechercher une classe"
            placeholder="Rechercher une classe..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="analysis-filter-field">
          <Filter size={18} aria-hidden="true" />

          <select
            aria-label="Filtrer par type de classe"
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

        {(search || selectedType !== "ALL") && (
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
        {formatNumber(filteredClasses.length)}
        {" classe(s) sur "}
        {formatNumber(classes.length)}
      </div>

      {visibleClasses.length === 0 ? (
        <div className="analysis-empty-state">
          <Search size={36} aria-hidden="true" />

          <h3>Aucune classe trouvée</h3>

          <p>
            Modifiez vos critères de recherche
            ou réinitialisez les filtres.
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
            <table className="analysis-table">
              <thead>
                <tr>
                  <th scope="col">Classe</th>
                  <th scope="col">Type</th>
                  <th scope="col">Nature</th>
                  <th scope="col">Méthodes</th>
                  <th scope="col">Lignes</th>
                  <th scope="col">Détails</th>
                </tr>
              </thead>

              <tbody>
                {visibleClasses.map((classInfo) => {
                  const typeInfo =
                    getClassTypeInfo(classInfo.type);

                  const isSelected =
                    selectedClassId === classInfo.fqn;

                  return (
                    <tr
                      key={classInfo.fqn}
                      className={
                        isSelected
                          ? "analysis-row-selected"
                          : ""
                      }
                    >
                      <td>
                        <div className="analysis-class-name">
                          <strong>
                            {classInfo.simpleName}
                          </strong>

                          <span title={classInfo.packageName}>
                            {classInfo.packageName ||
                              "Package par défaut"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className="analysis-type-badge"
                          style={{
                            color: typeInfo.color,
                            backgroundColor:
                              typeInfo.background,
                          }}
                        >
                          {typeInfo.label}
                        </span>
                      </td>

                      <td>{classInfo.kind}</td>

                      <td>
                        {formatNumber(
                          classInfo.methodCount
                        )}
                      </td>

                      <td>
                        {formatNumber(
                          classInfo.lineCount
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="analysis-detail-button"
                          title={
                            `Voir ${classInfo.simpleName}`
                          }
                          aria-label={
                            `Voir les détails de ${classInfo.fqn}`
                          }
                          aria-pressed={isSelected}
                          onClick={() =>
                            onSelectClass(classInfo.fqn)
                          }
                        >
                          <Eye
                            size={18}
                            aria-hidden="true"
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="analysis-pagination">
            <div className="analysis-page-size">
              <label htmlFor="classes-page-size">
                Lignes par page :
              </label>

              <select
                id="classes-page-size"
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
                filteredClasses.length
              )}
              {" sur "}
              {filteredClasses.length}
            </span>

            <div className="analysis-pagination-controls">
              <button
                type="button"
                aria-label="Page précédente"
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
                aria-label="Page suivante"
                disabled={currentPage >= totalPages}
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
    </section>
  );
}