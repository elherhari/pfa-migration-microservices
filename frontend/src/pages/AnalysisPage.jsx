import { useId, useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  FileCode,
  ChevronDown,
} from "lucide-react";

import useAnalysis from "../hooks/useAnalysis";

import {
  isValidProjectId,
} from "../utils/projectRoutes";

import AnalysisSummary from "../components/analysis/AnalysisSummary";
import ClassTypeDistribution from "../components/analysis/ClassTypeDistribution";
import ClassesTable from "../components/analysis/ClassesTable";
import ClassDetails from "../components/analysis/ClassDetails";
import DependenciesTable from "../components/analysis/DependenciesTable";
import ParseErrors from "../components/analysis/ParseErrors";

import NotFoundPage from "./NotFoundPage";

import "../styles/analysis.css";

function AnalysisWorkspace({ projectId }) {
  const {
    data,
    loading,
    error,
    reload,
  } = useAnalysis(projectId);

  const [selectedClassId, setSelectedClassId] =
    useState(null);
  const [dependenciesExpanded, setDependenciesExpanded] = useState(false);
  const dependencyPanelId = useId();

  const classes = data?.classes ?? [];
  const dependencies = data?.dependencies ?? [];
  const parseErrors = data?.parseErrors ?? [];

  const selectedClass =
    classes.find(
      (item) => item.fqn === selectedClassId
    ) ?? null;

  const hasClasses = classes.length > 0;
  const hasParseErrors = parseErrors.length > 0;

  function handleReload() {
    setSelectedClassId(null);
    setDependenciesExpanded(false);
    reload();
  }

  return (
    <div className="analysis-page">
      <section className="analysis-page-heading">
        <div>
          <div className="page-eyebrow">
            ESPACE PROJET — ÉTAPE 2
          </div>

          <h1>Analyse statique</h1>

          <p>
            Découvrez la structure, les classes
            et les dépendances de votre
            application monolithique Java.
          </p>
          <div className="analysis-project-identifier">
            <strong>Identifiant du projet :</strong>
            <code>{projectId}</code>
          </div>
        </div>

        <button
          type="button"
          className="analysis-secondary-button"
          onClick={handleReload}
          disabled={loading}
        >
          <RefreshCw
            size={18}
            className={
              loading ? "analysis-spin" : ""
            }
            aria-hidden="true"
          />

          Relancer l'analyse
        </button>
      </section>

      {loading && (
        <section
          className="analysis-panel analysis-state-panel"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="analysis-state-icon">
            <Loader2
              size={38}
              className="analysis-spin"
              aria-hidden="true"
            />
          </div>

          <h2>Analyse du code source en cours</h2>

          <p>
            JavaParser examine les classes Java,
            leurs annotations et leurs
            relations de dépendance.
          </p>

          <span className="analysis-muted-text">
            Veuillez patienter...
          </span>
        </section>
      )}

      {!loading && error && (
        <section
          className="analysis-panel analysis-state-panel"
          role="alert"
        >
          <div className="analysis-state-icon analysis-state-error">
            <AlertCircle
              size={38}
              aria-hidden="true"
            />
          </div>

          <h2>Impossible de réaliser l'analyse</h2>

          <p>{error}</p>

          <div className="analysis-state-actions">
            <Link
              to="/upload"
              className="analysis-secondary-button"
            >
              <ArrowLeft
                size={18}
                aria-hidden="true"
              />

              Retour à l'importation
            </Link>

            <button
              type="button"
              className="analysis-primary-button"
              onClick={handleReload}
            >
              <RefreshCw
                size={18}
                aria-hidden="true"
              />

              Réessayer
            </button>
          </div>
        </section>
      )}

      {!loading && !error && data && (
        <>
          <div
            className={
              `analysis-completion-status ` +
              (hasParseErrors
                ? "analysis-completion-warning"
                : hasClasses
                  ? "analysis-completion-success"
                  : "analysis-completion-neutral")
            }
            role="status"
          >
            {hasParseErrors ? (
              <AlertTriangle
                size={20}
                aria-hidden="true"
              />
            ) : hasClasses ? (
              <CheckCircle
                size={20}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                size={20}
                aria-hidden="true"
              />
            )}

            {hasParseErrors
              ? "Analyse terminée avec des erreurs de parsing"
              : hasClasses
                ? "Analyse statique terminée"
                : "Analyse terminée sans classe détectée"}
          </div>

          <AnalysisSummary analysis={data} />

          {hasParseErrors && <ParseErrors errors={parseErrors} />}

          {hasClasses && (
            <div className="analysis-compact-distribution">
              <ClassTypeDistribution
                countByType={data.countByType}
                classCount={data.classCount}
              />
            </div>
          )}

          {hasClasses ? (
            <>
              <ClassesTable
                classes={classes}
                selectedClassId={selectedClassId}
                onSelectClass={setSelectedClassId}
              />

              <ClassDetails
                classInfo={selectedClass}
                dependencies={dependencies}
                onClose={() =>
                  setSelectedClassId(null)
                }
              />

              <section className="analysis-dependency-explorer">
                <button
                  type="button"
                  className="analysis-secondary-button analysis-dependency-toggle"
                  aria-expanded={dependenciesExpanded}
                  aria-controls={dependencyPanelId}
                  onClick={() => setDependenciesExpanded((previous) => !previous)}
                >
                  <span>
                    {dependenciesExpanded
                      ? "Masquer les dépendances"
                      : "Afficher les dépendances"}
                  </span>
                  <ChevronDown size={20} aria-hidden="true" />
                </button>

                <div id={dependencyPanelId} hidden={!dependenciesExpanded}>
                  <DependenciesTable dependencies={dependencies} />
                </div>
              </section>
            </>
          ) : (
            <section className="analysis-panel analysis-state-panel">
              <div className="analysis-state-icon">
                <FileCode
                  size={38}
                  aria-hidden="true"
                />
              </div>

              <h2>Aucune classe Java détectée</h2>

              <p>
                Vérifiez le contenu de votre
                archive et les éventuelles
                erreurs de parsing avant de
                poursuivre la décomposition.
              </p>

              <Link
                to="/upload"
                className="analysis-primary-button"
              >
                Importer un autre projet
              </Link>
            </section>
          )}

          <section className="analysis-next-step">
            <div>
              <h2>
                Décomposition en microservices
              </h2>

              {hasParseErrors && (
                <p className="analysis-next-warning">
                  Attention : les erreurs de
                  parsing peuvent affecter la
                  qualité de la décomposition.
                </p>
              )}
            </div>

            {hasClasses ? (
              <Link
                className="analysis-primary-button"
                to={
                  `/projects/${projectId}/clustering`
                }
              >
                Continuer vers la décomposition

                <ArrowRight
                  size={19}
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <button
                type="button"
                className="analysis-primary-button"
                disabled
              >
                Continuer vers la décomposition

                <ArrowRight
                  size={19}
                  aria-hidden="true"
                />
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default function AnalysisPage() {
  const { projectId } = useParams();

  if (!isValidProjectId(projectId)) {
    return (
      <NotFoundPage
        title="Identifiant de projet invalide"
        description="L'identifiant fourni ne respecte pas le format UUID attendu."
      />
    );
  }

  return (
    <AnalysisWorkspace
      key={projectId}
      projectId={projectId}
    />
  );
}