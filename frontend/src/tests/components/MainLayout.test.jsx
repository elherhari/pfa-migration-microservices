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
  useLocation,
} from "react-router-dom";

import MainLayout from "../../components/layout/MainLayout";
import ProjectProvider from "../../context/ProjectProvider";
import { checkHealth } from "../../services/healthService";
import { ApiError } from "../../services/apiErrors";

vi.mock("../../services/healthService", () => ({
  checkHealth: vi.fn(),
}));

const STORAGE_KEY = "microshift:currentProjectId";

const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

function TestContent() {
  const location = useLocation();

  return (
    <section>
      <h1>Contenu de test</h1>

      <p>Contenu dynamique MicroShift</p>

      <p data-testid="current-path">
        {location.pathname}
      </p>
    </section>
  );
}

function renderLayout({
  initialPath = "/",
  storedProject = null,
  children = <TestContent />,
} = {}) {
  if (storedProject) {
    localStorage.setItem(
      STORAGE_KEY,
      storedProject
    );
  }

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ProjectProvider>
        <MainLayout>
          {children}
        </MainLayout>
      </ProjectProvider>
    </MemoryRouter>
  );
}

function getSidebar() {
  return screen.getByRole("complementary");
}

function getNavigation() {
  return screen.getByRole("navigation", {
    name: "Navigation principale",
  });
}

function getOpenButton() {
  return screen.getByRole("button", {
    name: "Ouvrir le menu",
    exact: true,
  });
}

function getCloseButton() {
  return screen.getByRole("button", {
    name: "Fermer le menu",
    exact: true,
  });
}

function getOverlay() {
  return screen.queryByRole("button", {
    name: "Fermer le menu latéral",
    exact: true,
  });
}

function expectMenuOpen() {
  expect(getSidebar()).toHaveClass(
    "sidebar-open"
  );

  expect(getOverlay()).toBeInTheDocument();
}

function expectMenuClosed() {
  expect(getSidebar()).not.toHaveClass(
    "sidebar-open"
  );

  expect(getOverlay()).not.toBeInTheDocument();
}

beforeEach(() => {
  checkHealth.mockReset();

  checkHealth.mockResolvedValue({
    status: "UP",
  });
});

describe("MainLayout - structure générale", () => {
  it("affiche le Header", async () => {
    renderLayout();

    expect(
      screen.getByRole("banner")
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("affiche la Sidebar", async () => {
    renderLayout();

    expect(getSidebar()).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("affiche la navigation principale", async () => {
    renderLayout();

    expect(
      getNavigation()
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("affiche une zone principale accessible", async () => {
    renderLayout();

    expect(
      screen.getByRole("main")
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("attribue main-content à la zone principale", async () => {
    renderLayout();

    expect(
      screen.getByRole("main")
    ).toHaveAttribute("id", "main-content");

    await screen.findByText("API connectée");
  });

  it("affiche le footer", async () => {
    renderLayout();

    expect(
      screen.getByRole("contentinfo")
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("affiche les informations de la plateforme dans le footer", async () => {
    renderLayout();

    expect(
      screen.getByRole("contentinfo")
    ).toHaveTextContent(
      "Plateforme d'aide à la migration vers les microservices"
    );

    await screen.findByText("API connectée");
  });
});

describe("MainLayout - contenu dynamique", () => {
  it("affiche les composants enfants", async () => {
    renderLayout();

    expect(
      screen.getByRole("heading", {
        name: "Contenu de test",
      })
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("place les enfants dans la zone principale", async () => {
    renderLayout();

    const main = screen.getByRole("main");

    expect(
      within(main).getByText(
        "Contenu dynamique MicroShift"
      )
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("accepte un contenu personnalisé", async () => {
    renderLayout({
      children: (
        <article>
          <h1>Page personnalisée</h1>
        </article>
      ),
    });

    expect(
      within(
        screen.getByRole("main")
      ).getByRole("heading", {
        name: "Page personnalisée",
      })
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("accepte plusieurs composants enfants", async () => {
    renderLayout({
      children: (
        <>
          <p>Premier composant</p>
          <p>Deuxième composant</p>
        </>
      ),
    });

    const main = screen.getByRole("main");

    expect(
      within(main).getByText(
        "Premier composant"
      )
    ).toBeInTheDocument();

    expect(
      within(main).getByText(
        "Deuxième composant"
      )
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });
});

describe("MainLayout - accessibilité", () => {
  it("affiche un lien d'accès direct au contenu", async () => {
    renderLayout();

    expect(
      screen.getByRole("link", {
        name: "Aller au contenu principal",
      })
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("relie le lien d'accès direct à main-content", async () => {
    renderLayout();

    const link = screen.getByRole("link", {
      name: "Aller au contenu principal",
    });

    expect(link).toHaveAttribute(
      "href",
      "#main-content"
    );

    expect(
      screen.getByRole("main")
    ).toHaveAttribute("id", "main-content");

    await screen.findByText("API connectée");
  });

  it("rend le lien d'accès direct accessible au clavier", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.tab();

    expect(
      screen.getByRole("link", {
        name: "Aller au contenu principal",
      })
    ).toHaveFocus();
  });
});

describe("MainLayout - gestion du menu", () => {
  it("démarre avec le menu fermé", async () => {
    renderLayout();

    expectMenuClosed();

    await screen.findByText("API connectée");
  });

  it("ouvre le menu depuis le Header", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    expectMenuOpen();
  });

  it("affiche un overlay lors de l'ouverture", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    expect(getOverlay()).toHaveClass(
      "sidebar-overlay"
    );
  });

  it("ferme le menu depuis la Sidebar", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    expectMenuOpen();

    await user.click(getCloseButton());

    expectMenuClosed();
  });

  it("ferme le menu lors du clic sur l'overlay", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    expectMenuOpen();

    await user.click(getOverlay());

    expectMenuClosed();
  });

  it("permet plusieurs cycles d'ouverture et de fermeture", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    for (let index = 0; index < 3; index += 1) {
      await user.click(getOpenButton());

      expectMenuOpen();

      await user.click(getCloseButton());

      expectMenuClosed();
    }
  });

  it("ne crée pas plusieurs overlays", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());
    await user.click(getOpenButton());

    expect(
      screen.getAllByRole("button", {
        name: "Fermer le menu latéral",
        exact: true,
      })
    ).toHaveLength(1);
  });

  it("conserve le contenu principal lorsque le menu est ouvert", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    expect(
      within(
        screen.getByRole("main")
      ).getByText(
        "Contenu dynamique MicroShift"
      )
    ).toBeInTheDocument();
  });
});

describe("MainLayout - navigation intégrée", () => {
  it("ferme le menu lors d'une navigation vers l'importation", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    await user.click(
      within(getNavigation()).getByRole(
        "link",
        { name: "Importation" }
      )
    );

    expectMenuClosed();

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/upload");
  });

  it("ferme le menu lors du retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderLayout({
      initialPath: "/upload",
    });

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    await user.click(
      within(getNavigation()).getByRole(
        "link",
        { name: "Accueil" }
      )
    );

    expectMenuClosed();

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/");
  });

  it.each([
    ["Analyse", "analysis"],
    ["Décomposition", "clustering"],
    ["Graphe interactif", "graph"],
    ["Évaluation", "metrics"],
    ["Aide à la décision", "decision"],
    ["Rapport", "report"],
  ])(
    "ferme le menu après navigation vers %s",
    async (label, section) => {
      const user = userEvent.setup();

      renderLayout({
        storedProject: PROJECT_ID,
      });

      await screen.findByText(
        "API connectée"
      );

      await user.click(getOpenButton());

      await user.click(
        within(getNavigation()).getByRole(
          "link",
          { name: label, exact: true }
        )
      );

      expectMenuClosed();

      expect(
        screen.getByTestId("current-path")
      ).toHaveTextContent(
        `/projects/${PROJECT_ID}/${section}`
      );
    }
  );

  it("ne ferme pas le menu lors du clic sur une section désactivée", async () => {
    const user = userEvent.setup();

    renderLayout();

    await screen.findByText("API connectée");

    await user.click(getOpenButton());

    const button = within(
      getNavigation()
    ).getByRole("button", {
      name: "Analyse",
      exact: true,
    });

    expect(button).toBeDisabled();

    await user.click(button);

    expectMenuOpen();

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/");
  });

  it("actualise simultanément la Sidebar et le fil d'Ariane", async () => {
    const user = userEvent.setup();

    renderLayout({
      storedProject: PROJECT_ID,
    });

    await screen.findByText("API connectée");

    await user.click(
      within(getNavigation()).getByRole(
        "link",
        { name: "Graphe interactif" }
      )
    );

    expect(
      within(getNavigation()).getByRole(
        "link",
        { name: "Graphe interactif" }
      )
    ).toHaveAttribute(
      "aria-current",
      "page"
    );

    expect(
      within(
        screen.getByRole("banner")
      ).getByText("Graphe interactif")
    ).toBeInTheDocument();
  });
});

describe("MainLayout - intégration du contexte projet", () => {
  it("désactive les six sections sans projet", async () => {
    renderLayout();

    const buttons = within(
      getNavigation()
    ).getAllByRole("button");

    expect(buttons).toHaveLength(6);

    buttons.forEach((button) => {
      expect(button).toBeDisabled();
    });

    await screen.findByText("API connectée");
  });

  it("active les huit liens avec un projet stocké", async () => {
    renderLayout({
      storedProject: PROJECT_ID,
    });

    expect(
      within(getNavigation()).getAllByRole(
        "link"
      )
    ).toHaveLength(8);

    await screen.findByText("API connectée");
  });

  it("active les sections lors d'un accès direct à un projet", async () => {
    renderLayout({
      initialPath:
        `/projects/${PROJECT_ID}/analysis`,
    });

    expect(
      within(getNavigation()).getAllByRole(
        "link"
      )
    ).toHaveLength(8);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_ID);

    await screen.findByText("API connectée");
  });

  it("conserve le projet après un accès direct puis un retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderLayout({
      initialPath:
        `/projects/${PROJECT_ID}/analysis`,
    });

    await screen.findByText("API connectée");

    await user.click(
      within(getNavigation()).getByRole(
        "link",
        { name: "Accueil" }
      )
    );

    expect(
      within(getNavigation()).getAllByRole(
        "link"
      )
    ).toHaveLength(8);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_ID);
  });
});

describe("MainLayout - intégration du service Health", () => {
  it("affiche le statut connecté", async () => {
    renderLayout();

    expect(
      await screen.findByText(
        "API connectée"
      )
    ).toBeInTheDocument();
  });

  it("affiche le statut indisponible", async () => {
    checkHealth.mockResolvedValueOnce({
      status: "DOWN",
    });

    renderLayout();

    expect(
      await screen.findByText(
        "API indisponible"
      )
    ).toBeInTheDocument();
  });

  it("conserve le contenu et la navigation en cas d'erreur réseau", async () => {
    checkHealth.mockRejectedValueOnce(
      new ApiError("Erreur réseau", {
        code: "NETWORK_ERROR",
      })
    );

    renderLayout();

    await screen.findByText(
      "API indisponible"
    );

    expect(
      screen.getByRole("main")
    ).toBeInTheDocument();

    expect(
      getNavigation()
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Contenu dynamique MicroShift"
      )
    ).toBeInTheDocument();
  });

  it("permet d'ouvrir le menu même si le backend est indisponible", async () => {
    const user = userEvent.setup();

    checkHealth.mockResolvedValueOnce({
      status: "DOWN",
    });

    renderLayout();

    await screen.findByText(
      "API indisponible"
    );

    await user.click(getOpenButton());

    expectMenuOpen();
  });

  it("annule le signal Health lors du démontage du layout", async () => {
    const view = renderLayout();

    await screen.findByText("API connectée");

    const { signal } =
      checkHealth.mock.calls[0][0];

    expect(signal.aborted).toBe(false);

    view.unmount();

    expect(signal.aborted).toBe(true);
  });
});