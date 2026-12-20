import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  within,
  cleanup,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import App from "../App";

import { checkHealth } from "../services/healthService";
import {
  getAnalysis,
  getGraph,
  getMetrics,
  getClustering,
} from "../services/projectService";

import {
  createClusteringResult,
} from "./fixtures/clusteringFixtures";
import { createGraphFixture } from "./fixtures/graphFixtures";
import { createMetricsResult } from "./fixtures/metricsFixtures";
import { ApiError } from "../services/apiErrors";

vi.mock("../services/healthService", () => ({
  checkHealth: vi.fn(),
}));

vi.mock("../services/projectService", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    getAnalysis: vi.fn(),
    getGraph: vi.fn(),
    getMetrics: vi.fn(),
    getClustering: vi.fn(async (projectId) =>
      createClusteringResult({ projectId })
    ),
  };
});

vi.mock("../components/graph/GraphCanvas", () => ({
  default: () => (
    <div
      role="img"
      aria-label="Graphe interactif simulé"
    />
  ),
}));

const STORAGE_KEY = "microshift:currentProjectId";

const PROJECT_A =
  "12345678-1234-4abc-8def-123456789abc";

const PROJECT_B =
  "87654321-4321-4def-8abc-987654321abc";

const PROJECT_SECTIONS = [
  ["Analyse", "analysis"],
  ["Décomposition", "clustering"],
  ["Graphe interactif", "graph"],
  ["Évaluation", "metrics"],
  ["Aide à la décision", "decision"],
  ["Rapport", "report"],
];

const PLACEHOLDER_SECTIONS =
  PROJECT_SECTIONS.filter(
    ([, section]) =>
      section !== "analysis" &&
      section !== "clustering" &&
      section !== "graph" &&
      section !== "metrics" &&
      section !== "decision"
  );

function projectPath(
  projectId = PROJECT_A,
  section = "analysis"
) {
  return `/projects/${projectId}/${section}`;
}

function createAnalysis(projectId = PROJECT_A) {
  return {
    projectId,
    classCount: 1,
    dependencyCount: 0,

    countByType: {
      SERVICE: 1,
    },

    classes: [
      {
        fqn: "com.example.DemoService",
        simpleName: "DemoService",
        packageName: "com.example",
        filePath:
          "src/main/java/com/example/DemoService.java",
        type: "SERVICE",
        kind: "class",
        annotations: ["Service"],
        methodCount: 2,
        lineCount: 20,
      },
    ],

    dependencies: [],
    parseErrors: [],
  };
}

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return {
    promise,
    resolve,
    reject,
  };
}

function renderApp({
  path = "/",
  storedProject = null,
} = {}) {
  getGraph.mockImplementation(async (projectId) =>
    createGraphFixture(
      createClusteringResult({ projectId })
    )
  );

  getMetrics.mockImplementation(async (projectId, resolution = 1) =>
    createMetricsResult({ projectId, resolution })
  );

  if (storedProject) {
    localStorage.setItem(
      STORAGE_KEY,
      storedProject
    );
  }

  window.history.replaceState(
    {},
    "",
    path
  );

  return render(<App />);
}

function getMain() {
  return screen.getByRole("main");
}

function getNavigation() {
  return screen.getByRole("navigation", {
    name: "Navigation principale",
  });
}

function getHeader() {
  return screen.getByRole("banner");
}

function expectPath(path) {
  expect(window.location.pathname).toBe(path);
}

function expectActiveLink(label) {
  expect(
    within(getNavigation()).getByRole(
      "link",
      {
        name: label,
        exact: true,
      }
    )
  ).toHaveAttribute(
    "aria-current",
    "page"
  );
}

async function expectApiConnected() {
  expect(
    await within(getHeader()).findByText(
      "API connectée"
    )
  ).toBeInTheDocument();
}

async function expectAnalysisCompleted() {
  expect(
    await within(getMain()).findByText(
      "Analyse statique terminée"
    )
  ).toBeInTheDocument();
}

beforeEach(() => {
  window.history.replaceState({}, "", "/");

  checkHealth.mockReset();

  checkHealth.mockResolvedValue({
    status: "UP",
  });

  getAnalysis.mockReset();

  getAnalysis.mockImplementation(
    async (projectId) =>
      createAnalysis(projectId)
  );
  getClustering.mockImplementation(
  async (projectId) =>
    createClusteringResult({ projectId })
);
});

afterEach(() => {
  cleanup();

  window.history.replaceState(
    {},
    "",
    "/"
  );
});

describe("App - structure générale", () => {
  it("affiche le Header global", async () => {
    renderApp();

    expect(getHeader()).toBeInTheDocument();

    await expectApiConnected();
  });

  it("affiche la navigation principale", async () => {
    renderApp();

    expect(
      getNavigation()
    ).toBeInTheDocument();

    await expectApiConnected();
  });

  it("affiche la zone principale", async () => {
    renderApp();

    expect(getMain()).toHaveAttribute(
      "id",
      "main-content"
    );

    await expectApiConnected();
  });

  it("affiche le footer global", async () => {
    renderApp();

    expect(
      screen.getByRole("contentinfo")
    ).toBeInTheDocument();

    await expectApiConnected();
  });

  it("vérifie la disponibilité du backend au démarrage", async () => {
    renderApp();

    await expectApiConnected();

    expect(checkHealth).toHaveBeenCalledTimes(1);

    expect(checkHealth).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
    });
  });
});

describe("App - routes publiques", () => {
  it("affiche la page d'accueil sur /", async () => {
    renderApp();

    expect(
      within(getMain()).getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();

    expectPath("/");
    expectActiveLink("Accueil");

    await expectApiConnected();
  });

  it("affiche la page d'importation sur /upload", async () => {
    renderApp({
      path: "/upload",
    });

    expect(
      within(getMain()).getByRole("heading", {
        name: "Importer un projet",
        level: 1,
      })
    ).toBeInTheDocument();

    expectPath("/upload");
    expectActiveLink("Importation");

    await expectApiConnected();
  });

  it("affiche l'accueil sans appeler le service Analysis", async () => {
    renderApp();

    await expectApiConnected();

    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it("affiche l'importation sans appeler le service Analysis", async () => {
    renderApp({
      path: "/upload",
    });

    await expectApiConnected();

    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it("désactive l'importation lorsqu'aucun fichier n'est sélectionné", async () => {
    renderApp({
      path: "/upload",
    });

    expect(
      within(getMain()).getByRole("button", {
        name: "Importer le projet",
        exact: true,
      })
    ).toBeDisabled();

    await expectApiConnected();
  });
});

describe("App - route Analyse", () => {
  it("affiche la véritable page d'analyse", async () => {
    renderApp({
      path: projectPath(),
    });

    expect(
      within(getMain()).getByRole("heading", {
        name: "Analyse statique",
        level: 1,
      })
    ).toBeInTheDocument();

    await expectAnalysisCompleted();
    await expectApiConnected();

    expectActiveLink("Analyse");
  });

  it("transmet l'identifiant du projet au service Analysis", async () => {
    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(getAnalysis).toHaveBeenCalledTimes(1);

    expect(getAnalysis).toHaveBeenCalledWith(
      PROJECT_A,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("affiche les données retournées par le service Analysis", async () => {
    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(
      within(getMain()).getAllByText(
        "DemoService",
        { exact: true }
      ).length
    ).toBeGreaterThan(0);
  });

  it("affiche l'identifiant du projet analysé", async () => {
    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(
      within(getMain()).getByText(
        PROJECT_A,
        { exact: true }
      )
    ).toBeInTheDocument();
  });

  it("affiche le chargement pendant l'analyse", async () => {
    const deferred = createDeferred();

    getAnalysis.mockReturnValueOnce(
      deferred.promise
    );

    renderApp({
      path: projectPath(),
    });

    expect(
      within(getMain()).getByRole("heading", {
        name: "Analyse du code source en cours",
      })
    ).toBeInTheDocument();

    expect(
      within(getMain()).getByRole("button", {
        name: "Relancer l'analyse",
      })
    ).toBeDisabled();

    await expectApiConnected();

    await act(async () => {
      deferred.resolve(createAnalysis());
    });

    await expectAnalysisCompleted();
  });

  it("affiche une erreur lorsque le projet est introuvable", async () => {
    getAnalysis.mockRejectedValueOnce(
      new ApiError("Projet introuvable.", {
        status: 404,
        code: "HTTP_404",
      })
    );

    renderApp({
      path: projectPath(),
    });

    expect(
      await within(getMain()).findByRole(
        "alert"
      )
    ).toHaveTextContent(
      "Projet introuvable."
    );

    expect(
      within(getMain()).getByRole("heading", {
        name: "Impossible de réaliser l'analyse",
      })
    ).toBeInTheDocument();

    await expectApiConnected();
  });

  it("permet de réessayer après une erreur d'analyse", async () => {
    const user = userEvent.setup();

    getAnalysis.mockRejectedValueOnce(
      new ApiError("Erreur réseau.", {
        code: "NETWORK_ERROR",
      })
    );

    renderApp({
      path: projectPath(),
    });

    await within(getMain()).findByRole(
      "alert"
    );

    await user.click(
      within(getMain()).getByRole("button", {
        name: "Réessayer",
      })
    );

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(getAnalysis).toHaveBeenCalledTimes(2);
  });
});

describe("App - routes projet en cours d'intégration", () => {
  it.each(PLACEHOLDER_SECTIONS)(
    "affiche la page placeholder de %s",
    async (label, section) => {
      renderApp({
        path: projectPath(PROJECT_A, section),
      });

      expect(
        within(getMain()).getByRole("heading", {
          level: 1,
        })
      ).toBeInTheDocument();

      expect(
        within(getMain()).getByRole("heading", {
          name: "Fonctionnalité en cours d'intégration",
        })
      ).toBeInTheDocument();

      expect(
        within(getMain()).getByText(
          "Développement en cours"
        )
      ).toBeInTheDocument();

      expectActiveLink(label);

      expectPath(
        projectPath(PROJECT_A, section)
      );

      await expectApiConnected();

      expect(getAnalysis).not.toHaveBeenCalled();
    }
  );

  it.each(PLACEHOLDER_SECTIONS)(
    "affiche l'identifiant du projet dans %s",
    async (_label, section) => {
      renderApp({
        path: projectPath(PROJECT_A, section),
      });

      expect(
        within(getMain()).getByText(
          PROJECT_A,
          { exact: true }
        )
      ).toBeInTheDocument();

      await expectApiConnected();
    }
  );
});
describe("App - route du graphe", () => {
  it("affiche la page graphique fonctionnelle", async () => {
    renderApp({
      path: projectPath(PROJECT_A, "graph"),
    });

    expect(
      await within(getMain()).findByRole("heading", {
        name: "Graphe de dépendances",
        level: 1,
      })
    ).toBeInTheDocument();

    expect(
      await within(getMain()).findByRole("img", {
        name: "Graphe interactif simulé",
      })
    ).toBeInTheDocument();

    expectActiveLink("Graphe interactif");

    expect(getGraph).toHaveBeenCalledWith(
      PROJECT_A,
      { signal: expect.any(AbortSignal) }
    );

    expect(getClustering).toHaveBeenCalledWith(
      PROJECT_A,
      1,
      { signal: expect.any(AbortSignal) }
    );

    await expectApiConnected();
  });

  it("affiche l'identifiant du projet dans le graphe", async () => {
    renderApp({
      path: projectPath(PROJECT_A, "graph"),
    });

    expect(
      await within(getMain()).findByText(PROJECT_A, {
        exact: true,
      })
    ).toBeInTheDocument();

    expect(
      await within(getMain()).findByRole("img", {
        name: "Graphe interactif simulé",
      })
    ).toBeInTheDocument();
  });
});

describe("App - route d'aide à la décision", () => {
  it("affiche les recommandations", async () => {
    renderApp({ path: projectPath(PROJECT_A, "decision") });
    expect(await within(getMain()).findByRole("region", {
      name: "Synthèse de la décision",
    })).toBeInTheDocument();
    expect(getMetrics).toHaveBeenCalledWith(PROJECT_A, 1, {
      signal: expect.any(AbortSignal),
    });
    expectActiveLink("Aide à la décision");
    await expectApiConnected();
  });

  it("affiche l'identifiant du projet", async () => {
    renderApp({ path: projectPath(PROJECT_A, "decision") });
    expect(await within(getMain()).findByText(PROJECT_A, { exact: true }))
      .toBeInTheDocument();
    await within(getMain()).findByRole("region", { name: "Synthèse de la décision" });
  });
});

describe("App - route d'évaluation", () => {
  it("affiche l'évaluation fonctionnelle", async () => {
    renderApp({ path: projectPath(PROJECT_A, "metrics") });
    expect(await within(getMain()).findByRole("region", {
      name: "Résumé de l'évaluation",
    })).toBeInTheDocument();
    expect(getMetrics).toHaveBeenCalledWith(PROJECT_A, 1, {
      signal: expect.any(AbortSignal),
    });
    expectActiveLink("Évaluation");
    await expectApiConnected();
  });

  it("affiche l'identifiant du projet évalué", async () => {
    renderApp({ path: projectPath(PROJECT_A, "metrics") });
    expect(await within(getMain()).findByText(PROJECT_A, { exact: true }))
      .toBeInTheDocument();
    await within(getMain()).findByRole("region", { name: "Résumé de l'évaluation" });
  });
});

describe("App - route de décomposition", () => {
  it("affiche la page de décomposition fonctionnelle", async () => {
    renderApp({
      path: projectPath(PROJECT_A, "clustering"),
    });

    expect(
      within(getMain()).getByRole("heading", {
        name: "Décomposition en microservices",
        level: 1,
      })
    ).toBeInTheDocument();

    expect(
      await within(getMain()).findByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).toBeInTheDocument();

    expectActiveLink("Décomposition");

    expectPath(
      projectPath(PROJECT_A, "clustering")
    );

    await expectApiConnected();

    expect(getClustering).toHaveBeenCalledWith(
      PROJECT_A,
      1,
      expect.objectContaining({
        signal: expect.any(AbortSignal),
      })
    );

    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it("affiche l'identifiant du projet dans Décomposition", async () => {
    renderApp({
      path: projectPath(PROJECT_A, "clustering"),
    });

    expect(
      within(getMain()).getByText(PROJECT_A, {
        exact: true,
      })
    ).toBeInTheDocument();

    expect(
      await within(getMain()).findByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).toBeInTheDocument();

    await expectApiConnected();
  });
});
describe("App - routes invalides et page 404", () => {
  it.each(PROJECT_SECTIONS)(
    "refuse un UUID invalide dans %s",
    async (_label, section) => {
      renderApp({
        path: projectPath("invalid-id", section),
      });

      if (section === "clustering") {
  expect(
    within(getMain()).getByRole("heading", {
      name: "Identifiant du projet invalide",
      level: 1,
    })
  ).toBeInTheDocument();

  expect(
    within(getMain()).getByRole("alert")
  ).toBeInTheDocument();

  expect(
    within(getMain()).getByRole("link", {
      name: "Importer un projet",
    })
  ).toHaveAttribute("href", "/upload");

  expect(getClustering).not.toHaveBeenCalled();
} else if (section === "graph") {
  expect(
    await within(getMain()).findByRole("heading", {
      name: "Identifiant du projet invalide",
      level: 1,
    })
  ).toBeInTheDocument();

  expect(
    within(getMain()).getByRole("alert")
  ).toBeInTheDocument();

  expect(
    within(getMain()).getByRole("link", {
      name: "Importer un projet",
    })
  ).toHaveAttribute("href", "/upload");

  expect(getGraph).not.toHaveBeenCalled();
  expect(getClustering).not.toHaveBeenCalled();
} else if (section === "metrics" || section === "decision") {
  expect(within(getMain()).getByRole("heading", {
    name: "Identifiant du projet invalide", level: 1,
  })).toBeInTheDocument();
  expect(within(getMain()).getByRole("alert")).toBeInTheDocument();
  expect(getMetrics).not.toHaveBeenCalled();
} else {
  expect(
    within(getMain()).getByRole("heading", {
      name: "Identifiant de projet invalide",
      level: 1,
    })
  ).toBeInTheDocument();

  expect(
    within(getMain()).getByText("404", {
      exact: true,
    })
  ).toBeInTheDocument();
}

      expect(
        localStorage.getItem(STORAGE_KEY)
      ).toBeNull();

      await expectApiConnected();

      expect(getAnalysis).not.toHaveBeenCalled();
    }
  );

  it.each([
    "/unknown-page",
    "/projects",
    `/projects/${PROJECT_A}`,
    `/projects/${PROJECT_A}/unknown`,
    `/projects/${PROJECT_A}/analysis/extra`,
  ])(
    "affiche une page 404 pour %s",
    async (path) => {
      renderApp({ path });

      expect(
        within(getMain()).getByRole("heading", {
          name: "Page introuvable",
          level: 1,
        })
      ).toBeInTheDocument();

      expect(
        within(getMain()).getByText("404", {
          exact: true,
        })
      ).toBeInTheDocument();

      await expectApiConnected();
    }
  );

  it("permet de revenir à l'accueil depuis la page 404", async () => {
    const user = userEvent.setup();

    renderApp({
      path: "/unknown-page",
    });

    await expectApiConnected();

    await user.click(
      within(getMain()).getByRole("link", {
        name: "Retour à l'accueil",
      })
    );

    expectPath("/");

    expect(
      within(getMain()).getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();
  });
});

describe("App - navigation entre les pages", () => {
  it("navigue vers l'importation depuis le bouton d'accueil", async () => {
    const user = userEvent.setup();

    renderApp();

    await expectApiConnected();

    await user.click(
      within(getMain()).getByRole("link", {
        name: "Importer un projet ZIP",
      })
    );

    expectPath("/upload");
    expectActiveLink("Importation");

    expect(
      within(getMain()).getByRole("heading", {
        name: "Importer un projet",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("navigue vers l'accueil depuis la Sidebar", async () => {
    const user = userEvent.setup();

    renderApp({
      path: "/upload",
    });

    await expectApiConnected();

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Accueil",
        exact: true,
      })
    );

    expectPath("/");
    expectActiveLink("Accueil");

    expect(
      within(getMain()).getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it.each(PROJECT_SECTIONS)(
    "navigue vers la section %s depuis la Sidebar",
    async (label, section) => {
      const user = userEvent.setup();

      renderApp({
        storedProject: PROJECT_A,
      });

      await expectApiConnected();

      await user.click(
        within(getNavigation()).getByRole("link", {
          name: label,
          exact: true,
        })
      );

      expectPath(
        projectPath(PROJECT_A, section)
      );

      expectActiveLink(label);

      if (section === "analysis") {
  await expectAnalysisCompleted();
} else if (section === "clustering") {
  expect(
    within(getMain()).getByRole("heading", {
      name: "Décomposition en microservices",
      level: 1,
    })
  ).toBeInTheDocument();

  expect(
    await within(getMain()).findByRole("region", {
      name: "Résumé de la décomposition",
    })
  ).toBeInTheDocument();
} else if (section === "graph") {
  expect(
    await within(getMain()).findByRole("heading", {
      name: "Graphe de dépendances",
      level: 1,
    })
  ).toBeInTheDocument();

  expect(
    await within(getMain()).findByRole("img", {
      name: "Graphe interactif simulé",
    })
  ).toBeInTheDocument();
} else if (section === "decision") {
  expect(await within(getMain()).findByRole("region", {
    name: "Synthèse de la décision",
  })).toBeInTheDocument();
} else if (section === "metrics") {
  expect(await within(getMain()).findByRole("region", {
    name: "Résumé de l'évaluation",
  })).toBeInTheDocument();
} else {
  expect(
    within(getMain()).getByRole("heading", {
      name: "Fonctionnalité en cours d'intégration",
    })
  ).toBeInTheDocument();
}
    }
  );

  it("passe de l'analyse à la décomposition", async () => {
    const user = userEvent.setup();

    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    await user.click(
      within(getMain()).getByRole("link", {
        name: "Continuer vers la décomposition",
      })
    );

    expectPath(
      projectPath(PROJECT_A, "clustering")
    );

    expectActiveLink("Décomposition");

    expect(
  within(getMain()).getByRole("heading", {
    name: "Décomposition en microservices",
    level: 1,
  })
).toBeInTheDocument();

expect(
  await within(getMain()).findByRole("region", {
    name: "Résumé de la décomposition",
  })
).toBeInTheDocument();

expect(getClustering).toHaveBeenCalledWith(
  PROJECT_A,
  1,
  expect.objectContaining({
    signal: expect.any(AbortSignal),
  })
);
  });

  it("reprend le projet courant depuis l'importation", async () => {
    const user = userEvent.setup();

    renderApp({
      path: "/upload",
      storedProject: PROJECT_A,
    });

    await expectApiConnected();

    await user.click(
      within(getMain()).getByRole("link", {
        name: "Reprendre le projet courant",
      })
    );

    expectPath(projectPath());

    await expectAnalysisCompleted();
  });

  it("ne relance pas Health lors des changements de page", async () => {
    const user = userEvent.setup();

    renderApp({
      storedProject: PROJECT_A,
    });

    await expectApiConnected();

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Importation",
      })
    );

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Analyse",
        exact: true,
      })
    );

    await expectAnalysisCompleted();

    expect(checkHealth).toHaveBeenCalledTimes(1);
  });
});

describe("App - persistance du projet", () => {
  it("désactive les six sections sans projet courant", async () => {
    renderApp();

    const navigation = getNavigation();

    for (const [label] of PROJECT_SECTIONS) {
      expect(
        within(navigation).getByRole("button", {
          name: label,
          exact: true,
        })
      ).toBeDisabled();
    }

    await expectApiConnected();
  });

  it("active les six sections avec un projet stocké", async () => {
    renderApp({
      storedProject: PROJECT_A,
    });

    for (const [label, section] of PROJECT_SECTIONS) {
      expect(
        within(getNavigation()).getByRole("link", {
          name: label,
          exact: true,
        })
      ).toHaveAttribute(
        "href",
        projectPath(PROJECT_A, section)
      );
    }

    await expectApiConnected();
  });

  it("enregistre le projet lors d'un accès direct", async () => {
    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("donne la priorité au projet présent dans l'URL", async () => {
    renderApp({
      path: projectPath(PROJECT_B),
      storedProject: PROJECT_A,
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_B);

    expect(getAnalysis).toHaveBeenCalledWith(
      PROJECT_B,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("conserve le projet après un accès direct puis un retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Accueil",
        exact: true,
      })
    );

    expectPath("/");

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);

    expect(
      within(getNavigation()).getByRole("link", {
        name: "Analyse",
        exact: true,
      })
    ).toHaveAttribute(
      "href",
      projectPath()
    );
  });

  it("ne restaure pas un ancien projet après le retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderApp({
      path: projectPath(PROJECT_B),
      storedProject: PROJECT_A,
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Accueil",
        exact: true,
      })
    );

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_B);

    expect(
      within(getNavigation()).getByRole("link", {
        name: "Analyse",
        exact: true,
      })
    ).toHaveAttribute(
      "href",
      projectPath(PROJECT_B)
    );
  });

  it("préserve le projet courant face à un UUID invalide", async () => {
    renderApp({
      path: projectPath("invalid-id"),
      storedProject: PROJECT_A,
    });

    await expectApiConnected();

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);

    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it("restaure le projet après démontage et remontage de l'application", async () => {
    const firstView = renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    firstView.unmount();

    renderApp({
      path: "/",
    });

    await expectApiConnected();

    expect(
      within(getNavigation()).getByRole("link", {
        name: "Analyse",
        exact: true,
      })
    ).toHaveAttribute(
      "href",
      projectPath()
    );

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });
});

describe("App - résilience et nettoyage", () => {
  it("affiche l'accueil lorsque le backend est indisponible", async () => {
    checkHealth.mockResolvedValueOnce({
      status: "DOWN",
    });

    renderApp();

    expect(
      await within(getHeader()).findByText(
        "API indisponible"
      )
    ).toBeInTheDocument();

    expect(
      within(getMain()).getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("permet la navigation malgré une erreur Health", async () => {
    const user = userEvent.setup();

    checkHealth.mockRejectedValueOnce(
      new ApiError("Erreur réseau", {
        code: "NETWORK_ERROR",
      })
    );

    renderApp();

    await within(getHeader()).findByText(
      "API indisponible"
    );

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Importation",
      })
    );

    expectPath("/upload");

    expect(
      within(getMain()).getByRole("heading", {
        name: "Importer un projet",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("annule l'analyse lorsqu'on quitte la page", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();

    getAnalysis.mockReturnValueOnce(
      deferred.promise
    );

    renderApp({
      path: projectPath(),
    });

    await expectApiConnected();

    const signal =
      getAnalysis.mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Accueil",
        exact: true,
      })
    );

    expectPath("/");

    expect(signal.aborted).toBe(true);

    await act(async () => {
      deferred.resolve(createAnalysis());
    });

    expect(
      within(getMain()).getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("annule Health et Analysis au démontage de l'application", async () => {
    const view = renderApp({
      path: projectPath(),
    });

    await expectAnalysisCompleted();
    await expectApiConnected();

    const healthSignal =
      checkHealth.mock.calls[0][0].signal;

    const analysisSignal =
      getAnalysis.mock.calls[0][1].signal;

    view.unmount();

    expect(healthSignal.aborted).toBe(true);
    expect(analysisSignal.aborted).toBe(true);
  });

  it("maintient le layout pendant les changements de page", async () => {
    const user = userEvent.setup();

    renderApp();

    await expectApiConnected();

    const initialHeader = getHeader();
    const initialNavigation = getNavigation();

    await user.click(
      within(getNavigation()).getByRole("link", {
        name: "Importation",
      })
    );

    expect(getHeader()).toBe(initialHeader);

    expect(getNavigation()).toBe(
      initialNavigation
    );

    expectPath("/upload");
  });
});