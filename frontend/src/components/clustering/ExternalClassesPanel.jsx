
import "../../styles/clustering.css";

import {
  useId,
  useMemo,
  useState,
} from "react";

import {
  Layers,
  Share2,
  Shield,
  CircleHelp,
  LogIn,
  Search,
  SearchX,
  Info,
  RotateCcw,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import ExternalClassCard from "./ExternalClassCard";

import {
  getCategoryInfo,
  filterPlacements,
} from "../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../utils/analysisUtils";

const PAGE_SIZE = 6;

const EXTERNAL_CATEGORIES = [
  {
    key: "SHARED",
    label: "Classes partagées",
    icon: Share2,
    emptyMessage: "Aucune classe partagée.",
  },
  {
    key: "TRANSVERSAL",
    label: "Classes transversales",
    icon: Shield,
    emptyMessage: "Aucune classe transversale.",
  },
  {
    key: "ORPHAN",
    label: "Classes orphelines",
    icon: CircleHelp,
    emptyMessage: "Aucune classe orpheline.",
  },
  {
    key: "ENTRY_POINT",
    label: "Points d'entrée",
    icon: LogIn,
    emptyMessage: "Aucun point d'entrée identifié.",
  },
];

export default function ExternalClassesPanel({
  clustering,
}) {
  const searchId = useId();

  const [selectedCategory, setSelectedCategory] =
    useState("ALL");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const externalPlacements = useMemo(
    () => [
      ...clustering.sharedClasses,
      ...clustering.transversalClasses,
      ...clustering.orphanClasses,
      ...clustering.entryPoints,
    ],
    [clustering]
  );

  const categories = useMemo(
    () =>
      EXTERNAL_CATEGORIES.map((category) => ({
        ...category,
        count: externalPlacements.filter(
          (placement) =>
            placement.category === category.key
        ).length,
        info: getCategoryInfo(category.key),
      })),
    [externalPlacements]
  );

  const filteredPlacements = useMemo(
    () =>
      filterPlacements(
        externalPlacements,
        search,
        selectedCategory,
        "ALL"
      ),
    [
      externalPlacements,
      search,
      selectedCategory,
    ]
  );

  const totalCount = externalPlacements.length;

  const filteredCount = filteredPlacements.length;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCount / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  if (page !== currentPage) {
    setPage(currentPage);
  }

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const endIndex = Math.min(
    startIndex + PAGE_SIZE,
    filteredCount
  );

  const visiblePlacements =
    filteredPlacements.slice(
      startIndex,
      endIndex
    );

  const hasFilters =
    search !== "" ||
    selectedCategory !== "ALL";

  const activeCategory = categories.find(
    (category) =>
      category.key === selectedCategory
  );

  function selectCategory(category) {
    setSelectedCategory(category);
    setPage(1);
  }

  function resetFilters() {
    setSelectedCategory("ALL");
    setSearch("");
    setPage(1);
  }

  return (
    <section
      className="external-classes-panel"
      aria-label="Classes non affectées exclusivement"
    >
      <div className="external-classes-header">
        <div className="external-classes-heading">
          <div className="external-classes-header-icon">
            <Layers
              size={24}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>
              Classes non affectées exclusivement
            </h2>

            <p>
              Explorez les classes partagées,
              transversales, orphelines et les
              points d'entrée.
            </p>
          </div>
        </div>

        <span className="external-classes-total">
          {formatNumber(totalCount)}{" "}
          {totalCount === 1
            ? "classe"
            : "classes"}
        </span>
      </div>

      <div
        className="external-classes-summary"
        role="group"
        aria-label="Répartition des classes externes"
      >
        {categories.map((category) => {
          const CategoryIcon = category.icon;

          return (
            <button
              key={category.key}
              type="button"
              className={
                "external-category-card" +
                (
                  selectedCategory === category.key
                    ? " external-category-card--active"
                    : ""
                )
              }
              aria-pressed={
                selectedCategory === category.key
              }
              aria-label={
                `${category.label} : ${category.count}`
              }
              onClick={() =>
                selectCategory(category.key)
              }
              style={{
                "--external-category-color":
                  category.info.color,
                "--external-category-background":
                  category.info.background,
              }}
            >
              <span className="external-category-icon">
                <CategoryIcon
                  size={22}
                  aria-hidden="true"
                />
              </span>

              <strong>
                {formatNumber(category.count)}
              </strong>

              <span className="external-category-label">
                {category.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="external-classes-information">
        <Info
          size={19}
          aria-hidden="true"
        />

        <div>
          <strong>
            Interprétation des placements
          </strong>

          <p>
            Ces classes ne sont pas affectées
            exclusivement à un microservice
            candidat. Leur présence ne signifie
            pas qu'elles doivent être supprimées
            du projet.
          </p>
        </div>
      </div>

      <div className="external-classes-toolbar">
        <div
          className="external-classes-filters"
          role="group"
          aria-label="Filtrer par catégorie"
        >
          <button
            type="button"
            className={
              "external-filter-button" +
              (
                selectedCategory === "ALL"
                  ? " external-filter-button--active"
                  : ""
              )
            }
            aria-pressed={
              selectedCategory === "ALL"
            }
            onClick={() =>
              selectCategory("ALL")
            }
          >
            Toutes ({formatNumber(totalCount)})
          </button>

          {categories.map((category) => (
            <button
              key={category.key}
              type="button"
              className={
                "external-filter-button" +
                (
                  selectedCategory === category.key
                    ? " external-filter-button--active"
                    : ""
                )
              }
              aria-pressed={
                selectedCategory === category.key
              }
              onClick={() =>
                selectCategory(category.key)
              }
            >
              {category.label}{" "}
              ({formatNumber(category.count)})
            </button>
          ))}
        </div>

        <div className="external-classes-search">
          <label htmlFor={searchId}>
            Rechercher une classe externe
          </label>

          <div className="external-search-input">
            <Search
              size={18}
              aria-hidden="true"
            />

            <input
              id={searchId}
              type="search"
              placeholder="Nom, package, type..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            className="external-classes-reset"
            onClick={resetFilters}
          >
            <RotateCcw
              size={15}
              aria-hidden="true"
            />

            Réinitialiser
          </button>
        )}
      </div>

      <p
        className="external-classes-results"
        role="status"
      >
        {formatNumber(filteredCount)}{" "}
        {filteredCount === 1
          ? "résultat"
          : "résultats"}{" "}
        sur {formatNumber(totalCount)}
      </p>

      {filteredCount === 0 ? (
        <div className="external-classes-empty">
          {search.trim() !== "" ? (
            <>
              <SearchX
                size={36}
                aria-hidden="true"
              />

              <h3>Aucun résultat trouvé</h3>

              <p>
                Modifiez votre recherche ou
                sélectionnez une autre catégorie.
              </p>
            </>
          ) : (
            <>
              <CheckCircle
                size={36}
                aria-hidden="true"
              />

              <h3>
                {activeCategory
                  ? activeCategory.emptyMessage
                  : "Aucune classe externe."}
              </h3>

              <p>
                Aucune classe n'est signalée
                dans cette sélection.
              </p>
            </>
          )}

          {hasFilters && (
            <button
              type="button"
              className="external-classes-reset"
              onClick={resetFilters}
            >
              <RotateCcw
                size={15}
                aria-hidden="true"
              />

              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="external-classes-grid">
            {visiblePlacements.map((placement) => (
              <ExternalClassCard
                key={placement.id}
                placement={placement}
                clusters={clustering.clusters}
              />
            ))}
          </div>

          <footer className="external-classes-pagination">
            <span className="external-classes-page-range">
              {formatNumber(startIndex + 1)}
              {" – "}
              {formatNumber(endIndex)}
              {" sur "}
              {formatNumber(filteredCount)}
            </span>

            <div className="external-classes-page-controls">
              <button
                type="button"
                aria-label="Page précédente"
                disabled={currentPage === 1}
                onClick={() =>
                  setPage(
                    Math.max(1, currentPage - 1)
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
                disabled={
                  currentPage === totalPages
                }
                onClick={() =>
                  setPage(
                    Math.min(
                      totalPages,
                      currentPage + 1
                    )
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
