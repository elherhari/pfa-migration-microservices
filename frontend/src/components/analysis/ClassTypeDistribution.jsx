import {
  BarChart3,
  Layers,
} from "lucide-react";

import {
  getTypeDistribution,
  calculatePercentage,
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClassTypeDistribution({
  countByType,
  classCount,
}) {
  const distribution =
    getTypeDistribution(countByType);

  const maxCount = Math.max(
    1,
    ...distribution.map((item) => item.count)
  );

  return (
    <section className="analysis-panel">
      <div className="analysis-panel-header">
        <div className="analysis-panel-title">
          <div className="analysis-panel-icon">
            <BarChart3
              size={23}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Répartition des classes par type</h2>

            <p>
              Distribution des catégories
              architecturales détectées.
            </p>
          </div>
        </div>

        <span className="analysis-panel-count">
          {formatNumber(classCount)} classes
        </span>
      </div>

      {distribution.length === 0 ? (
        <div className="analysis-empty-state">
          <Layers
            size={36}
            aria-hidden="true"
          />

          <h3>Aucune classe à afficher</h3>

          <p>
            Aucune catégorie de classe
            n'a été détectée.
          </p>
        </div>
      ) : (
        <div className="analysis-distribution">
          {distribution.map((item) => {
            const percentage =
              calculatePercentage(
                item.count,
                classCount
              );

            const barWidth =
              (item.count / maxCount) * 100;

            return (
              <div
                key={item.type}
                className="analysis-distribution-row"
              >
                <div className="analysis-distribution-label">
                  <span
                    className="analysis-type-dot"
                    style={{
                      backgroundColor: item.color,
                    }}
                    aria-hidden="true"
                  />

                  <span>{item.label}</span>
                </div>

                <div
                  className="analysis-distribution-track"
                  aria-hidden="true"
                >
                  <div
                    className="analysis-distribution-bar"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>

                <strong className="analysis-distribution-count">
                  {formatNumber(item.count)}
                </strong>

                <span className="analysis-distribution-percent">
                  {percentage.toLocaleString(
                    "fr-FR",
                    {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    }
                  )}
                  {" %"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {distribution.length > 0 && (
        <div className="analysis-distribution-footer">
          <span>
            {distribution.length} types distincts
          </span>

          <strong>
            Total : {formatNumber(classCount)} classes
          </strong>
        </div>
      )}
    </section>
  );
}