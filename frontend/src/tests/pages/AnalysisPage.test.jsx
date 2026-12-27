import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import {
  render,
  screen,
  within,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import AnalysisPage from "../../pages/AnalysisPage";

import {
  getAnalysis,
} from "../../services/projectService";

import {
  ApiError,
} from "../../services/apiErrors";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  INVALID_PROJECT_ID,
  createAnalysisResult,
  createEmptyAnalysis,
  createPartialAnalysis,
  createLargeAnalysis,
  createDeferred,
} from "../fixtures/analysisFixtures";

vi.mock("../../services/projectService", () => ({
  getAnalysis: vi.fn(),
}));

const mockedGetAnalysis = vi.mocked(getAnalysis);

const ANALYSIS_PATH =
  `/projects/${PROJECT_ID}/analysis`;

const SECOND_ANALYSIS_PATH =
  `/projects/${SECOND_PROJECT_ID}/analysis`;

const CLUSTERING_PATH =
  `/projects/${PROJECT_ID}/clustering`;

function LocationProbe() {
  const location = useLocation();

  return (
    <div data-testid="current-location">
      {location.pathname}
    </div>
  );
}

function TestApplication() {
  return (
    <>
      <nav aria-label="Navigation de test">
        <Link to={ANALYSIS_PATH}>
          Projet principal
        </Link>

        <Link to={SECOND_ANALYSIS_PATH}>
          Deuxième projet
        </Link>

        <Link to="/upload">
          Quitter l'analyse
        </Link>
      </nav>

      <LocationProbe />

      <Routes>
        <Route
          path="/projects/:projectId/analysis"
          element={<AnalysisPage />}
        />

        <Route
          path="/projects/:projectId/clustering"
          element={
            <h1>Destination décomposition</h1>
          }
        />

        <Route
          path="/upload"
          element={
            <h1>Destination importation</h1>
          }
        />

        <Route
          path="/"
          element={
            <h1>Destination accueil</h1>
          }
        />
      </Routes>
    </>
  );
}

function renderPage({
  path = ANALYSIS_PATH,
  analysis = createAnalysisResult(),
  deferred = null,
  error = null,
} = {}) {
  const user = userEvent.setup();

  if (deferred) {
    mockedGetAnalysis.mockReturnValue(
      deferred.promise
    );
  } else if (error) {
    mockedGetAnalysis.mockRejectedValue(error);
  } else {
    mockedGetAnalysis.mockResolvedValue(
      analysis
    );
  }

  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <TestApplication />
    </MemoryRouter>
  );

  return {
    ...view,
    user,
    analysis,
  };
}

async function waitForSuccess() {
  return screen.findByText(
    "Analyse statique terminée"
  );
}

function getReloadButton() {
  return screen.getByRole("button", {
    name: "Relancer l'analyse",
  });
}

function getContinueLink() {
  return screen.getByRole("link", {
    name: "Continuer vers la décomposition",
  });
}



function getDetailsRegion() {
  return screen.getByRole("region", {
    name: "Détails de la classe sélectionnée",
  });
}

function queryDetailsRegion() {
  return screen.queryByRole("region", {
    name: "Détails de la classe sélectionnée",
  });
}

function getDetailsButton(classInfo) {
  return screen.getByRole("button", {
    name: `Voir les détails de ${classInfo.fqn}`,
  });
}

function getFixtureClass(
  analysis,
  simpleName
) {
  const classInfo = analysis.classes.find(
    (item) => item.simpleName === simpleName
  );

  expect(classInfo).toBeDefined();

  return classInfo;
}

async function resolveDeferred(
  deferred,
  value
) {
  await act(async () => {
    deferred.resolve(value);
    await deferred.promise;
  });
}

beforeEach(() => {
  mockedGetAnalysis.mockReset();
});

describe("AnalysisPage - structure et routage", () => {
  it("affiche le titre principal", async () => {
    renderPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Analyse statique",
      })
    ).toBeInTheDocument();

    await waitForSuccess();
  });

  it("affiche le numéro de l'étape", async () => {
    renderPage();

    expect(
      screen.getByText(
        "ESPACE PROJET — ÉTAPE 2"
      )
    ).toBeInTheDocument();

    await waitForSuccess();
  });

  it("affiche la description de l'analyse", async () => {
    renderPage();

    expect(
      screen.getByText(
        /Découvrez la structure, les classes/
      )
    ).toBeInTheDocument();

    await waitForSuccess();
  });

  it("affiche l'identifiant du projet courant", async () => {
    renderPage();

    expect(
      screen.getByText(PROJECT_ID, {
        selector: "code",
      })
    ).toBeInTheDocument();

    await waitForSuccess();
  });

  it("appelle le service avec le bon UUID", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledWith(
      PROJECT_ID,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("effectue un seul appel au montage hors StrictMode", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(1);
  });

  it("refuse un identifiant invalide", () => {
    renderPage({
      path:
        `/projects/${INVALID_PROJECT_ID}/analysis`,
    });

    expect(
      screen.getByRole("heading", {
        name: "Identifiant de projet invalide",
      })
    ).toBeInTheDocument();
  });

  it("explique le format UUID attendu", () => {
    renderPage({
      path: "/projects/123/analysis",
    });

    expect(
      screen.getByText(
        "L'identifiant fourni ne respecte pas le format UUID attendu."
      )
    ).toBeInTheDocument();
  });

  it("n'appelle pas l'API pour un UUID invalide", () => {
    renderPage({
      path: "/projects/invalid/analysis",
    });

    expect(
      mockedGetAnalysis
    ).not.toHaveBeenCalled();
  });

  it("n'affiche pas les commandes d'analyse pour un UUID invalide", () => {
    renderPage({
      path: "/projects/invalid/analysis",
    });

    expect(
      screen.queryByRole("button", {
        name: "Relancer l'analyse",
      })
    ).not.toBeInTheDocument();
  });
});

describe("AnalysisPage - chargement", () => {
  it("affiche l'indicateur de chargement", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      screen.getByRole("heading", {
        name: "Analyse du code source en cours",
      })
    ).toBeInTheDocument();
  });

  it("explique le travail de JavaParser", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      screen.getByText(
        /JavaParser examine les classes Java/
      )
    ).toBeInTheDocument();
  });

  it("affiche le message d'attente", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      screen.getByText("Veuillez patienter...")
    ).toBeInTheDocument();
  });

  it("désactive la relance pendant le chargement", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      getReloadButton()
    ).toBeDisabled();
  });

  it("déclare l'état accessible de chargement", () => {
    renderPage({
      deferred: createDeferred(),
    });

    const status = screen.getByRole("status");

    expect(status).toHaveAttribute(
      "aria-busy",
      "true"
    );

    expect(status).toHaveAttribute(
      "aria-live",
      "polite"
    );
  });

  it("ne montre pas les résultats avant la réponse", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      screen.queryByRole("region", {
        name: "Indicateurs de l'analyse statique",
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("ne permet pas de poursuivre pendant le chargement", () => {
    renderPage({
      deferred: createDeferred(),
    });

    expect(
      screen.queryByText(
        "Continuer vers la décomposition"
      )
    ).not.toBeInTheDocument();
  });

  it("passe du chargement aux résultats", async () => {
    const deferred = createDeferred();

    renderPage({ deferred });

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );

    expect(
      await waitForSuccess()
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "Analyse du code source en cours",
      })
    ).not.toBeInTheDocument();

    expect(
      getReloadButton()
    ).toBeEnabled();
  });
});

describe("AnalysisPage - analyse réussie", () => {
  it("affiche le statut de réussite", async () => {
    renderPage();

    expect(
      await waitForSuccess()
    ).toHaveClass(
      "analysis-completion-success"
    );
  });

  it("affiche les indicateurs de l'analyse", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      screen.getByRole("region", {
        name: "Indicateurs de l'analyse statique",
      })
    ).toBeInTheDocument();
  });

  it("affiche le nombre exact de classes", async () => {
    const { analysis } = renderPage();

    await waitForSuccess();

    const summary = screen.getByRole(
      "region",
      {
        name: "Indicateurs de l'analyse statique",
      }
    );

    const card = within(summary)
      .getByText("Classes analysées")
      .closest("article");

    expect(card).not.toBeNull();

    expect(
      within(card).getByText(
        String(analysis.classCount)
      )
    ).toBeInTheDocument();
  });

  it("affiche le nombre exact de dépendances", async () => {
    const { analysis } = renderPage();

    await waitForSuccess();

    const summary = screen.getByRole(
      "region",
      {
        name: "Indicateurs de l'analyse statique",
      }
    );

    const card = within(summary)
      .getByText("Dépendances", {
        exact: true,
      })
      .closest("article");

    expect(card).not.toBeNull();

    expect(
      within(card).getByText(
        String(analysis.dependencyCount)
      )
    ).toBeInTheDocument();
  });

  it("affiche l'absence d'erreur de parsing", async () => {
    renderPage();

    await waitForSuccess();

    const summary = screen.getByRole("region", {
      name: "Indicateurs de l'analyse statique",
    });
    const errorCard = within(summary)
      .getByText("Erreurs de parsing")
      .closest("article");

    expect(within(errorCard).getByText("0")).toBeVisible();
    expect(within(errorCard).getByText("Aucune erreur détectée")).toBeVisible();
    expect(screen.queryByRole("region", {
      name: "État du parsing",
    })).not.toBeInTheDocument();
  });

  it("affiche les classes détectées", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      screen.getByRole("heading", {
        name: "Classes détectées",
      })
    ).toBeInTheDocument();
  });

  it("affiche les classes par défaut et permet d'ouvrir les dépendances", async () => {
    const { user } = renderPage();
    await waitForSuccess();

    const toggle = screen.getByRole("button", { name: "Afficher les dépendances" });
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
    expect(screen.getAllByRole("table")).toHaveLength(1);

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();
    expect(screen.getAllByRole("table")).toHaveLength(2);

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(mockedGetAnalysis).toHaveBeenCalledTimes(1);
  });

  it("affiche toutes les classes de la fixture standard", async () => {
    const { analysis } = renderPage();

    await waitForSuccess();

    const [classesTable] =
      screen.getAllByRole("table");

    expect(
      within(classesTable)
        .getAllByRole("row")
    ).toHaveLength(
      analysis.classCount + 1
    );
  });

  it("affiche toutes les dépendances de la fixture standard", async () => {
    const { analysis, user } = renderPage();

    await waitForSuccess();
    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));

    const [, dependenciesTable] =
      screen.getAllByRole("table");

    expect(
      within(dependenciesTable)
        .getAllByRole("row")
    ).toHaveLength(
      analysis.dependencyCount + 1
    );
  });

  it("ne sélectionne aucune classe initialement", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      queryDetailsRegion()
    ).not.toBeInTheDocument();
  });

  it("affiche la prochaine étape", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      screen.getByRole("heading", {
        name: "Décomposition en microservices",
      })
    ).toBeInTheDocument();
  });

  it("autorise la poursuite vers la décomposition", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      getContinueLink()
    ).toHaveAttribute(
      "href",
      CLUSTERING_PATH
    );
  });

  it("n'affiche pas d'erreur API après réussite", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });
});

describe("AnalysisPage - analyse partielle", () => {
  it("affiche le statut d'analyse partielle", async () => {
    renderPage({
      analysis: createPartialAnalysis(),
    });

    expect(
      await screen.findByText(
        "Analyse terminée avec des erreurs de parsing"
      )
    ).toHaveClass(
      "analysis-completion-warning"
    );
  });

  it("affiche les avertissements de parsing", async () => {
    renderPage({
      analysis: createPartialAnalysis(),
    });

    expect(
      await screen.findByRole("region", {
        name: "Avertissements de parsing",
      })
    ).toBeInTheDocument();
  });

  it("affiche le nombre exact d'erreurs", async () => {
    const analysis = createPartialAnalysis();

    renderPage({ analysis });

    expect(
      await screen.findByRole("heading", {
        name:
          `${analysis.parseErrors.length} erreur(s) de parsing détectée(s)`,
      })
    ).toBeInTheDocument();
  });

  it("permet de consulter les erreurs originales", async () => {
    const analysis = createPartialAnalysis();

    const { user } = renderPage({
      analysis,
    });

    const toggle =
      await screen.findByRole("button", {
        name: "Afficher les erreurs",
      });

    await user.click(toggle);

    for (const error of analysis.parseErrors) {
      expect(
        screen.getByText(error)
      ).toBeVisible();
    }
  });

  it("permet de masquer les erreurs", async () => {
    const analysis = createPartialAnalysis();

    const { user } = renderPage({
      analysis,
    });

    await user.click(
      await screen.findByRole("button", {
        name: "Afficher les erreurs",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Masquer les erreurs",
      })
    );

    for (const error of analysis.parseErrors) {
      expect(
        screen.getByText(error)
      ).not.toBeVisible();
    }
  });

  it("conserve les résultats disponibles", async () => {
    const { user } = renderPage({
      analysis: createPartialAnalysis(),
    });

    await screen.findByText(
      "Analyse terminée avec des erreurs de parsing"
    );

    expect(screen.getAllByRole("table")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));
    expect(screen.getAllByRole("table")).toHaveLength(2);
  });

  it("avertit de l'impact sur la décomposition", async () => {
    renderPage({
      analysis: createPartialAnalysis(),
    });

    expect(
      await screen.findByText(
        /Attention : les erreurs de parsing peuvent affecter/
      )
    ).toBeInTheDocument();
  });

  it("autorise la poursuite si des classes existent", async () => {
    renderPage({
      analysis: createPartialAnalysis(),
    });

    expect(
      await screen.findByRole("link", {
        name: "Continuer vers la décomposition",
      })
    ).toHaveAttribute(
      "href",
      CLUSTERING_PATH
    );
  });
});

describe("AnalysisPage - analyse vide", () => {
  it("affiche le statut neutre", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    expect(
      await screen.findByText(
        "Analyse terminée sans classe détectée"
      )
    ).toHaveClass(
      "analysis-completion-neutral"
    );
  });

  it("affiche le message d'absence de classes", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    expect(
      await screen.findByRole("heading", {
        name: "Aucune classe Java détectée",
      })
    ).toBeInTheDocument();
  });

  it("conserve les indicateurs de l'analyse", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    expect(
      await screen.findByRole("region", {
        name: "Indicateurs de l'analyse statique",
      })
    ).toBeInTheDocument();
  });

  it("n'affiche pas les tableaux", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    await screen.findByText(
      "Analyse terminée sans classe détectée"
    );

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("ne propose pas de lien de décomposition", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    await screen.findByText(
      "Analyse terminée sans classe détectée"
    );

    expect(
      screen.queryByRole("link", {
        name: "Continuer vers la décomposition",
      })
    ).not.toBeInTheDocument();
  });

  it("désactive le bouton de poursuite", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    expect(
      await screen.findByRole("button", {
        name: "Continuer vers la décomposition",
      })
    ).toBeDisabled();
  });

  it("propose d'importer un autre projet", async () => {
    renderPage({
      analysis: createEmptyAnalysis(),
    });

    expect(
      await screen.findByRole("link", {
        name: "Importer un autre projet",
      })
    ).toHaveAttribute(
      "href",
      "/upload"
    );
  });

  it("affiche les erreurs même en l'absence de classes", async () => {
    renderPage({
      analysis: createEmptyAnalysis({
        parseErrors: ["Unexpected token"],
      }),
    });

    expect(
      await screen.findByText(
        "Analyse terminée avec des erreurs de parsing"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Aucune classe Java détectée",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Continuer vers la décomposition",
      })
    ).toBeDisabled();
  });
});

describe("AnalysisPage - erreurs API", () => {
  it("affiche une région d'erreur accessible", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    expect(
      await screen.findByRole("alert")
    ).toBeInTheDocument();
  });

  it("affiche le titre d'erreur", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    expect(
      await screen.findByRole("heading", {
        name: "Impossible de réaliser l'analyse",
      })
    ).toBeInTheDocument();
  });

  it.each([
    [404, "Projet introuvable."],
    [500, "Erreur interne du serveur."],
    [503, "Service temporairement indisponible."],
  ])(
    "affiche le message de l'erreur HTTP %s simulée",
    async (status, message) => {
      renderPage({
        error: new ApiError(message, {
          status,
          code: `HTTP_${status}`,
        }),
      });

      const alert =
        await screen.findByRole("alert");

      expect(alert).toHaveTextContent(
        message
      );
    }
  );

  it("affiche une erreur réseau simulée", async () => {
    renderPage({
      error: new ApiError(
        "Impossible de joindre le serveur.",
        {
          code: "NETWORK_ERROR",
        }
      ),
    });

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Impossible de joindre le serveur."
    );
  });

  it("affiche une erreur de délai dépassé", async () => {
    renderPage({
      error: new ApiError(
        "Délai d'attente dépassé.",
        {
          code: "TIMEOUT",
        }
      ),
    });

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Délai d'attente dépassé."
    );
  });

  it("gère une annulation pendant que la page est active", async () => {
    renderPage({
      error: new ApiError(
        "Requête annulée",
        {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        }
      ),
    });

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "La requête d'analyse a été annulée. Veuillez réessayer."
    );

    expect(
      getReloadButton()
    ).toBeEnabled();
  });

  it("utilise le message de secours pour une erreur sans message", async () => {
    renderPage({
      error: {},
    });

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Impossible de récupérer l'analyse du projet."
    );
  });

  it("ne montre pas les tableaux après une erreur", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    await screen.findByRole("alert");

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("ne permet pas la décomposition après une erreur", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    await screen.findByRole("alert");

    expect(
      screen.queryByText(
        "Continuer vers la décomposition"
      )
    ).not.toBeInTheDocument();
  });

  it("propose de réessayer", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    expect(
      await screen.findByRole("button", {
        name: "Réessayer",
      })
    ).toBeEnabled();
  });

  it("propose un retour à l'importation", async () => {
    renderPage({
      error: new Error("Erreur serveur"),
    });

    expect(
      await screen.findByRole("link", {
        name: "Retour à l'importation",
      })
    ).toHaveAttribute(
      "href",
      "/upload"
    );
  });
});

describe("AnalysisPage - relance et récupération", () => {
  it("récupère les résultats après une erreur", async () => {
    const { user } = renderPage({
      error: new Error("Erreur temporaire"),
    });

    await screen.findByRole("alert");

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult()
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réessayer",
      })
    );

    expect(
      await waitForSuccess()
    ).toBeInTheDocument();

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(2);
  });

  it("supprime l'ancienne erreur lors d'une relance", async () => {
    const { user } = renderPage({
      error: new Error("Ancienne erreur"),
    });

    await screen.findByRole("alert");

    const deferred = createDeferred();

    mockedGetAnalysis.mockReturnValue(
      deferred.promise
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réessayer",
      })
    );

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Analyse du code source en cours",
      })
    ).toBeInTheDocument();

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );

    await waitForSuccess();
  });

  it("affiche une nouvelle erreur si la relance échoue", async () => {
    const { user } = renderPage({
      error: new Error("Première erreur"),
    });

    await screen.findByRole("alert");

    mockedGetAnalysis.mockRejectedValue(
      new Error("Deuxième erreur")
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réessayer",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Deuxième erreur"
    );

    expect(
      screen.queryByText("Première erreur")
    ).not.toBeInTheDocument();
  });

  it("relance une analyse réussie", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.click(getReloadButton());

    await waitForSuccess();

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(2);
  });

  it("masque les anciens résultats pendant la relance", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    const deferred = createDeferred();

    mockedGetAnalysis.mockReturnValue(
      deferred.promise
    );

    await user.click(getReloadButton());

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();

    expect(
      getReloadButton()
    ).toBeDisabled();

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );

    await waitForSuccess();
  });

  it("actualise les résultats après relance", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    mockedGetAnalysis.mockResolvedValue(
      createEmptyAnalysis()
    );

    await user.click(getReloadButton());

    expect(
      await screen.findByText(
        "Analyse terminée sans classe détectée"
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("réinitialise la classe sélectionnée lors de la relance", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      getDetailsRegion()
    ).toBeInTheDocument();

    await user.click(getReloadButton());

    await waitForSuccess();

    expect(
      queryDetailsRegion()
    ).not.toBeInTheDocument();
  });

  it("utilise un nouveau signal après relance", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    const firstSignal =
      mockedGetAnalysis.mock.calls[0][1].signal;

    await user.click(getReloadButton());

    await waitForSuccess();

    const secondSignal =
      mockedGetAnalysis.mock.calls[1][1].signal;

    expect(firstSignal).not.toBe(
      secondSignal
    );

    expect(firstSignal.aborted).toBe(true);

    expect(secondSignal.aborted).toBe(false);
  });
});

describe("AnalysisPage - sélection et détails des classes", () => {
  it("ouvre les détails d'une classe", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      getDetailsRegion()
    ).toBeInTheDocument();
  });

  it("affiche le nom de la classe sélectionnée", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByRole("heading", {
          level: 2,
          name: classInfo.simpleName,
        })
    ).toBeInTheDocument();
  });

  it("affiche le nom pleinement qualifié", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByText(classInfo.fqn)
    ).toBeInTheDocument();
  });

  it("affiche le fichier source correspondant", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurController"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByText(classInfo.filePath)
    ).toBeInTheDocument();
  });

  it("affiche les annotations de la classe", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurController"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    for (const annotation of classInfo.annotations) {
      expect(
        within(getDetailsRegion())
          .getByText(`@${annotation}`)
      ).toBeInTheDocument();
    }
  });

  it("affiche les dépendances entrantes correctes", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    const incoming =
      analysis.dependencies.filter(
        (dependency) =>
          dependency.to === classInfo.fqn
      );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByRole("heading", {
          name:
            `Dépendances entrantes (${incoming.length})`,
        })
    ).toBeInTheDocument();
  });

  it("affiche les dépendances sortantes correctes", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    const outgoing =
      analysis.dependencies.filter(
        (dependency) =>
          dependency.from === classInfo.fqn
      );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByRole("heading", {
          name:
            `Dépendances sortantes (${outgoing.length})`,
        })
    ).toBeInTheDocument();
  });

  it("marque le bouton de la classe sélectionnée", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = analysis.classes[0];

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      getDetailsButton(classInfo)
    ).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("permet de sélectionner une autre classe", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const first = analysis.classes[0];
    const second = analysis.classes[1];

    await user.click(
      getDetailsButton(first)
    );

    await user.click(
      getDetailsButton(second)
    );

    expect(
      within(getDetailsRegion())
        .getByRole("heading", {
          level: 2,
          name: second.simpleName,
        })
    ).toBeInTheDocument();

    expect(
      getDetailsButton(first)
    ).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    expect(
      getDetailsButton(second)
    ).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("ferme le panneau de détails", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    await user.click(
      getDetailsButton(analysis.classes[0])
    );

    await user.click(
      screen.getByRole("button", {
        name: "Fermer les détails",
      })
    );

    expect(
      queryDetailsRegion()
    ).not.toBeInTheDocument();
  });

  it("désélectionne la classe après fermeture", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = analysis.classes[0];

    await user.click(
      getDetailsButton(classInfo)
    );

    await user.click(
      screen.getByRole("button", {
        name: "Fermer les détails",
      })
    );

    expect(
      getDetailsButton(classInfo)
    ).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("n'effectue pas de nouvel appel API lors de la sélection", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    await user.click(
      getDetailsButton(analysis.classes[0])
    );

    await user.click(
      getDetailsButton(analysis.classes[1])
    );

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(1);
  });
});

describe("AnalysisPage - recherche et filtrage", () => {
  it("permet de rechercher une classe", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.type(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      }),
      "UtilisateurService"
    );

    const [classesTable] =
      screen.getAllByRole("table");

    expect(
      within(classesTable)
        .getAllByRole("row")
    ).toHaveLength(2);
  });

  it("permet de sélectionner une classe filtrée", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    const classInfo = getFixtureClass(
      analysis,
      "UtilisateurService"
    );

    await user.type(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      }),
      "UtilisateurService"
    );

    await user.click(
      getDetailsButton(classInfo)
    );

    expect(
      within(getDetailsRegion())
        .getByRole("heading", {
          name: classInfo.simpleName,
        })
    ).toBeInTheDocument();
  });

  it("permet de filtrer les classes par type", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Filtrer par type de classe",
      }),
      "SERVICE"
    );

    const [classesTable] =
      screen.getAllByRole("table");

    const services =
      analysis.classes.filter(
        (item) => item.type === "SERVICE"
      );

    expect(
      within(classesTable)
        .getAllByRole("row")
    ).toHaveLength(
      services.length + 1
    );
  });

  it("ne modifie pas le tableau des dépendances lors du filtrage des classes", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Filtrer par type de classe",
      }),
      "SERVICE"
    );

    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));
    const [, dependenciesTable] =
      screen.getAllByRole("table");

    expect(
      within(dependenciesTable)
        .getAllByRole("row")
    ).toHaveLength(
      analysis.dependencyCount + 1
    );
  });

  it("affiche un état vide pour une recherche sans résultat", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.type(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      }),
      "ClasseInexistanteXYZ"
    );

    expect(
      screen.getByRole("heading", {
        name: "Aucune classe trouvée",
      })
    ).toBeInTheDocument();
  });

  it("ne relance pas l'API pendant une recherche", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.type(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      }),
      "Utilisateur"
    );

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(1);
  });
});

describe("AnalysisPage - jeu de données volumineux", () => {
  it("affiche les 41 classes dans les indicateurs", async () => {
    renderPage({
      analysis: createLargeAnalysis(),
    });

    await waitForSuccess();

    const summary = screen.getByRole(
      "region",
      {
        name: "Indicateurs de l'analyse statique",
      }
    );

    const card = within(summary)
      .getByText("Classes analysées")
      .closest("article");

    expect(
      within(card).getByText("41")
    ).toBeInTheDocument();
  });

  it("affiche les 98 dépendances dans les indicateurs", async () => {
    renderPage({
      analysis: createLargeAnalysis(),
    });

    await waitForSuccess();

    const summary = screen.getByRole(
      "region",
      {
        name: "Indicateurs de l'analyse statique",
      }
    );

    const card = within(summary)
      .getByText("Dépendances", {
        exact: true,
      })
      .closest("article");

    expect(
      within(card).getByText("98")
    ).toBeInTheDocument();
  });

  it("pagine les deux tableaux", async () => {
    const { user } = renderPage({
      analysis: createLargeAnalysis(),
    });

    await waitForSuccess();
    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));

    const [classesTable, dependenciesTable] =
      screen.getAllByRole("table");

    expect(
      within(classesTable)
        .getAllByRole("row")
    ).toHaveLength(11);

    expect(
      within(dependenciesTable)
        .getAllByRole("row")
    ).toHaveLength(11);
  });

  it("permet de changer la page des classes", async () => {
    const { user } = renderPage({
      analysis: createLargeAnalysis(),
    });

    await waitForSuccess();

    await user.click(
      screen.getByRole("button", {
        name: "Page suivante",
        exact: true,
      })
    );

    expect(
      screen.getByText("11–20 sur 41")
    ).toBeInTheDocument();
  });

  it("permet de changer la page des dépendances indépendamment", async () => {
    const { user } = renderPage({
      analysis: createLargeAnalysis(),
    });

    await waitForSuccess();
    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));

    await user.click(
      screen.getByRole("button", {
        name: "Page suivante des dépendances",
      })
    );

    expect(
      screen.getByText("11–20 sur 98")
    ).toBeInTheDocument();

    expect(
      screen.getByText("1–10 sur 41")
    ).toBeInTheDocument();
  });
});

describe("AnalysisPage - navigation", () => {
  it("navigue vers la décomposition", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.click(getContinueLink());

    expect(
      screen.getByRole("heading", {
        name: "Destination décomposition",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("current-location")
    ).toHaveTextContent(CLUSTERING_PATH);
  });

  it("retourne à l'importation après une erreur", async () => {
    const { user } = renderPage({
      error: new Error("Projet introuvable"),
    });

    await user.click(
      await screen.findByRole("link", {
        name: "Retour à l'importation",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Destination importation",
      })
    ).toBeInTheDocument();
  });

  it("permet une nouvelle importation après une analyse vide", async () => {
    const { user } = renderPage({
      analysis: createEmptyAnalysis(),
    });

    await user.click(
      await screen.findByRole("link", {
        name: "Importer un autre projet",
      })
    );

    expect(
      screen.getByTestId("current-location")
    ).toHaveTextContent("/upload");
  });

  it("conserve le bon UUID dans le lien du deuxième projet", async () => {
    renderPage({
      path: SECOND_ANALYSIS_PATH,
      analysis: createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      }),
    });

    await waitForSuccess();

    expect(
      getContinueLink()
    ).toHaveAttribute(
      "href",
      `/projects/${SECOND_PROJECT_ID}/clustering`
    );
  });
});

describe("AnalysisPage - changement de projet", () => {
  it("charge les données du nouveau projet", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await waitForSuccess();

    expect(
      mockedGetAnalysis
    ).toHaveBeenLastCalledWith(
      SECOND_PROJECT_ID,
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("actualise l'identifiant affiché", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await waitForSuccess();

    expect(
      screen.getByText(SECOND_PROJECT_ID, {
        selector: "code",
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByText(PROJECT_ID, {
        selector: "code",
      })
    ).not.toBeInTheDocument();
  });

  it("réinitialise la sélection lors du changement de projet", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    await user.click(
      getDetailsButton(analysis.classes[0])
    );

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await waitForSuccess();

    expect(
      queryDetailsRegion()
    ).not.toBeInTheDocument();
  });

  it("réinitialise la recherche lors du changement de projet", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    await user.type(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      }),
      "UtilisateurService"
    );

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await waitForSuccess();

    expect(
      screen.getByRole("searchbox", {
        name: "Rechercher une classe",
      })
    ).toHaveValue("");
  });

  it("masque les anciennes données pendant le changement", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    const deferred = createDeferred();

    mockedGetAnalysis.mockReturnValue(
      deferred.promise
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Analyse du code source en cours",
      })
    ).toBeInTheDocument();

    await resolveDeferred(
      deferred,
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await waitForSuccess();
  });

  it("annule la requête du projet précédent", async () => {
    const deferred = createDeferred();

    const { user } = renderPage({
      deferred,
    });

    await waitFor(() => {
      expect(
        mockedGetAnalysis
      ).toHaveBeenCalledTimes(1);
    });

    const firstSignal =
      mockedGetAnalysis.mock.calls[0][1].signal;

    mockedGetAnalysis.mockResolvedValue(
      createAnalysisResult({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await waitForSuccess();

    expect(firstSignal.aborted).toBe(true);

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );
  });

  it("ignore une ancienne réponse arrivée en retard", async () => {
    const deferred = createDeferred();

    const { user } = renderPage({
      deferred,
    });

    mockedGetAnalysis.mockResolvedValue(
      createEmptyAnalysis({
        projectId: SECOND_PROJECT_ID,
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Deuxième projet",
      })
    );

    await screen.findByText(
      "Analyse terminée sans classe détectée"
    );

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );

    expect(
      screen.getByText(
        "Analyse terminée sans classe détectée"
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("annule la requête lorsque la page est quittée", async () => {
    const deferred = createDeferred();

    const { user } = renderPage({
      deferred,
    });

    const signal =
      mockedGetAnalysis.mock.calls[0][1].signal;

    await user.click(
      screen.getByRole("link", {
        name: "Quitter l'analyse",
      })
    );

    expect(signal.aborted).toBe(true);

    expect(
      screen.getByRole("heading", {
        name: "Destination importation",
      })
    ).toBeInTheDocument();

    await resolveDeferred(
      deferred,
      createAnalysisResult()
    );
  });
});

describe("AnalysisPage - accessibilité", () => {
  it("utilise un seul titre principal", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      screen.getAllByRole("heading", {
        level: 1,
      })
    ).toHaveLength(1);
  });

  it("utilise un bouton de relance accessible", async () => {
    renderPage();

    await waitForSuccess();

    expect(
      getReloadButton()
    ).toHaveAccessibleName(
      "Relancer l'analyse"
    );

    expect(
      getReloadButton()
    ).toHaveAttribute(
      "type",
      "button"
    );
  });

  it("permet de relancer avec le clavier", async () => {
    const { user } = renderPage();

    await waitForSuccess();

    getReloadButton().focus();

    await user.keyboard("{Enter}");

    await waitForSuccess();

    expect(
      mockedGetAnalysis
    ).toHaveBeenCalledTimes(2);
  });

  it("permet de sélectionner une classe au clavier", async () => {
    const { user, analysis } = renderPage();

    await waitForSuccess();

    getDetailsButton(
      analysis.classes[0]
    ).focus();

    await user.keyboard("{Enter}");

    expect(
      getDetailsRegion()
    ).toBeInTheDocument();
  });

  it("masque les icônes décoratives de l'arbre accessible", async () => {
    const { container } = renderPage();

    await waitForSuccess();

    const icons =
      container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });
});

describe("AnalysisPage - présentation compacte", () => {
  it("préserve le filtre et la pagination des dépendances après repli", async () => {
    const { user } = renderPage({ analysis: createLargeAnalysis() });
    await waitForSuccess();
    const toggle = screen.getByRole("button", { name: "Afficher les dépendances" });
    await user.click(toggle);
    const search = screen.getByRole("searchbox", { name: "Rechercher une dépendance" });
    await user.click(screen.getByRole("button", { name: "Page suivante des dépendances" }));
    await user.click(toggle);
    await user.click(toggle);
    expect(screen.getByText("11–20 sur 98")).toBeVisible();

    await user.type(search, "ClasseInexistanteXYZ");
    await user.click(toggle);
    await user.click(toggle);
    expect(search).toHaveValue("ClasseInexistanteXYZ");
    expect(screen.getByRole("heading", { name: "Aucune dépendance trouvée" })).toBeVisible();
    expect(mockedGetAnalysis).toHaveBeenCalledTimes(1);
  });

  it("réinitialise le panneau à la relance de l'analyse", async () => {
    const { user } = renderPage();
    await waitForSuccess();
    await user.click(screen.getByRole("button", { name: "Afficher les dépendances" }));
    await user.click(getReloadButton());
    await waitForSuccess();
    expect(screen.getByRole("button", { name: "Afficher les dépendances" }))
      .toHaveAttribute("aria-expanded", "false");
    expect(mockedGetAnalysis).toHaveBeenCalledTimes(2);
  });

  it("n'affiche pas de répartition ou de tableau vide redondant", async () => {
    renderPage({ analysis: createEmptyAnalysis() });
    await screen.findByRole("heading", { name: "Aucune classe Java détectée" });
    expect(screen.queryByRole("heading", { name: "Répartition des classes par type" }))
      .not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Afficher les dépendances" }))
      .not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuer vers la décomposition" }))
      .toBeDisabled();
  });

  it("conserve la répartition des classes pour une analyse réussie", async () => {
    renderPage();
    await waitForSuccess();
    expect(screen.getByRole("heading", { name: "Répartition des classes par type" }))
      .toBeVisible();
  });
});
