const numberFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const percentFormatter = new Intl.NumberFormat("fr-FR", {
  style: "percent", maximumFractionDigits: 1,
});
export const METRIC_LABELS = {
  cohesion: "Cohésion",
  coupling: "Indice de découplage",
  groupDependencies: "Indice d’indépendance des groupes",
  functionalCoherence: "Cohérence fonctionnelle",
};
export const BASELINE_LABELS = {
  MONOLITH: "Monolithe",
  TECHNICAL: "Partition technique",
  RANDOM: "Partitions aléatoires",
};
export const COMPARTMENT_LABELS = {
  CORE_CORE: "Entre classes métier", SATELLITE: "Satellites",
  SHARED: "Partagées", TRANSVERSAL: "Transversales",
  ORPHAN: "Orphelines", ENTRY_POINT: "Points d’entrée",
};
export const formatNumber = (v) => Number.isFinite(v) ? numberFormatter.format(v) : "N/A";
export const formatRatio = (v) => Number.isFinite(v) ? percentFormatter.format(v) : "N/A";
export const shortName = (v) => v.split(".").at(-1);
export function getWarnings(data) {
  const warnings = [
    ...data.warnings,
    ...data.score.warnings,
    ...data.coupling.warnings,
    ...data.clusterGraph.warnings,
    ...data.coherence.warnings,
  ];

  const unique = new Map();

  for (const warning of warnings) {
    const key = warning
      .replace(/^Cohérence\s*:\s*/i, "")
      .trim();

    if (!unique.has(key)) {
      unique.set(key, warning);
    }
  }

  return [...unique.values()];
};