import { formatNumber, formatRatio, METRIC_LABELS } from "../../utils/metricsUtils";

export function MetricBar({ value, max = 1 }) {
  return (
    <div className="ms-metric-track" aria-hidden="true">
      <div className="ms-metric-fill" style={{ width: Number.isFinite(value) ? `${value / max * 100}%` : "0%" }} />
    </div>
  );
}

export default function MetricsOverview({ data }) {
  return (
    <section className="ms-metrics-overview" aria-label="Résumé de l'évaluation">
      <div className="ms-metrics-score">
        <p>Score structurel composite</p>
        <strong>{formatNumber(data.score.total)}{data.score.total !== null && <small> / 100</small>}</strong>
        <MetricBar value={data.score.total} max={100} />
        <p>{data.score.degenerate ? "Partition dégénérée : comparaison non pertinente." : "Indice structurel, pas un pourcentage de réussite de migration."}</p>
        <dl className="ms-metrics-kpis">
          <div><dt>Clusters</dt><dd>{data.clusterCount}</dd></div>
          <div><dt>Classes métier</dt><dd>{data.coreClassCount}</dd></div>
          <div><dt>Résolution</dt><dd>{formatNumber(data.resolution)}</dd></div>
        </dl>
      </div>
      <div className="ms-metrics-criteria">
        {data.score.criteria.map((criterion) => (
          <article className="ms-metrics-criterion" key={criterion.key}>
            <h3>{METRIC_LABELS[criterion.key] ?? criterion.label}</h3>
            <strong>{criterion.applicable ? formatRatio(criterion.value) : "N/A"}</strong>
            <MetricBar value={criterion.applicable ? criterion.value : null} />
            <p>Poids appliqué : {formatNumber(criterion.appliedWeight)} / 100{criterion.appliedWeight !== criterion.nominalWeight && <> · nominal : {formatNumber(criterion.nominalWeight)}</>}</p>
            {criterion.note ? <p className={criterion.lowSample ? "ms-metrics-warning" : undefined}>{criterion.note}</p> :
              criterion.lowSample && <p className="ms-metrics-warning">Échantillon faible : à interpréter avec prudence.</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
