import { useState } from "react";
import { formatRatio as p, formatNumber as n } from "../../utils/metricsUtils";
import { Panel, Table } from "../metrics/MetricsBreakdown";
import MetricsDisclosure from "../metrics/MetricsDisclosure";

export default function DecisionRecommendations({ decision }) {
  const [filter, setFilter] = useState("all");
  const visible = decision.recommendations.filter((item) => filter === "all" || item.priority === filter);
  return <Panel title="Recommandations structurelles">
      <div className="ms-decision-filter">
        <p>{decision.recommendations.length} point(s) à examiner. L'ordre est une règle d'aide à la décision, pas une mesure de criticité calibrée.</p>
        <label>Priorité <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">Toutes</option><option value="first">À examiner d'abord</option><option value="plan">À planifier</option>
        </select></label>
      </div>
      <div className="ms-decision-list">
        {visible.map((item) => <article key={item.id} className="ms-decision-item">
          <span className={`ms-decision-badge ms-decision-${item.priority}`}>{item.priority === "first" ? "À examiner d'abord" : "À planifier"}</span>
          <h3>{item.title}</h3>
          <p><b>Constat :</b> {item.evidence}</p>
          <p><b>Action proposée :</b> {item.action}</p>
        </article>)}
      </div>
      {visible.length === 0 && <p>Aucune recommandation pour cette sélection. La validation humaine reste nécessaire.</p>}
      {decision.strongestLink && <p className="ms-decision-highlight">Relation inter-clusters de poids maximal : <b>{decision.strongestLink.from} → {decision.strongestLink.to}</b> · {decision.strongestLink.edgeCount} arête(s) · poids {n(decision.strongestLink.weight)}.</p>}
    </Panel>;
}

export function DecisionPilot({ data, decision }) {
  return <Panel title="Candidat pilote à étudier">
      {decision.pilot ? <div className="ms-decision-pilot">
        <div><span>Candidat selon la règle structurelle</span><h3>{decision.pilot.clusterId} — {decision.pilot.name}</h3>
          <p>Hors des cycles inter-clusters détectés, avec la plus forte cohésion parmi les candidats évaluables hors cycle.</p></div>
        <div><span>Cohésion</span><strong>{p(decision.pilot.cohesion)}</strong><span>Poids externe : {n(decision.pilot.wExt)}</span></div>
      </div> : <p>Aucun candidat pilote proposé selon cette règle. Examiner les cycles et les données manquantes.</p>}
      <p>Ce choix reste indicatif et n'établit pas l'ordre de migration.</p>
      <MetricsDisclosure label="Voir la règle et les candidats comparés">
      <p>Règle : partition évaluable, noyau métier non vide, cohésion calculable et absence de cycle détecté ; classement par cohésion décroissante, poids externe croissant en cas d'égalité, puis identifiant.</p>
      <Table headers={["Cluster", "Classes métier", "Cohésion", "Poids externe", "Cycle détecté"]} rows={decision.candidates.map((c) => ({
        key: c.clusterId,
        cells: [`${c.clusterId} — ${c.name}`, c.coreClassCount, p(c.cohesion), n(c.wExt), c.cyclic ? "Oui" : "Non"],
      }))} />
      <p>Nombre total d'arêtes analysées : {data.edges.totalEdges}.</p>
      </MetricsDisclosure>
    </Panel>;
}

export function DecisionBridges({ data }) {
  return <MetricsDisclosure label="Classes ponts à examiner">
    <Panel title="Classes ponts à examiner">
      <p>{data.bridges.bridges.length} classe(s) détaillée(s) sur {data.bridges.candidateCount} candidats détectés. Le résultat peut être limité par le moteur.</p>
      <Table headers={["Classe", "Cluster", "Arêtes externes", "Poids externe", "Clusters touchés"]} rows={data.bridges.bridges.map((bridge) => ({
        key: bridge.id,
        cells: [<span key="name" title={bridge.id}>{bridge.label}</span>, bridge.clusterId, bridge.externalEdgeCount, n(bridge.externalWeight), bridge.touchedClusters],
      }))} />
    </Panel>
  </MetricsDisclosure>;
}
