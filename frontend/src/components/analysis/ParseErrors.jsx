import {
  useId,
  useState,
} from "react";

import {
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  formatNumber,
} from "../../utils/analysisUtils";

export default function ParseErrors({
  errors = [],
}) {
  const [expanded, setExpanded] =
    useState(false);

  const errorListId = useId();

  const errorCount = errors.length;

  // Réinitialiser l'expansion lorsque toutes
  // les erreurs ont disparu.
  if (errorCount === 0 && expanded) {
    setExpanded(false);
  }

  if (errorCount === 0) {
    return (
      <section
        className="analysis-parse-status analysis-parse-success"
        aria-label="État du parsing"
      >
        <div className="analysis-parse-icon">
          <ShieldCheck
            size={26}
            aria-hidden="true"
          />
        </div>

        <div className="analysis-parse-content">
          <h2>
            Aucune erreur de parsing détectée
          </h2>

          <p>
            L'analyse syntaxique n'a signalé
            aucune erreur de parsing.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="analysis-parse-status analysis-parse-warning"
      aria-label="Avertissements de parsing"
    >
      <div className="analysis-parse-icon">
        <AlertTriangle
          size={26}
          aria-hidden="true"
        />
      </div>

      <div className="analysis-parse-content">
        <h2>
          {formatNumber(errorCount)}
          {" erreur(s) de parsing détectée(s)"}
        </h2>

        <p>
          Certains éléments du code source
          n'ont pas pu être analysés correctement.
          Les résultats disponibles peuvent
          être incomplets.
        </p>

        <button
          type="button"
          className="analysis-parse-toggle"
          aria-expanded={expanded}
          aria-controls={errorListId}
          onClick={() =>
            setExpanded((previous) => !previous)
          }
        >
          {expanded
            ? "Masquer les erreurs"
            : "Afficher les erreurs"}

          {expanded ? (
            <ChevronUp
              size={18}
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              size={18}
              aria-hidden="true"
            />
          )}
        </button>

        <div
          id={errorListId}
          hidden={!expanded}
        >
          <ol className="analysis-parse-error-list">
            {errors.map((error, index) => (
              <li key={`${index}-${error}`}>
                <pre>{error}</pre>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}