import { describe, it, expect } from "vitest";

import {
  PROJECT_SECTIONS,
  isValidProjectId,
  buildProjectPath,
  getProjectRoute,
  getPageLabel,
} from "../../utils/projectRoutes.js";

const PROJECT_ID = "12345678-1234-4abc-8def-123456789abc";

const EXPECTED_SECTIONS = [
  "analysis",
  "clustering",
  "graph",
  "metrics",
  "decision",
  "report",
];

describe("PROJECT_SECTIONS", () => {
  it("contient exactement les six sections attendues", () => {
    expect(
      PROJECT_SECTIONS.map((section) => section.key)
    ).toEqual(EXPECTED_SECTIONS);
  });

  it("ne contient aucune clé dupliquée", () => {
    const keys = PROJECT_SECTIONS.map(
      (section) => section.key
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("fournit les informations de chaque section", () => {
    for (const section of PROJECT_SECTIONS) {
      expect(section.key).toBeTruthy();
      expect(section.label).toBeTruthy();
      expect(section.title).toBeTruthy();
      expect(section.description).toBeTruthy();
    }
  });
});

describe("isValidProjectId", () => {
  it("accepte un UUID valide", () => {
    expect(isValidProjectId(PROJECT_ID)).toBe(true);
  });

  it("accepte un UUID en majuscules", () => {
    expect(
      isValidProjectId(PROJECT_ID.toUpperCase())
    ).toBe(true);
  });

  it("accepte un UUID nul syntaxiquement valide", () => {
    expect(
      isValidProjectId(
        "00000000-0000-0000-0000-000000000000"
      )
    ).toBe(true);
  });

  it.each([
    "",
    "invalid-id",
    "12345678",
    "12345678-1234-4abc-8def-123456789ab",
    "12345678-1234-4abc-8def-123456789abz",
    ` ${PROJECT_ID}`,
    `${PROJECT_ID} `,
    null,
    undefined,
    123,
    {},
    [],
  ])("rejette un identifiant invalide : %j", (value) => {
    expect(isValidProjectId(value)).toBe(false);
  });
});

describe("buildProjectPath", () => {
  it.each(EXPECTED_SECTIONS)(
    "construit la route de la section %s",
    (section) => {
      expect(
        buildProjectPath(PROJECT_ID, section)
      ).toBe(`/projects/${PROJECT_ID}/${section}`);
    }
  );

  it("normalise l'identifiant en minuscules", () => {
    expect(
      buildProjectPath(
        PROJECT_ID.toUpperCase(),
        "analysis"
      )
    ).toBe(`/projects/${PROJECT_ID}/analysis`);
  });

  it("rejette un identifiant invalide", () => {
    expect(() =>
      buildProjectPath("invalid-id", "analysis")
    ).toThrow("Identifiant de projet invalide.");
  });

  it("rejette une section inconnue", () => {
    expect(() =>
      buildProjectPath(PROJECT_ID, "unknown")
    ).toThrow("Section de projet inconnue.");
  });

  it("rejette une section absente", () => {
    expect(() =>
      buildProjectPath(PROJECT_ID)
    ).toThrow("Section de projet inconnue.");
  });
});

describe("getProjectRoute", () => {
  it.each(EXPECTED_SECTIONS)(
    "identifie correctement la section %s",
    (section) => {
      const result = getProjectRoute(
        `/projects/${PROJECT_ID}/${section}`
      );

      expect(result.projectId).toBe(PROJECT_ID);
      expect(result.section.key).toBe(section);
    }
  );

  it("accepte un slash final", () => {
    const result = getProjectRoute(
      `/projects/${PROJECT_ID}/analysis/`
    );

    expect(result.section.key).toBe("analysis");
  });

  it("reconnaît une route en majuscules", () => {
    const result = getProjectRoute(
      `/PROJECTS/${PROJECT_ID.toUpperCase()}/ANALYSIS`
    );

    expect(result.projectId).toBe(
      PROJECT_ID.toUpperCase()
    );

    expect(result.section.key).toBe("analysis");
  });

  it("extrait un identifiant même s'il est invalide", () => {
    const result = getProjectRoute(
      "/projects/invalid-id/analysis"
    );

    expect(result.projectId).toBe("invalid-id");
    expect(result.section.key).toBe("analysis");
  });

  it.each([
    "/",
    "/upload",
    "/projects",
    `/projects/${PROJECT_ID}`,
    `/projects/${PROJECT_ID}/unknown`,
    `/projects/${PROJECT_ID}/analysis/details`,
    "/projects//analysis",
    "/unknown",
  ])("ne reconnaît pas la route %s", (pathname) => {
    expect(getProjectRoute(pathname)).toBeNull();
  });
});

describe("getPageLabel", () => {
  it("retourne le libellé de l'accueil", () => {
    expect(getPageLabel("/")).toBe("Accueil");
  });

  it.each([
    "/upload",
    "/upload/",
    "/UPLOAD",
  ])("retourne le libellé d'importation pour %s", (path) => {
    expect(getPageLabel(path)).toBe("Importation");
  });

  it.each([
    ["analysis", "Analyse"],
    ["clustering", "Décomposition"],
    ["graph", "Graphe interactif"],
    ["metrics", "Évaluation"],
    ["decision", "Aide à la décision"],
    ["report", "Rapport"],
  ])("retourne le libellé de %s", (section, label) => {
    expect(
      getPageLabel(`/projects/${PROJECT_ID}/${section}`)
    ).toBe(label);
  });

  it("signale un identifiant de projet invalide", () => {
    expect(
      getPageLabel("/projects/invalid-id/analysis")
    ).toBe("Projet invalide");
  });

  it("signale une page inconnue", () => {
    expect(
      getPageLabel("/unknown")
    ).toBe("Page introuvable");
  });

  it("signale une section inconnue", () => {
    expect(
      getPageLabel(`/projects/${PROJECT_ID}/unknown`)
    ).toBe("Page introuvable");
  });
});