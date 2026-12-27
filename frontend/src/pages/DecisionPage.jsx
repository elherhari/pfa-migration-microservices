import { Link, useParams } from "react-router-dom";
import { useMetrics } from "../hooks/useMetrics";
import { isValidProjectId } from "../utils/projectRoutes";
import { buildDecisionSupport } from "../utils/decisionUtils";
import { getWarnings } from "../utils/metricsUtils";
import { Panel } from "../components/metrics/MetricsBreakdown";
import DecisionOverview, { DecisionEvidence } from "../components/decision/DecisionOverview";
import DecisionRecommendations, { DecisionPilot, DecisionBridges } from "../components/decision/DecisionRecommendations";
import DecisionChecklist from "../components/decision/DecisionChecklist";
import MetricsDisclosure from "../components/metrics/MetricsDisclosure";
import "../styles/metrics.css";
import "../styles/metrics-compact.css";
import "../styles/decision.css";

function DecisionContent({ data }) {
  const decision = buildDecisionSupport(data);
  const warnings = getWarnings(data);
  return <>
    <DecisionOverview data={data} decision={decision} />
    <DecisionPilot data={data} decision={decision} />
    <DecisionRecommendations decision={decision} />
    <DecisionChecklist />
    <Panel title="Limites et avertissements">
      {warnings.length > 0 ? <ul className="ms-metrics-warning-list">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul> : <p>Aucun avertissement émis par le moteur.</p>}
      <p>Les recommandations ne modifient pas le score, le découpage ou le code source. Les résultats doivent être confrontés au métier et aux mesures à l'exécution.</p>
      <MetricsDisclosure label="Hypothèses de calcul des métriques">
        {data.assumptions.length > 0 ? <ul>{data.assumptions.map((assumption, i) => <li key={i}>{assumption}</li>)}</ul> : <p>Aucune hypothèse supplémentaire fournie.</p>}
      </MetricsDisclosure>
    </Panel>
    <section className="ms-metrics-advanced" aria-label="Détails complémentaires de la décision">
      <h2>Détails complémentaires</h2>
      <DecisionEvidence data={data} decision={decision} />
      <DecisionBridges data={data} />
    </section>
  </>;
}

export default function DecisionPage() {
  const { projectId } = useParams();
  const valid = isValidProjectId(projectId);
  const normalizedId = valid ? projectId.toLowerCase() : projectId;
  const { data, loading, error, reload } = useMetrics(normalizedId);
  if (!valid) return <div className="ms-metrics-page ms-metrics-page--compact ms-decision-page"><section className="ms-metrics-panel" role="alert">
    <h1>Identifiant du projet invalide</h1><Link to="/upload">Importer un projet</Link>
  </section></div>;
  return <div className="ms-metrics-page ms-metrics-page--compact ms-decision-page">
    <div className="ms-metrics-header"><div><p className="ms-metrics-kicker">Préparation de la migration</p><h1>Aide à la décision</h1>
      <p>Identifiant du projet : <code>{normalizedId}</code></p>
      <p>Priorisez les vérifications et préparez une extraction pilote à partir de l'évaluation structurelle.</p></div>
      <button type="button" className="ms-metrics-button" onClick={reload} disabled={loading}>Actualiser</button>
    </div>
    {loading && <section className="ms-metrics-panel" role="status">Analyse des recommandations en cours…</section>}
    {error && <section className="ms-metrics-panel" role="alert"><h2>Impossible de charger les recommandations</h2><p>{error}</p><button type="button" className="ms-metrics-button" onClick={reload}>Réessayer</button></section>}
    {data && <>
      <DecisionContent key={data.projectId} data={data} />
      <div className="ms-metrics-navigation"><Link to={`/projects/${normalizedId}/metrics`}>Retour à l'évaluation</Link><Link className="ms-metrics-button" to={`/projects/${normalizedId}/report`}>Continuer vers le rapport</Link></div>
    </>}
  </div>;
}
