import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatNumber as n, formatRatio as p, METRIC_LABELS, getWarnings } from "../../utils/metricsUtils";
import { VALIDATION_STEPS } from "../../utils/decisionUtils";
import { Table } from "../metrics/MetricsBreakdown";

function Section({ title, children }) {
  return <section className="ms-report-section" aria-label={title}><h2>{title}</h2>{children}</section>;
}

function Facts({ values }) {
  return <dl className="ms-report-facts">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export default function ReportDocument({ data }) {
  const { analysis, graph, metrics, report, generatedAt } = data;
  const { summary, decision } = report;
  const warnings = getWarnings(metrics);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const detailsId = useId();
  return <section className="ms-report-document" aria-label="Rapport de migration généré">
    <div className="ms-report-cover">
      <span className="ms-report-brand">MicroShift · Rapport technique</span>
      <h2 className="ms-report-title">Analyse et proposition de migration vers les microservices</h2>
      <p>Projet de fin d'année · EMSI · 2026-2027</p>
      <p>Identifiant du projet : <code>{metrics.projectId}</code></p>
      <p>Généré le {new Date(generatedAt).toLocaleString("fr-FR")} · résolution {n(metrics.resolution)}</p>
      <p>Rapport produit à partir des résultats d'analyse statique. Il documente une proposition architecturale à valider, pas une migration exécutée.</p>
    </div>
    {report.issues.length > 0 && <section className="ms-report-notice" role="alert"><h2>Incohérences entre les sources</h2><ul>{report.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul><p>Actualisez les résultats avant d'exporter le rapport.</p></section>}
    <Section title="1. Synthèse exécutive">
      <Facts values={[["Classes analysées", analysis.classCount], ["Arêtes du graphe", graph.edgeCount], ["Microservices candidats", metrics.clusterCount], ["Score structurel", `${n(metrics.score.total)} / 100`]]} />
      <p>{decision.assessable ? "Une partition est disponible. La validation architecturale et métier est nécessaire avant de décider d'une extraction." : "La partition ne permet pas une évaluation exploitable. Compléter l'analyse avant de décider."}</p>
      <p>{decision.pilot ? `Candidat pilote indicatif : ${decision.pilot.clusterId} — ${decision.pilot.name}. Ce résultat est une heuristique structurelle.` : "Aucun candidat pilote n'est proposé selon la règle structurelle."}</p>
    </Section>
    <div className="ms-report-preview-tools">
      {(analysis.parseErrors.length > 0 || warnings.length > 0) &&
        <div className="ms-report-notice ms-report-preview-warning">
          {analysis.parseErrors.length > 0 && <p>Erreurs de parsing : {analysis.parseErrors.length}. L'analyse peut être incomplète.</p>}
          {warnings.length > 0 && <p>{warnings.length} avertissement(s) à consulter dans le rapport détaillé.</p>}
        </div>}
      <button
        type="button"
        className="ms-report-secondary ms-report-preview-toggle"
        aria-expanded={detailsExpanded}
        aria-controls={detailsId}
        onClick={() => setDetailsExpanded((previous) => !previous)}
      >
        {detailsExpanded ? "Masquer les détails du rapport" : "Consulter le rapport complet"}
        <ChevronDown size={18} aria-hidden="true" />
      </button>
    </div>
    <div id={detailsId} className="ms-report-detail" hidden={!detailsExpanded}>
    <Section title="2. Analyse statique">
      <Facts values={[["Classes Java", analysis.classCount], ["Dépendances de l'analyse", analysis.dependencyCount], ["Erreurs de parsing", analysis.parseErrors.length]]} />
      {analysis.parseErrors.length > 0 && <p className="ms-report-notice">Des erreurs de parsing sont présentes. L'analyse peut être incomplète.</p>}
      <Table headers={["Type de classe", "Nombre"]} rows={Object.entries(analysis.countByType).map(([key, value]) => ({ key, cells: [key, value] }))} />
    </Section>
    <Section title="3. Graphe de dépendances">
      <Facts values={[["Nœuds", summary.nodeCount], ["Arêtes orientées", summary.edgeCount], ["Composantes connexes faibles", summary.connectedComponentCount], ["Classes isolées", summary.isolatedCount], ["Groupes cycliques de classes", summary.cyclicGroupCount], ["Arêtes intra-clusters", summary.internalEdgeCount], ["Arêtes inter-clusters (graphe)", summary.interClusterEdgeCount], ["Arêtes hors cluster", summary.outsideEdgeCount]]} />
      <p>Les arêtes décrivent les dépendances statiques, pas des échanges réseau mesurés.</p>
      <h3>Groupes cycliques de classes</h3>
      <Table headers={["Groupe", "Classes"]} rows={graph.cyclicGroups.map((group, index) => ({ key: index, cells: [index + 1, group.join(", ")] }))} empty="Aucun groupe cyclique de classes détecté." />
    </Section>
    <Section title="4. Décomposition en microservices">
      <p>Résolution appliquée : {n(metrics.resolution)}. Les classes sont réparties selon les placements fournis par le moteur.</p>
      {report.modularity.length > 0 && <Facts values={report.modularity.map(({ name, value }) => [name, new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4 }).format(value)])} />}
      <Table headers={["Placement", "Classes"]} rows={report.categoryCounts.map(([key, value]) => ({ key, cells: [key, value] }))} />
      <h3>Composition des microservices candidats</h3>
      <Table headers={["Cluster", "Métier", "Satellites", "Cohésion"]} rows={report.clusters.map((cluster) => ({ key: cluster.id, cells: [`${cluster.id} — ${cluster.name}`, cluster.coreCount, cluster.satelliteCount, p(cluster.cohesion)] }))} />
      {report.clusters.map((cluster) => <div className="ms-report-cluster" key={cluster.id}><h4>{cluster.id} — {cluster.name}</h4>
        <Table headers={["Classe qualifiée", "Type", "Placement"]} rows={cluster.placements.map((item) => ({ key: item.id, cells: [item.id, item.type, item.category] }))} /></div>)}
      <h3>Classes non rattachées à un cluster</h3>
      <Table headers={["Classe qualifiée", "Type", "Placement"]} rows={report.outside.map((item) => ({ key: item.id, cells: [item.id, item.type, item.category] }))} />
    </Section>
    <Section title="5. Évaluation structurelle">
      <Facts values={[["Score composite", `${n(metrics.score.total)} / 100`], ["Classes métier évaluées", metrics.coreClassCount], ["Arêtes métier", metrics.coupling.totalEdges], ["Arêtes métier inter-clusters", metrics.coupling.crossEdges]]} />
      <Table headers={["Critère", "Valeur", "Poids appliqué", "Observation"]} rows={metrics.score.criteria.map((criterion) => ({ key: criterion.key, cells: [
        METRIC_LABELS[criterion.key] ?? criterion.label, criterion.applicable ? p(criterion.value) : "N/A",
        n(criterion.appliedWeight), criterion.note || "—",
      ] }))} />
      <h3>Dépendances entre groupes</h3>
      <p>Densité orientée : {p(metrics.clusterGraph.density)} · clusters dans un cycle : {metrics.clusterGraph.clustersInCycle}.</p>
      <Table headers={["Source", "Cible", "Arêtes", "Poids"]} rows={metrics.clusterGraph.links.map((link) => ({ key: JSON.stringify([link.from, link.to]), cells: [link.from, link.to, link.edgeCount, n(link.weight)] }))} />
      <p>Groupes cycliques de clusters : {metrics.clusterGraph.cyclicGroups.length ? metrics.clusterGraph.cyclicGroups.map((group) => group.join(", ")).join(" ; ") : "Aucun détecté."}</p>
      <h3>Cohérence fonctionnelle</h3>
      <p>{metrics.coherence.chainCount} chaîne(s) complète(s) · {metrics.coherence.coupleCount} couple(s) contrôleur-entité · contrôleurs couverts : {metrics.coherence.controllersInChains}/{metrics.coherence.controllerCount} · entités couvertes : {metrics.coherence.entitiesInChains}/{metrics.coherence.entityCount}.</p>
      <h3>Partitions de référence</h3>
      <Table headers={["Partition", "Score / 100", "Écart proposé − référence"]} rows={decision.comparisons.map((item) => ({ key: item.name, cells: [item.label, n(item.score), item.comparable ? n(item.delta) : "Non comparable"] }))} />
      <p>Les scores ne sont comparables qu'à pondérations compatibles. Le score composite ne mesure pas un taux de réussite de migration.</p>
    </Section>
    <Section title="6. Aide à la décision">
      {decision.recommendations.length > 0 ? <ol className="ms-report-recommendations">{decision.recommendations.map((item) => <li key={item.id}><h3>{item.title}</h3>
        <p><b>Priorité :</b> {item.priority === "first" ? "À examiner d'abord" : "À planifier"}</p><p><b>Constat :</b> {item.evidence}</p><p><b>Action proposée :</b> {item.action}</p></li>)}</ol> : <p>Aucun signal correspondant aux règles actuelles. La validation humaine reste indispensable.</p>}
      <h3>Classes ponts</h3>
      <p>{metrics.bridges.bridges.length} classe(s) détaillée(s) sur {metrics.bridges.candidateCount} candidats.</p>
      <Table headers={["Classe", "Cluster", "Arêtes externes", "Poids externe"]} rows={metrics.bridges.bridges.map((bridge) => ({ key: bridge.id, cells: [bridge.label, bridge.clusterId, bridge.externalEdgeCount, n(bridge.externalWeight)] }))} />
      <h3>Plan de validation proposé</h3>
      <ol>{VALIDATION_STEPS.map((step) => <li key={step.id}><b>{step.title}</b> — {step.detail}</li>)}</ol>
      <p>Ces étapes restent à confirmer par l'équipe. Le rapport ne prétend pas qu'elles ont été réalisées.</p>
    </Section>
    <Section title="7. Avertissements et limites">
      {warnings.length > 0 ? <ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul> : <p>Aucun avertissement émis par le moteur.</p>}
      <h3>Hypothèses d'évaluation</h3>
      <ul>{metrics.assumptions.map((assumption, i) => <li key={i}>{assumption}</li>)}</ul>
      <p>Les dépendances, le découpage et les recommandations sont issus de l'analyse statique. La validation métier, les données, la sécurité, les performances et les tests à l'exécution restent indispensables.</p>
    </Section>
    </div>
    <div className="ms-report-footer">MicroShift — Rapport d'aide à la décision · Analyse statique et recommandations structurelles.</div>
  </section>;
}
