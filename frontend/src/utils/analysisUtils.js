export const CLASS_TYPES = {
  CONTROLLER: {
    label: "Controller",
    color: "#2563eb",
    background: "#dbeafe",
  },
  SERVICE: {
    label: "Service",
    color: "#b45309",
    background: "#fef3c7",
  },
  REPOSITORY: {
    label: "Repository",
    color: "#7c3aed",
    background: "#ede9fe",
  },
  ENTITY: {
    label: "Entity",
    color: "#15803d",
    background: "#dcfce7",
  },
  DTO: {
    label: "DTO",
    color: "#0e7490",
    background: "#cffafe",
  },
  CONFIGURATION: {
    label: "Configuration",
    color: "#9333ea",
    background: "#f3e8ff",
  },
  SECURITY: {
    label: "Security",
    color: "#dc2626",
    background: "#fee2e2",
  },
  EXCEPTION: {
    label: "Exception",
    color: "#475569",
    background: "#e2e8f0",
  },
  OTHER: {
    label: "Autre",
    color: "#64748b",
    background: "#f1f5f9",
  },
};

export const DEPENDENCY_KINDS = {
  EXTENDS: "Héritage",
  IMPLEMENTS: "Implémentation",
  FIELD: "Attribut",
  PARAMETER: "Paramètre",
  RETURN_TYPE: "Type de retour",
  INSTANTIATION: "Instanciation",
  STATIC_REFERENCE: "Référence statique",
  LOCAL_VARIABLE: "Variable locale",
  USAGE: "Utilisation",
};

export function getClassTypeInfo(type) {
  return (
    CLASS_TYPES[type] ?? {
      label: type || "Inconnu",
      color: "#64748b",
      background: "#f1f5f9",
    }
  );
}

export function getDependencyKindLabel(kind) {
  return DEPENDENCY_KINDS[kind] ?? kind;
}

export function getSimpleName(fqn) {
  if (typeof fqn !== "string") {
    return "";
  }

  return fqn.split(".").pop();
}

export function formatNumber(value) {
  return new Intl.NumberFormat("fr-FR").format(
    value ?? 0
  );
}

export function getTypeDistribution(countByType = {}) {
  return Object.entries(countByType ?? {})
    .filter(([, count]) => count > 0)
    .map(([type, count]) => ({
      type,
      count,
      ...getClassTypeInfo(type),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.label.localeCompare(b.label)
    );
}

export function calculatePercentage(value, total) {
  if (total <= 0) {
    return 0;
  }

  return (value / total) * 100;
}

export function normalizeSearch(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function filterClasses(
  classes,
  search = "",
  selectedType = "ALL"
) {
  const query = normalizeSearch(search);

  return classes.filter((classInfo) => {
    const matchesType =
      selectedType === "ALL" ||
      classInfo.type === selectedType;

    const searchableText = normalizeSearch(
      [
        classInfo.simpleName,
        classInfo.fqn,
        classInfo.packageName,
        classInfo.filePath,
        classInfo.kind,
        ...(classInfo.annotations ?? []),
      ].join(" ")
    );

    const matchesSearch =
      !query || searchableText.includes(query);

    return matchesType && matchesSearch;
  });
}

export function filterDependencies(
  dependencies,
  search = "",
  selectedKind = "ALL"
) {
  const query = normalizeSearch(search);

  return dependencies.filter((dependency) => {
    const matchesKind =
      selectedKind === "ALL" ||
      Object.hasOwn(
        dependency.kinds ?? {},
        selectedKind
      );

    const searchableText = normalizeSearch(
      `${dependency.from} ${dependency.to}`
    );

    const matchesSearch =
      !query || searchableText.includes(query);

    return matchesKind && matchesSearch;
  });
}