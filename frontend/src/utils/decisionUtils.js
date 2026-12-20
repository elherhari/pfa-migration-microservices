import { formatRatio, formatNumber, BASELINE_LABELS } from "./metricsUtils";

export const VALIDATION_STEPS = [
  { id: "domain", title: "Valider les frontières métier", detail: "Confirmer les responsabilités avec les experts métier et les cas d'utilisation." },
  { id: "dependencies", title: "Vérifier les dépendances et les contrats", detail: "Identifier les dépendances réelles, les interfaces à introduire et les cycles à découpler." },
  { id: "data", title: "Valider les données et transactions", detail: "Vérifier la propriété des données, les transactions et les contraintes de cohérence." },
  { id: "runtime", title: "Vérifier le comportement à l'exécution", detail: "Contrôler les flux, les performances, la sécurité, la résilience et les dépendances non détectées statiquement." },
  { id: "pilot", title: "Préparer et tester une extraction pilote", detail: "Définir des tests de non-régression, des critères de réussite et un plan de retour arrière." },
];

export function buildDecisionSupport(data) {
  const assessable = data.clusterCount >= 2 &&
    data.coreClassCount > 0 && !data.score.degenerate &&
    Number.isFinite(data.score.total);

  const cycles = new Set(data.clusterGraph.cyclicGroups.flat());
  const candidates = data.clusters.map((cluster) => ({
    ...cluster,
    cyclic: cycles.has(cluster.clusterId),
  }));
  const eligible = candidates.filter((c) =>
    !c.cyclic && c.coreClassCount > 0 &&
    Number.isFinite(c.cohesion) && c.wInt + c.wExt > 0
  );
  // Heuristic, not a new quality score. Ties use lower external weight, then ID.
  eligible.sort((a, b) =>
    (b.cohesion - a.cohesion) ||
    (a.wExt - b.wExt) ||
    a.clusterId.localeCompare(b.clusterId)
  );
  const pilot = assessable ? eligible[0] ?? null : null;
  const strongestLink = data.clusterGraph.links.reduce(
    (best, link) => best === null || link.weight > best.weight ? link : best, null
  );

  const recommendations = [];
  const add = (id, priority, title, evidence, action) => recommendations.push({ id, priority, title, evidence, action });

  if (!assessable) {
    add("partition", "first", "Obtenir une décomposition évaluable",
      `${data.clusterCount} cluster(s), ${data.coreClassCount} classe(s) métier ; score : ${formatNumber(data.score.total)}.`,
      "Vérifier l'analyse et la décomposition avant de proposer une extraction.");
  }
  if (data.clusterGraph.cyclicGroups.length > 0) {
    add("cycles", "first", "Découpler les groupes cycliques",
      `${data.clusterGraph.clustersInCycle} cluster(s) dans ${data.clusterGraph.cyclicGroups.length} groupe(s) cyclique(s) : ${data.clusterGraph.cyclicGroups.map((group) => group.join(", ")).join(" ; ")}.`,
      "Examiner le sens des dépendances, identifier les responsabilités communes et définir des contrats explicites avant toute séparation.");
  }
  if (data.bridges.candidateCount > 0) {
    add("bridges", "first", "Examiner les classes ponts",
      `${data.bridges.candidateCount} candidat(s) détecté(s), dont ${data.bridges.bridges.length} détaillé(s) par le moteur.`,
      "Étudier la responsabilité de chaque classe pont ; envisager une séparation de responsabilités ou une interface adaptée, sans déplacer automatiquement la classe.");
  }
  if (data.coupling.crossEdges > 0) {
    add("coupling", "first", "Réduire les dépendances inter-clusters",
      `${data.coupling.crossEdges} arête(s) inter-clusters sur ${data.coupling.totalEdges} arêtes métier ; indice de découplage : ${formatRatio(data.coupling.value)}.`,
      "Prioriser l'examen des relations pondérées les plus fortes. Définir des interfaces et vérifier les contraintes transactionnelles ; une arête statique n'est pas un appel réseau.");
  }
  const coherence = data.coherence;
  if (coherence.lowSample || coherence.value === null ||
      coherence.value < 1 || coherence.controllersInChains < coherence.controllerCount ||
      coherence.entitiesInChains < coherence.entityCount) {
    add("coherence", "first", "Confirmer la cohérence fonctionnelle",
      `Indice : ${formatRatio(coherence.value)} ; ${coherence.chainCount} chaîne(s) complète(s), ${coherence.controllersInChains}/${coherence.controllerCount} contrôleur(s) couvert(s), ${coherence.entitiesInChains}/${coherence.entityCount} entité(s) couverte(s).`,
      coherence.lowSample
        ? "Échantillon faible : compléter les chaînes et vérifier les cas d'utilisation manuellement avant d'interpréter cet indice."
        : "Vérifier les chaînes inter-clusters et compléter l'analyse des parcours métier non observés.");
  }
  if (candidates.some((c) => c.cohesion === null)) {
    add("unmeasured", "plan", "Compléter les métriques non applicables",
      "Au moins un cluster ne possède pas de valeur de cohésion.",
      "Inspecter les classes et dépendances disponibles ; ne pas assimiler une valeur N/A à zéro.");
  }
  const { shared, transversal, satelliteCrossCluster } = data.outside;
  if (shared.classCount > 0 || transversal.classCount > 0 || satelliteCrossCluster.edgeCount > 0) {
    add("outside", "plan", "Définir le traitement des classes hors noyau",
      `${shared.classCount} classe(s) partagée(s), ${transversal.classCount} transversale(s) et ${satelliteCrossCluster.edgeCount} arête(s) satellite inter-clusters.`,
      "Valider les propriétaires, décider des bibliothèques ou services communs et éviter de reproduire inutilement les dépendances.");
  }

  const comparisons = data.baselines.map((baseline) => {
    const comparable = assessable && baseline.comparableWeights &&
      !baseline.degenerate && Number.isFinite(baseline.score);
    return {
      name: baseline.name,
      label: BASELINE_LABELS[baseline.name] ?? baseline.name,
      score: baseline.score,
      comparable,
      delta: comparable ? data.score.total - baseline.score : null,
    };
  });
  return { assessable, candidates, pilot, strongestLink, recommendations, comparisons };
}
