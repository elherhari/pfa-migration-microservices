import { Link, useParams } from "react-router-dom";
import { useMetrics } from "../hooks/useMetrics";
import { isValidProjectId } from "../utils/projectRoutes";
import MetricsOverview from "../components/metrics/MetricsOverview";
import MetricsBreakdown, { MetricsClusterEvaluation, MetricsBridgeSummary } from "../components/metrics/MetricsBreakdown";
import MetricsBaselines, { MetricsWarnings } from "../components/metrics/MetricsBaselines";
import "../styles/metrics.css";
import "../styles/metrics-compact.css";

export default function MetricsPage() {
  const { projectId } = useParams();
  const valid = isValidProjectId(projectId);
  const { data, loading, error, reload } = useMetrics(projectId);
  if (!valid) return <div className="ms-metrics-page ms-metrics-page--compact"><section className="ms-metrics-panel" role="alert">
    <h1>Identifiant du projet invalide</h1><Link to="/upload">Importer un projet</Link>
  </section></div>;

  return <div className="ms-metrics-page ms-metrics-page--compact">
    <div className="ms-metrics-header">
      <div><p className="ms-metrics-kicker">Évaluation architecturale</p><h1>Évaluation de la décomposition</h1>
        <p>Identifiant du projet : <code>{projectId}</code></p>
        <p>Analysez les métriques structurelles et comparez les partitions de référence.</p></div>
      <button className="ms-metrics-button" type="button" onClick={reload} disabled={loading}>Actualiser</button>
    </div>
    {loading && <section className="ms-metrics-panel" role="status">Évaluation en cours…</section>}
    {error && <section className="ms-metrics-panel" role="alert"><h2>Impossible de charger l'évaluation</h2><p>{error}</p><button type="button" className="ms-metrics-button" onClick={reload}>Réessayer</button></section>}
    {data && <>
      <MetricsOverview data={data} />
      {data.clusterCount === 0 && <section className="ms-metrics-panel"><h2>Aucun cluster à évaluer</h2><Link to="/upload">Importer un autre projet</Link></section>}
      <MetricsClusterEvaluation data={data} />
      <MetricsBaselines data={data} />
      <MetricsBridgeSummary data={data} />
      <MetricsWarnings data={data} />
      <MetricsBreakdown data={data} />
      <div className="ms-metrics-navigation"><Link to={`/projects/${projectId}/graph`}>Retour au graphe</Link><Link className="ms-metrics-button" to={`/projects/${projectId}/decision`}>Continuer vers l'aide à la décision</Link></div>
    </>}
  </div>;
}
