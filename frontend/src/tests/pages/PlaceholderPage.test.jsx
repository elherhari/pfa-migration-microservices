import { describe, it, expect } from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import PlaceholderPage from "../../pages/PlaceholderPage";

const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

const SECTIONS = [
  [
    "analysis",
    "Analyse statique",
    "Consulter les classes Java, leurs rôles et leurs dépendances.",
  ],
  [
    "clustering",
    "Décomposition intelligente",
    "Explorer les microservices candidats identifiés par Louvain.",
  ],
  [
    "graph",
    "Graphe de dépendances",
    "Visualiser les classes et les relations entre les clusters.",
  ],
  [
    "metrics",
    "Évaluation quantitative",
    "Consulter les métriques et comparer les décompositions.",
  ],
  [
    "decision",
    "Aide à la décision",
    "Ajuster et valider les propositions de décomposition.",
  ],
  [
    "report",
    "Rapport de migration",
    "Consulter la synthèse et les recommandations de migration.",
  ],
];

function renderPlaceholder({
  sectionKey = "clustering",
  projectId = PROJECT_ID,
  path,
} = {}) {
  const initialPath =
    path ?? `/projects/${projectId}/workspace`;

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/"
          element={<h1>Accueil test</h1>}
        />

        <Route
          path="/projects/:projectId/workspace"
          element={
            <PlaceholderPage sectionKey={sectionKey} />
          }
        />

        <Route
          path="/missing-project"
          element={
            <PlaceholderPage sectionKey={sectionKey} />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("PlaceholderPage - configuration des sections", () => {
  it.each(SECTIONS)(
    "affiche le titre de la section %s",
    (sectionKey, title) => {
      renderPlaceholder({ sectionKey });

      expect(
        screen.getByRole("heading", {
          name: title,
          level: 1,
        })
      ).toBeInTheDocument();
    }
  );

  it.each(SECTIONS)(
    "affiche la description de la section %s",
    (sectionKey, _title, description) => {
      renderPlaceholder({ sectionKey });

      expect(
        screen.getByText(description)
      ).toBeInTheDocument();
    }
  );

  it.each(SECTIONS)(
    "affiche l'identifiant dans la section %s",
    (sectionKey) => {
      renderPlaceholder({ sectionKey });

      expect(
        screen.getByText(PROJECT_ID, {
          exact: true,
        })
      ).toBeInTheDocument();
    }
  );
});

describe("PlaceholderPage - état de développement", () => {
  it("affiche l'espace projet", () => {
    renderPlaceholder();

    expect(
      screen.getByText("ESPACE PROJET")
    ).toBeInTheDocument();
  });

  it("affiche le libellé de l'identifiant", () => {
    renderPlaceholder();

    expect(
      screen.getByText("Identifiant du projet :")
    ).toBeInTheDocument();
  });

  it("annonce une fonctionnalité en cours d'intégration", () => {
    renderPlaceholder();

    expect(
      screen.getByRole("heading", {
        name: "Fonctionnalité en cours d'intégration",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it("indique que les fonctionnalités seront intégrées ultérieurement", () => {
    renderPlaceholder();

    expect(
      screen.getByText(
        /La navigation est disponible/
      )
    ).toHaveTextContent(
      "dans les prochaines étapes."
    );
  });

  it("affiche le statut de développement", () => {
    renderPlaceholder();

    expect(
      screen.getByText("Développement en cours")
    ).toBeInTheDocument();
  });

  it("n'affiche pas de code 404 pour une section valide", () => {
    renderPlaceholder();

    expect(
      screen.queryByText("404", {
        exact: true,
      })
    ).not.toBeInTheDocument();
  });
});

describe("PlaceholderPage - identifiants de projet", () => {
  it("accepte un UUID en minuscules", () => {
    renderPlaceholder();

    expect(
      screen.getByText(PROJECT_ID, {
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("accepte un UUID en majuscules", () => {
    const projectId = PROJECT_ID.toUpperCase();

    renderPlaceholder({ projectId });

    expect(
      screen.getByText(projectId, {
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("accepte un UUID nul syntaxiquement valide", () => {
    const projectId =
      "00000000-0000-0000-0000-000000000000";

    renderPlaceholder({ projectId });

    expect(
      screen.getByText(projectId, {
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it.each([
    "invalid-id",
    "123",
    "not-a-uuid",
    "12345678-1234-4abc-8def-123456789ab",
    "zzzzzzzz-1234-4abc-8def-123456789abc",
  ])(
    "refuse l'identifiant invalide %s",
    (projectId) => {
      renderPlaceholder({ projectId });

      expect(
        screen.getByRole("heading", {
          name: "Identifiant de projet invalide",
          level: 1,
        })
      ).toBeInTheDocument();

      expect(
        screen.getByText("404", {
          exact: true,
        })
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          "L'identifiant fourni ne respecte pas le format UUID attendu."
        )
      ).toBeInTheDocument();
    }
  );

  it("refuse un identifiant absent de la route", () => {
    renderPlaceholder({
      path: "/missing-project",
    });

    expect(
      screen.getByRole("heading", {
        name: "Identifiant de projet invalide",
      })
    ).toBeInTheDocument();
  });

  it("n'affiche pas le contenu projet lorsque l'UUID est invalide", () => {
    renderPlaceholder({
      projectId: "invalid-id",
    });

    expect(
      screen.queryByText("Développement en cours")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("Identifiant du projet :")
    ).not.toBeInTheDocument();
  });
});

describe("PlaceholderPage - sections inconnues", () => {
  it.each([
    "unknown",
    "invalid-section",
    "CLUSTERING",
    "",
    null,
  ])(
    "affiche une page 404 pour la section %s",
    (sectionKey) => {
      renderPlaceholder({ sectionKey });

      expect(
        screen.getByRole("heading", {
          name: "Page introuvable",
        })
      ).toBeInTheDocument();

      expect(
        screen.getByText("404", {
          exact: true,
        })
      ).toBeInTheDocument();
    }
  );

  it("donne la priorité à la validation de la section", () => {
    renderPlaceholder({
      sectionKey: "unknown",
      projectId: "invalid-id",
    });

    expect(
      screen.getByRole("heading", {
        name: "Page introuvable",
      })
    ).toBeInTheDocument();
  });

  it("n'affiche pas le contenu projet pour une section inconnue", () => {
    renderPlaceholder({
      sectionKey: "unknown",
    });

    expect(
      screen.queryByText("Développement en cours")
    ).not.toBeInTheDocument();
  });
});

describe("PlaceholderPage - navigation", () => {
  it("affiche un lien vers l'accueil", () => {
    renderPlaceholder();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    ).toHaveAttribute("href", "/");
  });

  it("permet de revenir à l'accueil", async () => {
    const user = userEvent.setup();

    renderPlaceholder();

    await user.click(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Accueil test",
      })
    ).toBeInTheDocument();
  });

  it("permet de revenir à l'accueil depuis une erreur UUID", async () => {
    const user = userEvent.setup();

    renderPlaceholder({
      projectId: "invalid-id",
    });

    await user.click(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Accueil test",
      })
    ).toBeInTheDocument();
  });

  it("permet de naviguer avec le clavier", async () => {
    const user = userEvent.setup();

    renderPlaceholder();

    await user.tab();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    ).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("heading", {
        name: "Accueil test",
      })
    ).toBeInTheDocument();
  });
});