import { describe, it, expect, vi } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  useLocation,
} from "react-router-dom";

import Sidebar from "../../components/layout/Sidebar";
import ProjectProvider from "../../context/ProjectProvider";
import useProject from "../../hooks/useProject";

const STORAGE_KEY = "microshift:currentProjectId";

const PROJECT_A =
  "12345678-1234-4abc-8def-123456789abc";

const PROJECT_B =
  "87654321-4321-4def-8abc-987654321abc";

const SECTIONS = [
  ["Analyse", "analysis"],
  ["Décomposition", "clustering"],
  ["Graphe interactif", "graph"],
  ["Évaluation", "metrics"],
  ["Aide à la décision", "decision"],
  ["Rapport", "report"],
];

function TestControls() {
  const location = useLocation();

  const {
    setCurrentProject,
    clearCurrentProject,
  } = useProject();

  return (
    <div>
      <p data-testid="current-path">
        {location.pathname}
      </p>

      <button
        onClick={() => setCurrentProject(PROJECT_A)}
      >
        Sélectionner projet A
      </button>

      <button
        onClick={() => setCurrentProject(PROJECT_B)}
      >
        Sélectionner projet B
      </button>

      <button onClick={clearCurrentProject}>
        Effacer le projet
      </button>
    </div>
  );
}

function renderSidebar({
  initialPath = "/",
  storedProject = null,
  isOpen = false,
  onClose = vi.fn(),
} = {}) {
  if (storedProject) {
    localStorage.setItem(
      STORAGE_KEY,
      storedProject
    );
  }

  const view = render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ProjectProvider>
        <Sidebar
          isOpen={isOpen}
          onClose={onClose}
        />

        <TestControls />
      </ProjectProvider>
    </MemoryRouter>
  );

  return {
    ...view,
    onClose,
  };
}

function getNavigation() {
  return screen.getByRole("navigation", {
    name: "Navigation principale",
  });
}

function getNavigationLink(name) {
  return within(getNavigation()).getByRole(
    "link",
    { name, exact: true }
  );
}

function expectCurrentPath(path) {
  expect(
    screen.getByTestId("current-path")
  ).toHaveTextContent(path);
}

describe("Sidebar - structure générale", () => {
  it("affiche le nom MicroShift", () => {
    renderSidebar();

    expect(
      screen.getByRole("heading", {
        name: "MicroShift",
      })
    ).toBeInTheDocument();
  });

  it("affiche le sous-titre de la plateforme", () => {
    renderSidebar();

    expect(
      screen.getByText("Migration intelligente")
    ).toBeInTheDocument();
  });

  it("possède une navigation principale accessible", () => {
    renderSidebar();

    expect(getNavigation()).toBeInTheDocument();
  });

  it("affiche les informations du PFA", () => {
    renderSidebar();

    expect(
      screen.getByText("Projet de fin d'année")
    ).toBeInTheDocument();

    expect(
      screen.getByText("EMSI · 2026-2027")
    ).toBeInTheDocument();
  });

  it("affiche le lien Accueil", () => {
    renderSidebar();

    expect(
      getNavigationLink("Accueil")
    ).toHaveAttribute("href", "/");
  });

  it("affiche le lien Importation", () => {
    renderSidebar();

    expect(
      getNavigationLink("Importation")
    ).toHaveAttribute("href", "/upload");
  });
});

describe("Sidebar - absence de projet", () => {
  it("affiche uniquement deux liens actifs", () => {
    renderSidebar();

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(2);
  });

  it("affiche six boutons de sections désactivés", () => {
    renderSidebar();

    const buttons = within(
      getNavigation()
    ).getAllByRole("button");

    expect(buttons).toHaveLength(6);

    buttons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  it.each(SECTIONS)(
    "désactive la section %s",
    (label) => {
      renderSidebar();

      const button = within(
        getNavigation()
      ).getByRole("button", {
        name: label,
        exact: true,
      });

      expect(button).toBeDisabled();

      expect(button).toHaveAttribute(
        "title",
        "Importez ou ouvrez un projet pour accéder à cette section"
      );
    }
  );

  it("affiche un message lorsqu'aucun projet n'est sélectionné", () => {
    renderSidebar();

    expect(
      screen.getByText(
        "Aucun projet sélectionné"
      )
    ).toBeInTheDocument();
  });

  it("empêche la navigation vers une section désactivée", async () => {
    const user = userEvent.setup();

    renderSidebar();

    await user.click(
      within(getNavigation()).getByRole(
        "button",
        { name: "Analyse", exact: true }
      )
    );

    expectCurrentPath("/");
  });
});

describe("Sidebar - projet sélectionné", () => {
  it("affiche huit liens de navigation", () => {
    renderSidebar({
      storedProject: PROJECT_A,
    });

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(8);
  });

  it("ne contient plus de boutons de sections désactivés", () => {
    renderSidebar({
      storedProject: PROJECT_A,
    });

    expect(
      within(getNavigation()).queryAllByRole(
        "button"
      )
    ).toHaveLength(0);
  });

  it("masque le message d'absence de projet", () => {
    renderSidebar({
      storedProject: PROJECT_A,
    });

    expect(
      screen.queryByText(
        "Aucun projet sélectionné"
      )
    ).not.toBeInTheDocument();
  });

  it.each(SECTIONS)(
    "construit correctement le lien %s",
    (label, section) => {
      renderSidebar({
        storedProject: PROJECT_A,
      });

      expect(
        getNavigationLink(label)
      ).toHaveAttribute(
        "href",
        `/projects/${PROJECT_A}/${section}`
      );
    }
  );

  it("active les sections après sélection d'un projet", async () => {
    const user = userEvent.setup();

    renderSidebar();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner projet A",
      })
    );

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(8);

    expect(
      getNavigationLink("Analyse")
    ).toHaveAttribute(
      "href",
      `/projects/${PROJECT_A}/analysis`
    );
  });

  it("actualise tous les liens après changement de projet", async () => {
    const user = userEvent.setup();

    renderSidebar({
      storedProject: PROJECT_A,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner projet B",
      })
    );

    SECTIONS.forEach(([label, section]) => {
      expect(
        getNavigationLink(label)
      ).toHaveAttribute(
        "href",
        `/projects/${PROJECT_B}/${section}`
      );
    });
  });

  it("désactive les sections après suppression du projet", async () => {
    const user = userEvent.setup();

    renderSidebar({
      storedProject: PROJECT_A,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Effacer le projet",
      })
    );

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(2);

    expect(
      within(getNavigation()).getAllByRole("button")
    ).toHaveLength(6);

    expect(
      screen.getByText(
        "Aucun projet sélectionné"
      )
    ).toBeInTheDocument();
  });
});

describe("Sidebar - navigation active", () => {
  it("identifie Accueil comme section active", () => {
    renderSidebar();

    const link = getNavigationLink("Accueil");

    expect(link).toHaveClass("active");

    expect(link).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("identifie Importation comme section active", () => {
    renderSidebar({
      initialPath: "/upload",
    });

    expect(
      getNavigationLink("Importation")
    ).toHaveClass("active");

    expect(
      getNavigationLink("Accueil")
    ).not.toHaveClass("active");
  });

  it.each(SECTIONS)(
    "identifie %s comme section active",
    (label, section) => {
      renderSidebar({
        initialPath:
          `/projects/${PROJECT_A}/${section}`,
      });

      const link = getNavigationLink(label);

      expect(link).toHaveClass("active");

      expect(link).toHaveAttribute(
        "aria-current",
        "page"
      );

      const activeLinks = within(
        getNavigation()
      )
        .getAllByRole("link")
        .filter(
          (item) =>
            item.getAttribute("aria-current") === "page"
        );

      expect(activeLinks).toHaveLength(1);
    }
  );

  it.each(SECTIONS)(
    "navigue vers la section %s",
    async (label, section) => {
      const user = userEvent.setup();

      renderSidebar({
        storedProject: PROJECT_A,
      });

      await user.click(
        getNavigationLink(label)
      );

      expectCurrentPath(
        `/projects/${PROJECT_A}/${section}`
      );

      expect(
        getNavigationLink(label)
      ).toHaveClass("active");
    }
  );

  it("navigue vers l'importation", async () => {
    const user = userEvent.setup();

    renderSidebar();

    await user.click(
      getNavigationLink("Importation")
    );

    expectCurrentPath("/upload");

    expect(
      getNavigationLink("Importation")
    ).toHaveClass("active");
  });
});

describe("Sidebar - persistance et régression", () => {
  it("active les sections depuis une URL directe", () => {
    renderSidebar({
      initialPath:
        `/projects/${PROJECT_A}/analysis`,
    });

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(8);
  });

  it("utilise le projet de l'URL plutôt que l'ancien projet stocké", () => {
    renderSidebar({
      storedProject: PROJECT_B,
      initialPath:
        `/projects/${PROJECT_A}/analysis`,
    });

    SECTIONS.forEach(([label, section]) => {
      expect(
        getNavigationLink(label)
      ).toHaveAttribute(
        "href",
        `/projects/${PROJECT_A}/${section}`
      );
    });
  });

  it("conserve les sections après accès direct et retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderSidebar({
      initialPath:
        `/projects/${PROJECT_A}/analysis`,
    });

    await user.click(
      getNavigationLink("Accueil")
    );

    expectCurrentPath("/");

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(8);

    expect(
      getNavigationLink("Analyse")
    ).toHaveAttribute(
      "href",
      `/projects/${PROJECT_A}/analysis`
    );

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("conserve les sections après accès direct et navigation vers l'importation", async () => {
    const user = userEvent.setup();

    renderSidebar({
      initialPath:
        `/projects/${PROJECT_A}/analysis`,
    });

    await user.click(
      getNavigationLink("Importation")
    );

    expectCurrentPath("/upload");

    expect(
      within(getNavigation()).getAllByRole("link")
    ).toHaveLength(8);
  });

  it("désactive les sections pour une URL avec UUID invalide sans projet stocké", () => {
    renderSidebar({
      initialPath:
        "/projects/invalid-id/analysis",
    });

    expect(
      within(getNavigation()).getAllByRole("button")
    ).toHaveLength(6);
  });
});

describe("Sidebar - comportement du menu", () => {
  it("n'applique pas la classe sidebar-open lorsque le menu est fermé", () => {
    renderSidebar({
      isOpen: false,
    });

    expect(
      screen.getByRole("complementary")
    ).not.toHaveClass("sidebar-open");
  });

  it("applique la classe sidebar-open lorsque le menu est ouvert", () => {
    renderSidebar({
      isOpen: true,
    });

    expect(
      screen.getByRole("complementary")
    ).toHaveClass("sidebar-open");
  });

  it("appelle onClose lors du clic sur le bouton de fermeture", async () => {
    const user = userEvent.setup();

    const { onClose } = renderSidebar({
      isOpen: true,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Fermer le menu",
        exact: true,
      })
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("appelle onClose lors d'une navigation", async () => {
    const user = userEvent.setup();

    const { onClose } = renderSidebar({
      isOpen: true,
      storedProject: PROJECT_A,
    });

    await user.click(
      getNavigationLink("Analyse")
    );

    expect(onClose).toHaveBeenCalledTimes(1);

    expectCurrentPath(
      `/projects/${PROJECT_A}/analysis`
    );
  });

  it("n'appelle pas onClose lors du clic sur une section désactivée", async () => {
    const user = userEvent.setup();

    const { onClose } = renderSidebar({
      isOpen: true,
    });

    await user.click(
      within(getNavigation()).getByRole(
        "button",
        { name: "Analyse", exact: true }
      )
    );

    expect(onClose).not.toHaveBeenCalled();
  });
});