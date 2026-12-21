import { describe, it, expect } from "vitest";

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

import HomePage from "../../pages/HomePage";

const FEATURES = [
  ["Analyse statique", /JavaParser/],
  ["Graphe de dépendances", /JGraphT/],
  ["Décomposition intelligente", /Louvain/],
  ["Évaluation quantitative", /cohésion.*couplage/],
  ["Aide à la décision", /comparer les résultats/],
  ["Rapport de migration", /recommandations de migration/],
];

const WORKFLOW = [
  "Importer",
  "Analyser",
  "Décomposer",
  "Évaluer",
  "Valider",
];

function renderHome() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/upload"
          element={<h1>Page importation test</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("HomePage - présentation générale", () => {
  it("affiche le titre principal", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: "Vue d'ensemble",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("présente la plateforme d'analyse architecturale", () => {
    renderHome();

    expect(
      screen.getByText(
        "PLATEFORME D'ANALYSE ARCHITECTURALE"
      )
    ).toBeInTheDocument();
  });

  it("présente l'analyse des applications Java", () => {
    renderHome();

    expect(
      screen.getByText(
        /Analysez votre application monolithique Java/
      )
    ).toBeInTheDocument();
  });

  it("affiche le titre de la section principale", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: "Du monolithe aux microservices",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it("présente la migration intelligente", () => {
    renderHome();

    expect(
      screen.getByText("Migration intelligente")
    ).toBeInTheDocument();
  });

  it("présente l'approche architecturale", () => {
    renderHome();

    expect(
      screen.getByText(
        /Une approche fondée sur l'analyse statique/
      )
    ).toHaveTextContent(
      "les graphes de dépendances et le clustering"
    );
  });
});

describe("HomePage - processus de migration", () => {
  it("affiche le titre du processus", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: "Processus de migration",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it.each(WORKFLOW)(
    "affiche l'étape %s",
    (step) => {
      renderHome();

      expect(
        screen.getByText(step, {
          exact: true,
        })
      ).toBeInTheDocument();
    }
  );

  it("affiche exactement cinq étapes dans le bon ordre", () => {
    const { container } = renderHome();

    const steps = Array.from(
      container.querySelectorAll(".workflow-step")
    );

    expect(steps).toHaveLength(5);

    const labels = steps.map(
      (step) => step.children[1].textContent
    );

    expect(labels).toEqual(WORKFLOW);
  });

  it("numérote les étapes de 1 à 5", () => {
    const { container } = renderHome();

    const numbers = Array.from(
      container.querySelectorAll(".workflow-number")
    ).map((element) => element.textContent);

    expect(numbers).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
  });
});

describe("HomePage - fonctionnalités", () => {
  it("affiche le titre des fonctionnalités", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: "Fonctionnalités de la plateforme",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it("affiche exactement six cartes", () => {
    renderHome();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(6);
  });

  it.each(FEATURES)(
    "présente correctement la fonctionnalité %s",
    (title, description) => {
      renderHome();

      const heading = screen.getByRole("heading", {
        name: title,
        level: 3,
        exact: true,
      });

      const article = heading.closest("article");

      expect(article).toBeInTheDocument();

      expect(
        within(article).getByText(description)
      ).toBeInTheDocument();
    }
  );
});

describe("HomePage - périmètre fonctionnel", () => {
  it("présente MicroShift comme une aide à la décision", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        name: "Une plateforme d'aide à la décision",
      })
    ).toBeInTheDocument();
  });

  it("précise que la plateforme propose et évalue des candidats", () => {
    renderHome();

    expect(
      screen.getByText(
        /MicroShift propose et évalue des microservices candidats/
      )
    ).toBeInTheDocument();
  });

  it("précise que la génération automatique est hors périmètre", () => {
    renderHome();

    expect(
      screen.getByText(
        /ne génère pas automatiquement des microservices exécutables/
      )
    ).toBeInTheDocument();
  });
});

describe("HomePage - navigation et accessibilité", () => {
  it("affiche un lien accessible vers l'importation", () => {
    renderHome();

    expect(
      screen.getByRole("link", {
        name: "Importer un projet ZIP",
      })
    ).toHaveAttribute("href", "/upload");
  });

  it("navigue vers la page d'importation", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.click(
      screen.getByRole("link", {
        name: "Importer un projet ZIP",
      })
    );

    expect(
      screen.getByRole("heading", {
        name: "Page importation test",
      })
    ).toBeInTheDocument();
  });

  it("permet d'accéder au lien avec le clavier", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.tab();

    expect(
      screen.getByRole("link", {
        name: "Importer un projet ZIP",
      })
    ).toHaveFocus();
  });

  it("permet de naviguer avec la touche Entrée", async () => {
    const user = userEvent.setup();

    renderHome();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("heading", {
        name: "Page importation test",
      })
    ).toBeInTheDocument();
  });

  it("masque l'illustration décorative aux technologies d'assistance", () => {
    const { container } = renderHome();

    expect(
      container.querySelector(".hero-illustration")
    ).toHaveAttribute("aria-hidden", "true");
  });
});