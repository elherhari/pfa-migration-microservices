export const GRAPH_CATEGORIES = [
  { value: "CLUSTER_CORE", label: "Classe métier" },
  { value: "CLUSTER_SATELLITE", label: "Classe satellite" },
  { value: "SHARED", label: "Classe partagée" },
  { value: "TRANSVERSAL", label: "Classe transversale" },
  { value: "ORPHAN", label: "Classe orpheline" },
  { value: "ENTRY_POINT", label: "Point d'entrée" },
];

export const EDGE_LABELS = {
  "internal-edge": "Intra-clusters",
  "external-edge": "Inter-clusters",
  "outside-edge": "Hors clusters",
};

export function getVisibleGraphIds(
  elements,
  {
    query = "",
    category = "",
    clusterId = "",
    edgeType = "",
  } = {}
) {
  const visible = new Set();

  const normalizedQuery = query
    .trim()
    .toLowerCase();

  for (const element of elements) {
    if (!element.classes.includes("java-class")) {
      continue;
    }

    const data = element.data;

    const matchesQuery = [
      data.label,
      data.classId,
      data.packageName,
      data.type,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(normalizedQuery)
    );

    if (
      matchesQuery &&
      (!category || data.category === category) &&
      (!clusterId || data.clusterId === clusterId)
    ) {
      visible.add(data.id);

      if (data.parent) {
        visible.add(data.parent);
      }
    }
  }

  for (const element of elements) {
    if (
      element.group === "edges" &&
      visible.has(element.data.source) &&
      visible.has(element.data.target) &&
      (!edgeType || element.data.edgeType === edgeType)
    ) {
      visible.add(element.data.id);
    }
  }

  return visible;
}