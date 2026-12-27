import { formatNumber as n, formatRatio as p, shortName, COMPARTMENT_LABELS } from "../../utils/metricsUtils";
import { MetricBar } from "./MetricsOverview";
import MetricsDisclosure from "./MetricsDisclosure";

export function Panel({ title, children }) {
  return <section className="ms-metrics-panel" aria-label={title}><h2>{title}</h2>{children}</section>;
}

export function Table({ headers, rows, empty = "Aucune donnée disponible." }) {
  if (rows.length === 0) return <p className="ms-metrics-muted">{empty}</p>;
  return <div className="ms-metrics-table-wrap"><table><thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
    <tbody>{rows.map(({ key, cells }) => <tr key={key}>{cells.map((cell, i) => <td key={headers[i]}>{cell}</td>)}</tr>)}</tbody></table></div>;
}

export function MetricsClusterEvaluation({ data }) {
  return <Panel title="Évaluation par microservice candidat">
      <p>La cohésion rapporte le poids interne au poids interne et externe des classes métier.</p>
      <Table headers={["Cluster", "Métier", "Satellites", "Poids interne", "Poids externe", "Cohésion"]} rows={data.clusters.map((c) => ({
        key: c.clusterId, cells: [`${c.clusterId} — ${c.name}`, c.coreClassCount, c.satelliteCount, n(c.wInt), n(c.wExt), <div key="cohesion" className="ms-metrics-cell-bar">{p(c.cohesion)}<MetricBar value={c.cohesion} /></div>],
      }))} />
    </Panel>;
}

export function MetricsBridgeSummary({ data }) {
  return <Panel title="Classes ponts">
      <dl className="ms-metrics-facts ms-metrics-bridge-facts">
        <div><dt>Classes ponts candidates</dt><dd>{data.bridges.candidateCount}</dd></div>
        <div><dt>Classes détaillées</dt><dd>{data.bridges.bridges.length}</dd></div>
        <div><dt>Arêtes inter-clusters</dt><dd>{data.bridges.totalCrossEdges}</dd></div>
      </dl>
      <p>Classes liées à plusieurs clusters, à examiner avant la migration.</p>
      <MetricsDisclosure label="Voir les classes ponts">
        <p>Minimum : {data.bridges.minTouchedClusters} clusters touchés.</p>
        <Table headers={["Classe", "Type", "Cluster", "Arêtes externes", "Poids", "Clusters touchés", "Part des arêtes"]} rows={data.bridges.bridges.map((b) => ({ key: b.id, cells: [<span key="bridge" title={b.id}>{b.label}</span>, b.type, b.clusterId, b.externalEdgeCount, n(b.externalWeight), b.touchedClusters, p(b.crossEdgeShare)] }))} />
      </MetricsDisclosure>
    </Panel>;
}

export default function MetricsBreakdown({ data }) {
  const { coupling, clusterGraph, coherence, edges, outside } = data;
  return <section className="ms-metrics-advanced" aria-label="Détails techniques de l'évaluation">
    <h2>Détails techniques de l'évaluation</h2>
    <MetricsDisclosure label="Couplage entre classes métier">
      <Panel title="Couplage entre classes métier">
        <dl className="ms-metrics-facts"><div><dt>Arêtes métier</dt><dd>{coupling.totalEdges}</dd></div><div><dt>Arêtes inter-clusters</dt><dd>{coupling.crossEdges}</dd></div><div><dt>Indice de découplage</dt><dd>{p(coupling.value)}</dd></div></dl>
        <p>Le score valorise le découplage (un indice élevé est préférable), et non le nombre brut de dépendances externes.</p>
        <Table headers={["Types source → cible", "Arêtes"]} rows={Object.entries(edges.crossEdgesByTypePair).map(([key, value]) => ({ key, cells: [key, value] }))} />
      </Panel>
    </MetricsDisclosure>
    <MetricsDisclosure label="Dépendances entre groupes">
      <Panel title="Dépendances entre groupes">
        <dl className="ms-metrics-facts"><div><dt>Densité orientée</dt><dd>{p(clusterGraph.density)}</dd></div><div><dt>Relations possibles</dt><dd>{clusterGraph.possibleLinks}</dd></div><div><dt>Clusters dans un cycle</dt><dd>{clusterGraph.clustersInCycle}</dd></div></dl>
        <p>Groupes cycliques : {clusterGraph.cyclicGroups.length ? clusterGraph.cyclicGroups.map((g) => g.join(", ")).join(" ; ") : "Aucun"}</p>
        <Table headers={["Source", "Cible", "Arêtes", "Poids"]} rows={clusterGraph.links.map((link) => ({ key: JSON.stringify([link.from, link.to]), cells: [link.from, link.to, link.edgeCount, n(link.weight)] }))} />
      </Panel>
    </MetricsDisclosure>
    <MetricsDisclosure label="Cohérence fonctionnelle — chaînes détectées">
    <Panel title="Cohérence fonctionnelle">
      <dl className="ms-metrics-facts"><div><dt>Chaînes complètes</dt><dd>{coherence.chainCount}</dd></div><div><dt>Couples contrôleur-entité</dt><dd>{coherence.coupleCount}</dd></div><div><dt>Contrôleurs couverts</dt><dd>{coherence.controllersInChains} / {coherence.controllerCount}</dd></div><div><dt>Entités couvertes</dt><dd>{coherence.entitiesInChains} / {coherence.entityCount}</dd></div></dl>
      {coherence.lowSample && <p className="ms-metrics-warning">Échantillon faible : interpréter ce résultat avec prudence.</p>}
      <p>Chaînes Controller → Service → Repository → Entity détectées par analyse statique.</p>
      <Table headers={["Contrôleur", "Entité", "Chaînes", "Cohérentes", "Score"]} rows={coherence.couples.map((c) => ({ key: JSON.stringify([c.controller, c.entity]), cells: [<span key="controller" title={c.controller}>{shortName(c.controller)}</span>, <span key="entity" title={c.entity}>{shortName(c.entity)}</span>, c.chainCount, c.consistentChains, p(c.score)] }))} />
    </Panel>
    </MetricsDisclosure>
    <MetricsDisclosure label="Périmètre des dépendances">
      <Panel title="Périmètre des dépendances">
        <p>{edges.totalEdges} arêtes · poids total : {n(edges.totalWeight)}</p>
        <Table headers={["Compartiment", "Arêtes", "Poids"]} rows={edges.compartments.map((c) => ({ key: c.compartment, cells: [COMPARTMENT_LABELS[c.compartment] ?? c.compartment, c.edgeCount, n(c.weight)] }))} />
      </Panel>
    </MetricsDisclosure>
    <MetricsDisclosure label="Classes hors du noyau métier">
      <Panel title="Classes hors du noyau métier">
        <Table headers={["Catégorie", "Classes", "Arêtes", "Poids"]} rows={[
          { key: "shared", cells: ["Partagées", outside.shared.classCount, outside.shared.edgeCount, n(outside.shared.weight)] },
          { key: "transversal", cells: ["Transversales", outside.transversal.classCount, outside.transversal.edgeCount, n(outside.transversal.weight)] },
          { key: "satellite", cells: ["Satellites inter-clusters", "—", outside.satelliteCrossCluster.edgeCount, n(outside.satelliteCrossCluster.weight)] },
        ]} />
        <MetricsDisclosure label="Répartition par cluster">{[["Partagées", outside.shared], ["Transversales", outside.transversal]].map(([label, group]) => <div key={label}><h3>{label}</h3><Table headers={["Cluster", "Arêtes", "Poids"]} rows={[...Object.entries(group.perCluster).map(([key, value]) => ({ key, cells: [key, value.edgeCount, n(value.weight)] })), { key: "none", cells: ["Non attribuées", group.unattributed.edgeCount, n(group.unattributed.weight)] }]} /></div>)}</MetricsDisclosure>
      </Panel>
    </MetricsDisclosure>
    </section>;
}
