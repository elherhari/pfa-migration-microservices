import { BASELINE_LABELS, METRIC_LABELS, formatNumber as n, formatRatio as p, getWarnings } from "../../utils/metricsUtils";
import { MetricBar } from "./MetricsOverview";
import { Panel } from "./MetricsBreakdown";

export default function MetricsBaselines({ data }) {
  const warnings = getWarnings(data);
  return <>
    <Panel title="Comparaison avec les partitions de référence">
      <p>Comparaison structurelle selon les pondérations appliquées par le moteur. Les partitions non comparables sont identifiées.</p>
      <div className="ms-metrics-baseline-row"><strong>Décomposition proposée</strong><MetricBar value={data.score.total} max={100} /><b>{n(data.score.total)}</b></div>
      {data.baselines.map((baseline) => (
        <article className="ms-metrics-baseline" key={baseline.name}>
          <div className="ms-metrics-baseline-row"><strong>{BASELINE_LABELS[baseline.name] ?? baseline.name}</strong><MetricBar value={baseline.comparableWeights ? baseline.score : null} max={100} /><b>{n(baseline.score)}</b></div>
          <p>{baseline.clusterCount} cluster(s) · {baseline.comparableWeights ? "Pondérations comparables" : "Pondérations non comparables"}{baseline.degenerate ? " · partition dégénérée" : ""}</p>
          {baseline.drawsTotal !== null && <p>Tirages valides : {baseline.drawsUsed} / {baseline.drawsTotal} · moyenne : {n(baseline.mean)} · min : {n(baseline.min)} · max : {n(baseline.max)} · part dépassée : {p(baseline.shareBeaten)}</p>}
          <details><summary>Critères de référence</summary><dl className="ms-metrics-facts">{Object.entries(baseline.criteria).map(([key, value]) => <div key={key}><dt>{METRIC_LABELS[key] ?? key}</dt><dd>{p(value)}</dd></div>)}</dl></details>
        </article>
      ))}
    </Panel>
    <Panel title="Avertissements et hypothèses">
      {warnings.length ? <ul className="ms-metrics-warning-list">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul> : <p>Aucun avertissement signalé.</p>}
      <details><summary>Hypothèses et limites de l'évaluation</summary><ul>{data.assumptions.map((assumption, index) => <li key={index}>{assumption}</li>)}</ul></details>
    </Panel>
  </>;
}
