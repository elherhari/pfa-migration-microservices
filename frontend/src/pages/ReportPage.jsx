import { Link, useParams } from "react-router-dom";
import { useReport } from "../hooks/useReport";
import { isValidProjectId } from "../utils/projectRoutes";
import ReportDocument from "../components/report/ReportDocument";
import "../styles/metrics.css";
import "../styles/report.css";

export default function ReportPage() {
  const { projectId } = useParams();
  const valid = isValidProjectId(projectId);
  const normalizedId = valid ? projectId.toLowerCase() : projectId;
  const { data, loading, error, reload } = useReport(normalizedId);
  if (!valid) return <div className="ms-metrics-page ms-report-page"><section className="ms-metrics-panel" role="alert">
    <h1>Identifiant du projet invalide</h1><Link to="/upload">Importer un projet</Link>
  </section></div>;
  const canPrint = Boolean(data && data.report.issues.length === 0);
  return <div className="ms-metrics-page ms-report-page">
    <div className="ms-metrics-header">
      <div><p className="ms-metrics-kicker">Livrable architectural</p><h1>Rapport de migration</h1>
        <p>Consultez le rapport consolidé et exportez-le au format PDF via la boîte de dialogue d'impression.</p></div>
      <div className="ms-report-actions">
        <button type="button" className="ms-report-secondary" onClick={reload} disabled={loading}>Actualiser</button>
        <button type="button" className="ms-metrics-button" onClick={() => { if (canPrint) window.print(); }} disabled={!canPrint}>Exporter en PDF</button>
      </div>
    </div>
    {loading && <section className="ms-metrics-panel" role="status">Préparation du rapport en cours…</section>}
    {error && <section className="ms-metrics-panel" role="alert"><h2>Impossible de préparer le rapport</h2><p>{error}</p><button type="button" className="ms-metrics-button" onClick={reload}>Réessayer</button></section>}
    {data && <>
      <ReportDocument data={data} />
      <div className="ms-metrics-navigation"><Link to={`/projects/${normalizedId}/decision`}>Retour à l'aide à la décision</Link><Link to="/upload">Analyser un autre projet</Link></div>
    </>}
  </div>;
}
