export const PROJECT_SECTIONS = [
  {
    key: "analysis",
    label: "Analyse",
    title: "Analyse statique",
    description:
      "Consulter les classes Java, leurs rôles et leurs dépendances.",
  },
  {
    key: "clustering",
    label: "Décomposition",
    title: "Décomposition intelligente",
    description:
      "Explorer les microservices candidats identifiés par Louvain.",
  },
  {
    key: "graph",
    label: "Graphe interactif",
    title: "Graphe de dépendances",
    description:
      "Visualiser les classes et les relations entre les clusters.",
  },
  {
    key: "metrics",
    label: "Évaluation",
    title: "Évaluation quantitative",
    description:
      "Consulter les métriques et comparer les décompositions.",
  },
  {
    key: "decision",
    label: "Aide à la décision",
    title: "Aide à la décision",
    description:
      "Ajuster et valider les propositions de décomposition.",
  },
  {
    key: "report",
    label: "Rapport",
    title: "Rapport de migration",
    description:
      "Consulter la synthèse et les recommandations de migration.",
  },
];

export function isValidProjectId(projectId) {
  return (
    typeof projectId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      projectId
    )
  );
}

export function buildProjectPath(projectId, section) {
  if (!isValidProjectId(projectId)) {
    throw new Error("Identifiant de projet invalide.");
  }

  if (!PROJECT_SECTIONS.some((item) => item.key === section)) {
    throw new Error("Section de projet inconnue.");
  }

  return `/projects/${projectId.toLowerCase()}/${section}`;
}

export function getProjectRoute(pathname) {
  const match = pathname.match(
    /^\/projects\/([^/]+)\/([^/]+)\/?$/i
  );

  if (!match) {
    return null;
  }

  const section = PROJECT_SECTIONS.find(
    (item) => item.key === match[2].toLowerCase()
  );

  if (!section) {
    return null;
  }

  return {
    projectId: match[1],
    section,
  };
}

export function getPageLabel(pathname) {
  if (pathname === "/") {
    return "Accueil";
  }

  if (/^\/upload\/?$/i.test(pathname)) {
    return "Importation";
  }

  const projectRoute = getProjectRoute(pathname);

  if (projectRoute) {
    return isValidProjectId(projectRoute.projectId)
      ? projectRoute.section.label
      : "Projet invalide";
  }

  return "Page introuvable";
}