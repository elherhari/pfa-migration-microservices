import { formatNumber as n, formatRatio as p } from "../../utils/metricsUtils";
import { Panel } from "../metrics/MetricsBreakdown";
import MetricsDisclosure from "../metrics/MetricsDisclosure";

export default function DecisionOverview({ data, decision }) {
  return <section className="ms-metrics-panel ms-decision-hero" aria-label="Synthèse de la décision">
      <div>
        <span className="ms-decision-status">{decision.assessable ? "Étude architecturale requise" : "Décomposition non évaluable"}</span>
        <h2>{decision.assessable ? "Valider avant d'extraire" : "Compléter l'analyse avant de décider"}</h2>
        <p>Les recommandations sont des règles déterministes appliquées aux métriques existantes. Elles ne constituent ni un diagnostic métier complet, ni une décision automatique de migration.</p>
        <p>Résolution : {n(data.resolution)} · {data.clusterCount} cluster(s) · {data.coreClassCount} classe(s) métier</p>
      </div>
      <div className="ms-decision-score">
        <span>Score structurel</span>
        <strong>{n(data.score.total)}</strong>
        <span>sur 100</span>
      </div>
    </section>;
}

export function DecisionEvidence({ data, decision }) {
  return <>
    <MetricsDisclosure label="Indicateurs de l'évaluation">
    <div className="ms-decision-facts">
      {[
        ["Arêtes inter-clusters", data.coupling.crossEdges],
        ["Clusters dans un cycle", data.clusterGraph.clustersInCycle],
        ["Classes ponts candidates", data.bridges.candidateCount],
        ["Cohérence fonctionnelle", p(data.coherence.value)],
      ].map(([label, value]) => <div className="ms-metrics-panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    </MetricsDisclosure>
    <MetricsDisclosure label="Positionnement face aux références">
    <Panel title="Positionnement face aux références">
      <p>Écart en points par rapport au score structurel proposé, uniquement lorsque les pondérations sont comparables.</p>
      <div className="ms-decision-comparisons">
        {decision.comparisons.map((item) => <div key={item.name} className="ms-decision-comparison">
          <span>{item.label}</span><b>{n(item.score)} / 100</b>
          <span className="ms-decision-delta">{item.comparable ? `${item.delta > 0 ? "+" : ""}${n(item.delta)} pts` : "Non comparable"}</span>
        </div>)}
      </div>
      {decision.comparisons.length === 0 && <p>Aucune partition de référence disponible.</p>}
      <p>Un écart positif indique un score plus élevé, pas une preuve de viabilité en production.</p>
    </Panel>
    </MetricsDisclosure>
  </>;
}
