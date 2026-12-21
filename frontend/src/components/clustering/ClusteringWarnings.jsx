
import "../../styles/clustering.css";

import {
  TriangleAlert,
  ShieldCheck,
  Info,
} from "lucide-react";

import {
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClusteringWarnings({
  clustering,
}) {
  const { warnings } = clustering;

  const count = warnings.length;

  return (
    <section
      className="clustering-warnings-panel"
      aria-label="Avertissements de la décomposition"
    >
      <div className="clustering-section-header">
        <div className="clustering-section-icon">
          <TriangleAlert
            size={23}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2>Avertissements de la décomposition</h2>

          <p>
            Points de vigilance signalés par
            le moteur de décomposition.
          </p>
        </div>

        <span className="clustering-section-count">
          {formatNumber(count)}{" "}
          {count === 1
            ? "avertissement"
            : "avertissements"}
        </span>
      </div>

      {count === 0 ? (
        <div
          className="clustering-warnings-empty"
          role="status"
        >
          <ShieldCheck
            size={28}
            aria-hidden="true"
          />

          <div>
            <h3>Aucun avertissement signalé</h3>

            <p>
              Le moteur de décomposition n'a
              retourné aucun avertissement.
            </p>
          </div>
        </div>
      ) : (
        <ul
          className="clustering-warnings-list"
          aria-label="Liste des avertissements"
        >
          {warnings.map((warning, index) => (
            <li
              key={`${index}-${warning}`}
              className="clustering-warning-item"
            >
              <TriangleAlert
                size={21}
                aria-hidden="true"
              />

              <div>
                <h3>
                  Avertissement {index + 1}
                </h3>

                <p>{warning}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="clustering-section-information">
        <Info
          size={19}
          aria-hidden="true"
        />

        <p>
          L'absence d'avertissement ne garantit
          pas que la décomposition est optimale.
          Une validation architecturale et métier
          reste nécessaire.
        </p>
      </div>
    </section>
  );
}
