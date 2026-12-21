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

import NotFoundPage from "../../pages/NotFoundPage";

const DEFAULT_TITLE = "Page introuvable";

const DEFAULT_DESCRIPTION =
  "La page demandée n'existe pas ou son adresse est incorrecte.";

const INVALID_TITLE =
  "Identifiant de projet invalide";

const INVALID_DESCRIPTION =
  "L'identifiant fourni ne respecte pas le format UUID attendu.";

function renderNotFound(props = {}) {
  return render(
    <MemoryRouter initialEntries={["/unknown"]}>
      <Routes>
        <Route
          path="/"
          element={<h1>Accueil test</h1>}
        />

        <Route
          path="*"
          element={<NotFoundPage {...props} />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("NotFoundPage - affichage par défaut", () => {
  it("affiche le code 404", () => {
    renderNotFound();

    expect(
      screen.getByText("404", {
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre par défaut", () => {
    renderNotFound();

    expect(
      screen.getByRole("heading", {
        name: DEFAULT_TITLE,
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("affiche la description par défaut", () => {
    renderNotFound();

    expect(
      screen.getByText(DEFAULT_DESCRIPTION)
    ).toBeInTheDocument();
  });

  it("affiche un seul titre principal", () => {
    renderNotFound();

    expect(
      screen.getAllByRole("heading", {
        level: 1,
      })
    ).toHaveLength(1);
  });
});

describe("NotFoundPage - personnalisation", () => {
  it("accepte un titre personnalisé", () => {
    renderNotFound({
      title: INVALID_TITLE,
    });

    expect(
      screen.getByRole("heading", {
        name: INVALID_TITLE,
      })
    ).toBeInTheDocument();
  });

  it("accepte une description personnalisée", () => {
    renderNotFound({
      description: INVALID_DESCRIPTION,
    });

    expect(
      screen.getByText(INVALID_DESCRIPTION)
    ).toBeInTheDocument();
  });

  it("conserve la description par défaut si seul le titre change", () => {
    renderNotFound({
      title: INVALID_TITLE,
    });

    expect(
      screen.getByText(DEFAULT_DESCRIPTION)
    ).toBeInTheDocument();
  });

  it("conserve le titre par défaut si seule la description change", () => {
    renderNotFound({
      description: INVALID_DESCRIPTION,
    });

    expect(
      screen.getByRole("heading", {
        name: DEFAULT_TITLE,
      })
    ).toBeInTheDocument();
  });

  it("affiche simultanément le titre et la description personnalisés", () => {
    renderNotFound({
      title: INVALID_TITLE,
      description: INVALID_DESCRIPTION,
    });

    expect(
      screen.getByRole("heading", {
        name: INVALID_TITLE,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(INVALID_DESCRIPTION)
    ).toBeInTheDocument();
  });

  it("n'affiche plus le titre et la description par défaut", () => {
    renderNotFound({
      title: INVALID_TITLE,
      description: INVALID_DESCRIPTION,
    });

    expect(
      screen.queryByRole("heading", {
        name: DEFAULT_TITLE,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText(DEFAULT_DESCRIPTION)
    ).not.toBeInTheDocument();
  });

  it("conserve le code 404 après personnalisation", () => {
    renderNotFound({
      title: INVALID_TITLE,
      description: INVALID_DESCRIPTION,
    });

    expect(
      screen.getByText("404", {
        exact: true,
      })
    ).toBeInTheDocument();
  });
});

describe("NotFoundPage - navigation et accessibilité", () => {
  it("affiche un lien vers l'accueil", () => {
    renderNotFound();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    ).toHaveAttribute("href", "/");
  });

  it("permet de revenir à l'accueil", async () => {
    const user = userEvent.setup();

    renderNotFound();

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

  it("permet d'atteindre le lien avec Tab", async () => {
    const user = userEvent.setup();

    renderNotFound();

    await user.tab();

    expect(
      screen.getByRole("link", {
        name: "Retour à l'accueil",
      })
    ).toHaveFocus();
  });

  it("permet de revenir à l'accueil avec Entrée", async () => {
    const user = userEvent.setup();

    renderNotFound();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("heading", {
        name: "Accueil test",
      })
    ).toBeInTheDocument();
  });
});