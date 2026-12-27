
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
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import ClusteringPage from "../../pages/ClusteringPage";

import { useClustering } from "../../hooks/useClustering";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createLargeClustering,
  createRefinedClustering,
} from "../fixtures/clusteringFixtures";

vi.mock("../../hooks/useClustering", () => ({
  useClustering: vi.fn(),
}));

const reload = vi.fn();

function mockSuccess(
  data = createClusteringResult()
) {
  vi.mocked(useClustering).mockReturnValue({
    data,
    loading: false,
    error: null,
    reload,
  });
}

function renderPage(
  projectId = PROJECT_ID
) {
  return render(
    <MemoryRouter
      initialEntries={[
        `/projects/${projectId}/clustering`,
      ]}
    >
      <Routes>
        <Route
          path="/projects/:projectId/clustering"
          element={<ClusteringPage />}
        />

        <Route
          path="/projects/:projectId/analysis"
          element={<h1>Page analyse</h1>}
        />

        <Route
          path="/projects/:projectId/graph"
          element={<h1>Page graphe</h1>}
        />

        <Route
          path="/upload"
          element={<h1>Page importation</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSuccess();
});

describe("ClusteringPage — structure", () => {
  it("affiche le titre principal", () => {
    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Décomposition en microservices",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("affiche l'identifiant du projet", () => {
    renderPage();

    expect(
      screen.getByText(PROJECT_ID)
    ).toBeInTheDocument();
  });

  it("affiche l'algorithme", () => {
    renderPage();

    expect(
      screen.getByText("Louvain + raffinement")
    ).toBeInTheDocument();
  });

  it("affiche la résolution", () => {
    renderPage();

    expect(
      screen.getAllByText("1,0").length
    ).toBeGreaterThan(0);
  });

  it("appelle le hook avec la résolution par défaut", () => {
    renderPage();

    expect(useClustering).toHaveBeenCalledWith(
      PROJECT_ID,
      1
    );
  });

  it("normalise un UUID en minuscules", () => {
    renderPage(PROJECT_ID.toUpperCase());

    expect(useClustering).toHaveBeenCalledWith(
      PROJECT_ID.toLowerCase(),
      1
    );
  });

  it("utilise l'identifiant fourni par la route", () => {
    renderPage(SECOND_PROJECT_ID);

    expect(useClustering).toHaveBeenCalledWith(
      SECOND_PROJECT_ID,
      1
    );
  });

  it("affiche la notice de validation", () => {
    renderPage();

    expect(
      screen.getByText(
        "Proposition de décomposition"
      )
    ).toBeInTheDocument();
  });

  it("affiche le résumé", () => {
    renderPage();

    expect(
      screen.getByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).toBeInTheDocument();
  });

  it.each([
    "Modularité de la décomposition",
    "Microservices candidats",
    "Répartition des poids",
  ])("affiche la section essentielle %s", (title) => {
    renderPage();
    expect(screen.getByRole("heading", { name: title, exact: true, level: 2 })).toBeVisible();
  });

  it.each([
    [/^Répartition détaillée des classes$/, "Répartition des classes"],
    [/^Classes non affectées exclusivement/, "Classes non affectées exclusivement"],
    [/^Dépendances inter-clusters/, "Dépendances inter-clusters"],
  ])("replie et rouvre la section détaillée %s", async (label, title) => {
    const user = userEvent.setup();
    renderPage();
    const toggle = screen.getByRole("button", { name: label });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: title, exact: true, level: 2 })).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: title, exact: true, level: 2 })).toBeVisible();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: title, exact: true, level: 2 })).not.toBeInTheDocument();
  });

  it("omet les panneaux vides d'avertissements et de décisions", () => {
    mockSuccess(createClusteringResult({ warnings: [], refinementDecisions: [] }));
    renderPage();
    expect(screen.queryByRole("region", { name: "Avertissements de la décomposition" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Décisions de raffinement" })).not.toBeInTheDocument();
  });

  it("ne masque pas les avertissements et les décisions réels", () => {
    mockSuccess(createRefinedClustering());
    renderPage();
    expect(screen.getByRole("region", { name: "Avertissements de la décomposition" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Décisions de raffinement" })).toBeVisible();
  });

  it("affiche le bouton Actualiser", () => {
    renderPage();

    expect(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    ).toBeEnabled();
  });
});

describe("ClusteringPage — sélection", () => {
  it("ne sélectionne aucun cluster initialement", () => {
    renderPage();

    expect(
      screen.queryByRole("region", {
        name: "Détails du cluster",
      })
    ).not.toBeInTheDocument();
  });

  it("ouvre les détails du premier cluster", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Explorer C1 — Utilisateur",
      })
    );

    const details = screen.getByRole("region", {
      name: "Détails du cluster",
    });

    expect(
      within(details).getByText(
        "Exploration du microservice candidat"
      )
    ).toBeInTheDocument();
  });

  it("sélectionne le premier cluster", async () => {
    const user = userEvent.setup();

    renderPage();

    const button = screen.getByRole("button", {
      name: "Explorer C1 — Utilisateur",
    });

    await user.click(button);

    expect(button).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("change de cluster sélectionné", async () => {
    const user = userEvent.setup();

    renderPage();

    const first = screen.getByRole("button", {
      name: "Explorer C1 — Utilisateur",
    });

    const second = screen.getByRole("button", {
      name: "Explorer C2 — Commande",
    });

    await user.click(first);
    await user.click(second);

    expect(first).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    expect(second).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("ferme les détails", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Explorer C1 — Utilisateur",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Fermer les détails du cluster",
      })
    );

    expect(
      screen.queryByRole("region", {
        name: "Détails du cluster",
      })
    ).not.toBeInTheDocument();
  });

  it("actualise la décomposition", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("réinitialise la sélection après actualisation", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Explorer C1 — Utilisateur",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    );

    expect(
      screen.queryByRole("region", {
        name: "Détails du cluster",
      })
    ).not.toBeInTheDocument();

    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe("ClusteringPage — chargement", () => {
  beforeEach(() => {
    vi.mocked(useClustering).mockReturnValue({
      data: null,
      loading: true,
      error: null,
      reload,
    });
  });

  it("affiche le chargement", () => {
    renderPage();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Décomposition en cours"
    );
  });

  it("désactive Actualiser", () => {
    renderPage();

    expect(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    ).toBeDisabled();
  });

  it("masque les résultats", () => {
    renderPage();

    expect(
      screen.queryByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).not.toBeInTheDocument();
  });

  it("masque la navigation vers le graphe", () => {
    renderPage();

    expect(
      screen.queryByRole("link", {
        name: "Visualiser le graphe",
      })
    ).not.toBeInTheDocument();
  });

  it("conserve le retour à l'analyse", () => {
    renderPage();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'analyse",
      })
    ).toBeInTheDocument();
  });
});

describe("ClusteringPage — erreurs", () => {
  beforeEach(() => {
    vi.mocked(useClustering).mockReturnValue({
      data: null,
      loading: false,
      error: "Projet introuvable.",
      reload,
    });
  });

  it("affiche une alerte accessible", () => {
    renderPage();

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();
  });

  it("affiche le titre d'erreur", () => {
    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Impossible de charger la décomposition",
      })
    ).toBeInTheDocument();
  });

  it("affiche le message reçu", () => {
    renderPage();

    expect(
      screen.getByText("Projet introuvable.")
    ).toBeInTheDocument();
  });

  it("permet de réessayer", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Réessayer",
      })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("permet d'actualiser après une erreur", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("masque les résultats en erreur", () => {
    renderPage();

    expect(
      screen.queryByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).not.toBeInTheDocument();
  });

  it("masque le lien vers le graphe", () => {
    renderPage();

    expect(
      screen.queryByRole("link", {
        name: "Visualiser le graphe",
      })
    ).not.toBeInTheDocument();
  });
});

describe("ClusteringPage — UUID invalide", () => {
  it.each([
    "invalid",
    "123",
    "undefined",
    "null",
    "abc-def",
  ])("rejette l'identifiant %s", (id) => {
    renderPage(id);

    expect(
      screen.getByRole("heading", {
        name: "Identifiant du projet invalide",
      })
    ).toBeInTheDocument();

    expect(useClustering).not.toHaveBeenCalled();
  });

  it("propose une nouvelle importation", () => {
    renderPage("invalid");

    expect(
      screen.getByRole("link", {
        name: "Importer un projet",
      })
    ).toHaveAttribute("href", "/upload");
  });

  it("navigue vers l'importation", async () => {
    const user = userEvent.setup();

    renderPage("invalid");

    await user.click(
      screen.getByRole("link", {
        name: "Importer un projet",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Page importation",
      })
    ).toBeInTheDocument();
  });
});

describe("ClusteringPage — navigation", () => {
  it("construit le lien vers l'analyse", () => {
    renderPage();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'analyse",
      })
    ).toHaveAttribute(
      "href",
      `/projects/${PROJECT_ID}/analysis`
    );
  });

  it("construit le lien vers le graphe", () => {
    renderPage();

    expect(
      screen.getByRole("link", {
        name: "Visualiser le graphe",
      })
    ).toHaveAttribute(
      "href",
      `/projects/${PROJECT_ID}/graph`
    );
  });

  it("navigue vers l'analyse", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("link", {
        name: "Retour à l'analyse",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Page analyse",
      })
    ).toBeInTheDocument();
  });

  it("navigue vers le graphe", async () => {
    const user = userEvent.setup();

    renderPage();

    await user.click(
      screen.getByRole("link", {
        name: "Visualiser le graphe",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Page graphe",
      })
    ).toBeInTheDocument();
  });
});

describe("ClusteringPage — cas limites", () => {
  it("gère une décomposition vide", () => {
    mockSuccess(createEmptyClustering());

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Aucun cluster proposé",
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("link", {
        name: "Visualiser le graphe",
      })
    ).not.toBeInTheDocument();
  });

  it("gère une décomposition sans classe métier", () => {
    mockSuccess(createNoCoreClustering());

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: "Aucun cluster proposé",
      })
    ).toBeInTheDocument();
  });

  it("gère un cluster unique", () => {
    mockSuccess(createSingleClusterClustering());

    renderPage();

    expect(
      screen.getAllByRole("button", {
        name: /^Explorer C/,
      })
    ).toHaveLength(1);
  });

  it("gère quatre clusters", () => {
    mockSuccess(createLargeClustering());

    renderPage();

    expect(
      screen.getAllByRole("button", {
        name: /^Explorer C/,
      })
    ).toHaveLength(4);
  });

  it("affiche les avertissements du serveur", () => {
    const data = createRefinedClustering();

    mockSuccess(data);

    renderPage();

    for (const warning of data.warnings) {
      expect(
        screen.getByText(warning)
      ).toBeInTheDocument();
    }
  });

  it("affiche les décisions de raffinement", () => {
    const data = createRefinedClustering();

    mockSuccess(data);

    renderPage();

    for (const decision of data.refinementDecisions) {
      expect(
        screen.getAllByText(decision.reason).length
      ).toBeGreaterThan(0);
    }
  });

  it("gère un résultat temporairement absent", () => {
    vi.mocked(useClustering).mockReturnValue({
      data: null,
      loading: false,
      error: null,
      reload,
    });

    renderPage();

    expect(
      screen.queryByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Actualiser",
      })
    ).toBeEnabled();
  });

  it("ne modifie pas les données reçues", async () => {
    const user = userEvent.setup();

    const data = createClusteringResult();

    const initial = JSON.stringify(data);

    mockSuccess(data);

    renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Explorer C1 — Utilisateur",
      })
    );

    expect(
      JSON.stringify(data)
    ).toBe(initial);
  });
});
