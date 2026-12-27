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

const WORKFLOW = [
  ["Importation", /format ZIP/],
  ["Analyse statique", /JavaParser/],
  ["Décomposition", /Louvain et le raffinement/],
  ["Graphe interactif", /dépendances et les groupes de classes/],
  ["Évaluation", /cohésion, le couplage/],
  ["Aide à la décision", /candidat pilote à étudier/],
  ["Rapport", /recommandations en PDF/],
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
  it("affiche le titre principal unique", () => {
    renderHome();
    expect(screen.getByRole("heading", { name: "Vue d'ensemble", level: 1 })).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("présente l'objectif de l'analyse Java", () => {
    renderHome();
    expect(screen.getByText(/Analysez votre application monolithique Java/))
      .toHaveTextContent("identifiez des microservices candidats");
  });

  it("affiche le titre de la section principale", () => {
    renderHome();
    expect(screen.getByRole("heading", { name: "Du monolithe aux microservices", level: 2 })).toBeVisible();
  });

  it("ne répète pas la présentation dans des blocs décoratifs", () => {
    renderHome();
    expect(screen.queryByText("Migration intelligente")).not.toBeInTheDocument();
    expect(screen.queryByText("Commencez par importer votre application Java."))
      .not.toBeInTheDocument();
  });
});

describe("HomePage - parcours d'analyse", () => {
  it("identifie la région du parcours", () => {
    renderHome();
    expect(screen.getByRole("region", { name: "Parcours d'analyse et de décision" }))
      .toBeVisible();
  });

  it("regroupe les sept étapes dans une seule liste accessible", () => {
    renderHome();
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(7);
    expect(screen.queryByRole("heading", { name: "Fonctionnalités de la plateforme" }))
      .not.toBeInTheDocument();
  });

  it.each(WORKFLOW)("présente correctement l'étape %s", (title, description) => {
    renderHome();
    const heading = screen.getByRole("heading", { name: title, level: 3, exact: true });
    const step = heading.closest("li");
    expect(step).toBeVisible();
    expect(within(step).getByText(description)).toBeVisible();
  });

  it("affiche les sept étapes dans l'ordre du parcours réel", () => {
    renderHome();
    const steps = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(steps.map((step) => within(step).getByRole("heading").textContent))
      .toEqual(WORKFLOW.map(([title]) => title));
  });

  it("numérote les étapes de 1 à 7", () => {
    const { container } = renderHome();
    expect(Array.from(container.querySelectorAll(".workflow-number"), (el) => el.textContent.trim()))
      .toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });
});

describe("HomePage - périmètre fonctionnel", () => {
  it("précise que la plateforme propose et évalue des candidats", () => {
    renderHome();
    expect(screen.getByText(/MicroShift propose et évalue des microservices candidats/))
      .toBeVisible();
  });

  it("précise que la génération automatique est hors périmètre", () => {
    renderHome();
    expect(screen.getByText(/ne génère pas automatiquement des microservices exécutables/))
      .toBeVisible();
  });

  it("ne suggère pas de modifier automatiquement la partition sur la page décision", () => {
    renderHome();
    expect(screen.queryByText(/Ajuster les propositions de décomposition/))
      .not.toBeInTheDocument();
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

  it("masque les icônes décoratives aux technologies d'assistance", () => {
    const { container } = renderHome();
    expect(container.querySelector(".hero-illustration")).not.toBeInTheDocument();
    const icons = container.querySelectorAll("svg");
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });
});
