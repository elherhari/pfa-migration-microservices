
import {
  calculatePercentage,
  getClassTypeInfo,
  normalizeSearch,
} from "./analysisUtils";

export const DEFAULT_RESOLUTION = 1.0;

// Catégories retournées par le backend.
export const CLUSTER_CATEGORIES = {
  CLUSTER_CORE: {
    label: "Classe métier",
    pluralLabel: "Classes métier",
    color: "#2563eb",
    background: "#dbeafe",
    description:
      "Classe principale appartenant à un cluster métier.",
  },
  CLUSTER_SATELLITE: {
    label: "Classe satellite",
    pluralLabel: "Classes satellites",
    color: "#0d9488",
    background: "#ccfbf1",
    description:
      "Classe auxiliaire rattachée à un cluster métier.",
  },
  SHARED: {
    label: "Classe partagée",
    pluralLabel: "Classes partagées",
    color: "#b45309",
    background: "#fef3c7",
    description:
      "Classe utilisée significativement par plusieurs clusters.",
  },
  TRANSVERSAL: {
    label: "Classe transversale",
    pluralLabel: "Classes transversales",
    color: "#7c3aed",
    background: "#ede9fe",
    description:
      "Classe technique exclue des clusters métier.",
  },
  ORPHAN: {
    label: "Classe orpheline",
    pluralLabel: "Classes orphelines",
    color: "#dc2626",
    background: "#fee2e2",
    description:
      "Classe auxiliaire sans rattachement métier retenu.",
  },
  ENTRY_POINT: {
    label: "Point d'entrée",
    pluralLabel: "Points d'entrée",
    color: "#475569",
    background: "#e2e8f0",
    description:
      "Point d'entrée de l'application monolithique.",
  },
};

export const CATEGORY_ORDER = [
  "CLUSTER_CORE",
  "CLUSTER_SATELLITE",
  "SHARED",
  "TRANSVERSAL",
  "ORPHAN",
  "ENTRY_POINT",
];

// Palette réutilisable pour les cartes et le graphe.
export const CLUSTER_COLORS = [
  { color: "#2563eb", background: "#dbeafe" },
  { color: "#0d9488", background: "#ccfbf1" },
  { color: "#b45309", background: "#fef3c7" },
  { color: "#7c3aed", background: "#ede9fe" },
  { color: "#be185d", background: "#fce7f3" },
  { color: "#15803d", background: "#dcfce7" },
  { color: "#0e7490", background: "#cffafe" },
  { color: "#4338ca", background: "#e0e7ff" },
  { color: "#c2410c", background: "#ffedd5" },
  { color: "#475569", background: "#e2e8f0" },
];

export function getCategoryInfo(category) {
  if (Object.hasOwn(CLUSTER_CATEGORIES, category)) {
    return CLUSTER_CATEGORIES[category];
  }

  return {
    label: category || "Inconnue",
    pluralLabel: category || "Catégories inconnues",
    color: "#64748b",
    background: "#f1f5f9",
    description: "Catégorie non reconnue.",
  };
}

export function getClusterColor(clusterId) {
  if (typeof clusterId !== "string" || !clusterId) {
    return CLUSTER_COLORS[0];
  }

  const match = /^C([1-9]\d*)$/.exec(clusterId);

  if (match) {
    const number = Number(match[1]);

    if (Number.isSafeInteger(number)) {
      return CLUSTER_COLORS[
        (number - 1) % CLUSTER_COLORS.length
      ];
    }
  }

  // Couleur déterministe pour les autres identifiants.
  let hash = 0;

  for (const character of clusterId) {
    hash = (
      hash * 31 + character.codePointAt(0)
    ) >>> 0;
  }

  return CLUSTER_COLORS[
    hash % CLUSTER_COLORS.length
  ];
}

export function formatModularity(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value);
}

export function formatWeight(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function getClusterById(clusters, clusterId) {
  return (
    clusters.find(
      (cluster) => cluster.id === clusterId
    ) ?? null
  );
}

export function getPlacementById(placements, classId) {
  return (
    placements.find(
      (placement) => placement.id === classId
    ) ?? null
  );
}

export function getClusterDisplayName(
  clusters,
  clusterId
) {
  const cluster = getClusterById(
    clusters,
    clusterId
  );

  return cluster?.suggestedName ||
    clusterId ||
    "Cluster inconnu";
}

export function getCategoryDistribution(
  placements = []
) {
  const counts = new Map();

  for (const placement of placements) {
    counts.set(
      placement.category,
      (counts.get(placement.category) ?? 0) + 1
    );
  }

  return CATEGORY_ORDER.map((category) => {
    const count = counts.get(category) ?? 0;

    return {
      category,
      count,
      percentage: calculatePercentage(
        count,
        placements.length
      ),
      ...getCategoryInfo(category),
    };
  });
}

export function getPlacementsByCategory(
  placements,
  category
) {
  return placements.filter(
    (placement) =>
      placement.category === category
  );
}

export function getClusterStatistics(cluster) {
  const coreCount = cluster.coreClasses.length;
  const satelliteCount = cluster.satellites.length;
  const totalCount = coreCount + satelliteCount;

  return {
    coreCount,
    satelliteCount,
    totalCount,
    cyclicGroupCount: cluster.cyclicGroups.length,
    corePercentage: calculatePercentage(
      coreCount,
      totalCount
    ),
    satellitePercentage: calculatePercentage(
      satelliteCount,
      totalCount
    ),
  };
}

export function getClusteringSummary(clustering) {
  const counts = new Map(
    getCategoryDistribution(
      clustering.placements
    ).map(({ category, count }) => [
      category,
      count,
    ])
  );

  const coreCount =
    counts.get("CLUSTER_CORE") ?? 0;

  const satelliteCount =
    counts.get("CLUSTER_SATELLITE") ?? 0;

  return {
    nodeCount: clustering.nodeCount,
    clusterCount: clustering.clusters.length,
    coreCount,
    satelliteCount,
    assignedCount: coreCount + satelliteCount,
    sharedCount: counts.get("SHARED") ?? 0,
    transversalCount:
      counts.get("TRANSVERSAL") ?? 0,
    orphanCount: counts.get("ORPHAN") ?? 0,
    entryPointCount:
      counts.get("ENTRY_POINT") ?? 0,
    cyclicGroupCount: clustering.clusters.reduce(
      (sum, cluster) =>
        sum + cluster.cyclicGroups.length,
      0
    ),
    dependencyCount:
      clustering.clusterDependencies.length,
    warningCount: clustering.warnings.length,
    refinementCount:
      clustering.refinementDecisions.length,
    resolution: clustering.resolution,
    modularityLouvain:
      clustering.modularityLouvain,
    modularityFinal:
      clustering.modularityFinal,
    modularityDelta:
      clustering.modularityFinal -
      clustering.modularityLouvain,
  };
}

export function getClusterPlacements(
  placements,
  clusterId
) {
  return placements.filter(
    (placement) =>
      placement.clusterId === clusterId &&
      (
        placement.category === "CLUSTER_CORE" ||
        placement.category === "CLUSTER_SATELLITE"
      )
  );
}

export function getSharedPlacementsForCluster(
  placements,
  clusterId
) {
  return placements.filter(
    (placement) =>
      placement.category === "SHARED" &&
      placement.sharedWith.includes(clusterId)
  );
}

export function filterPlacements(
  placements,
  search = "",
  selectedCategory = "ALL",
  selectedType = "ALL"
) {
  const query = normalizeSearch(search);

  return placements.filter((placement) => {
    const matchesCategory =
      selectedCategory === "ALL" ||
      placement.category === selectedCategory;

    const matchesType =
      selectedType === "ALL" ||
      placement.type === selectedType;

    const searchableText = normalizeSearch(
      [
        placement.id,
        placement.label,
        placement.type,
        getClassTypeInfo(placement.type).label,
        placement.category,
        getCategoryInfo(placement.category).label,
        placement.reason,
        placement.clusterId,
        ...placement.sharedWith,
      ].join(" ")
    );

    return (
      matchesCategory &&
      matchesType &&
      (!query || searchableText.includes(query))
    );
  });
}

function compareDependencies(a, b) {
  return (
    b.weight - a.weight ||
    b.edgeCount - a.edgeCount ||
    a.from.localeCompare(b.from) ||
    a.to.localeCompare(b.to)
  );
}

export function getIncomingClusterDependencies(
  dependencies,
  clusterId
) {
  return dependencies
    .filter(
      (dependency) =>
        dependency.to === clusterId
    )
    .sort(compareDependencies);
}

export function getOutgoingClusterDependencies(
  dependencies,
  clusterId
) {
  return dependencies
    .filter(
      (dependency) =>
        dependency.from === clusterId
    )
    .sort(compareDependencies);
}

export function getClusterDependencyStatistics(
  dependencies,
  clusterId
) {
  const incoming =
    getIncomingClusterDependencies(
      dependencies,
      clusterId
    );

  const outgoing =
    getOutgoingClusterDependencies(
      dependencies,
      clusterId
    );

  return {
    incomingCount: incoming.length,
    outgoingCount: outgoing.length,
    incomingWeight: incoming.reduce(
      (sum, dependency) =>
        sum + dependency.weight,
      0
    ),
    outgoingWeight: outgoing.reduce(
      (sum, dependency) =>
        sum + dependency.weight,
      0
    ),
    incomingEdgeCount: incoming.reduce(
      (sum, dependency) =>
        sum + dependency.edgeCount,
      0
    ),
    outgoingEdgeCount: outgoing.reduce(
      (sum, dependency) =>
        sum + dependency.edgeCount,
      0
    ),
  };
}

export function getWeightDistribution(weights) {
  return [
    {
      key: "intra",
      label: "Intra-clusters",
      weight: weights.intra,
      color: "#2563eb",
    },
    {
      key: "inter",
      label: "Inter-clusters",
      weight: weights.inter,
      color: "#d97706",
    },
    {
      key: "outside",
      label: "Hors clusters",
      weight: weights.outside,
      color: "#64748b",
    },
  ].map((item) => ({
    ...item,
    percentage: calculatePercentage(
      item.weight,
      weights.total
    ),
  }));
}
