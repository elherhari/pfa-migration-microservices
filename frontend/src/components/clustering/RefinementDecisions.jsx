
import "../../styles/clustering.css";

import {
  GitMerge,
  ArrowRight,
  Info,
  CheckCircle,
} from "lucide-react";

import {
  formatNumber,
} from "../../utils/analysisUtils";

function formatRatio(value) {
  return new Intl.NumberFormat("fr-FR", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export default function RefinementDecisions({
  clustering,
}) {
  const decisions =
    clustering.refinementDecisions;

  return (
    <section
      className="refinement-decisions-panel"
      aria-label="Décisions de raffinement"
    >
      <div className="clustering-section-header">
        <div className="clustering-section-icon">
          <GitMerge
            size={23}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2>Décisions de raffinement</h2>

          <p>
            Historique des décisions prises
            pendant le raffinement automatique.
          </p>
        </div>

        <span className="clustering-section-count">
          {formatNumber(decisions.length)}{" "}
          {decisions.length === 1
            ? "décision"
            : "décisions"}
        </span>
      </div>

      {decisions.length === 0 ? (
        <div
          className="refinement-decisions-empty"
          role="status"
        >
          <CheckCircle
            size={28}
            aria-hidden="true"
          />

          <div>
            <h3>Aucune décision de raffinement</h3>

            <p>
              Aucune décision de raffinement
              n'est enregistrée dans ce résultat.
            </p>
          </div>
        </div>
      ) : (
        <div className="refinement-decisions-list">
          {decisions.map((decision, index) => (
            <article
              key={index}
              className="refinement-decision-card"
              aria-label={`Décision ${index + 1}`}
            >
              <div className="refinement-decision-header">
                <h3>Décision {index + 1}</h3>

                <span className="refinement-action">
                  {decision.action}
                </span>
              </div>

              <div className="refinement-relation">
                <div>
                  <span>Cluster concerné</span>

                  <strong>
                    {decision.cluster}
                  </strong>
                </div>

                <ArrowRight
                  size={21}
                  aria-hidden="true"
                />

                <div>
                  <span>Cluster cible</span>

                  <strong>
                    {decision.target ?? "Non applicable"}
                  </strong>
                </div>
              </div>

              <dl className="refinement-metrics">
                <div>
                  <dt>Cohésion du raffinement</dt>

                  <dd>
                    {formatRatio(decision.cohesion)}
                  </dd>
                </div>

                <div>
                  <dt>Dominance</dt>

                  <dd>
                    {formatRatio(decision.dominance)}
                  </dd>
                </div>
              </dl>

              <div className="refinement-reason">
                <h4>Justification</h4>

                <p>
                  {decision.reason ||
                    "Aucune justification disponible."}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="clustering-section-information">
        <Info
          size={19}
          aria-hidden="true"
        />

        <p>
          Les identifiants affichés correspondent
          aux clusters au moment du raffinement.
          Ils peuvent différer des identifiants
          de la partition finale. Les valeurs
          présentées sont celles du raffinement,
          et non les scores de l'évaluation globale.
        </p>
      </div>
    </section>
  );
}
