import { describe, it, expect, vi } from "vitest";

import {
  render,
  screen,
  renderHook,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Link,
} from "react-router-dom";

import ProjectProvider from "../../context/ProjectProvider";
import useProject from "../../hooks/useProject";

const STORAGE_KEY = "microshift:currentProjectId";

const PROJECT_A =
  "12345678-1234-4abc-8def-123456789abc";

const PROJECT_B =
  "87654321-4321-4def-8abc-987654321abc";

function ProjectConsumer() {
  const {
    projectId,
    hasProject,
    setCurrentProject,
    clearCurrentProject,
  } = useProject();

  return (
    <div>
      <p data-testid="project-id">
        {projectId ?? "null"}
      </p>

      <p data-testid="has-project">
        {String(hasProject)}
      </p>

      <button
        onClick={() => setCurrentProject(PROJECT_A)}
      >
        Sélectionner A
      </button>

      <button
        onClick={() => setCurrentProject(PROJECT_B)}
      >
        Sélectionner B
      </button>

      <button
        onClick={() =>
          setCurrentProject(PROJECT_A.toUpperCase())
        }
      >
        Sélectionner UUID majuscule
      </button>

      <button
        onClick={() =>
          setCurrentProject("invalid-id")
        }
      >
        Sélectionner UUID invalide
      </button>

      <button onClick={clearCurrentProject}>
        Effacer le projet
      </button>

      <Link to="/">
        Accueil
      </Link>

      <Link to="/upload">
        Importation
      </Link>

      <Link to={`/projects/${PROJECT_A}/analysis`}>
        Analyse A
      </Link>

      <Link to={`/projects/${PROJECT_A}/graph`}>
        Graphe A
      </Link>

      <Link to={`/projects/${PROJECT_B}/analysis`}>
        Analyse B
      </Link>

      <Link to="/projects/invalid-id/analysis">
        Route invalide
      </Link>
    </div>
  );
}

function renderProvider(initialPath = "/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ProjectProvider>
        <ProjectConsumer />
      </ProjectProvider>
    </MemoryRouter>
  );
}

function expectCurrentProject(projectId) {
  expect(
    screen.getByTestId("project-id")
  ).toHaveTextContent(projectId ?? "null");

  expect(
    screen.getByTestId("has-project")
  ).toHaveTextContent(String(Boolean(projectId)));
}

describe("ProjectProvider - initialisation", () => {
  it("démarre sans projet lorsque le stockage est vide", () => {
    renderProvider();

    expectCurrentProject(null);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();
  });

  it("restaure un projet depuis le localStorage", () => {
    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    expectCurrentProject(PROJECT_A);
  });

  it("normalise un UUID stocké en majuscules", () => {
    localStorage.setItem(
      STORAGE_KEY,
      PROJECT_A.toUpperCase()
    );

    renderProvider();

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it.each([
    "",
    "invalid-id",
    "123",
    "null",
    "undefined",
  ])("ignore un identifiant stocké invalide : %s", (id) => {
    localStorage.setItem(STORAGE_KEY, id);

    renderProvider();

    expectCurrentProject(null);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();
  });

  it("reste fonctionnel si la lecture du stockage échoue", () => {
    vi.spyOn(
      Storage.prototype,
      "getItem"
    ).mockImplementationOnce(() => {
      throw new Error("Stockage indisponible");
    });

    renderProvider();

    expectCurrentProject(null);
  });
});

describe("ProjectProvider - sélection du projet", () => {
  it("sélectionne un projet valide", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner A",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("remplace le projet courant", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner B",
      })
    );

    expectCurrentProject(PROJECT_B);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_B);
  });

  it("normalise un UUID sélectionné en majuscules", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner UUID majuscule",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("refuse un UUID invalide sans projet courant", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner UUID invalide",
      })
    );

    expectCurrentProject(null);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();
  });

  it("préserve le projet courant si le nouvel UUID est invalide", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner UUID invalide",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("efface le projet courant depuis l'accueil", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Effacer le projet",
      })
    );

    expectCurrentProject(null);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();
  });

  it("permet d'effacer un projet déjà absent", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Effacer le projet",
      })
    );

    expectCurrentProject(null);
  });

  it("conserve le projet en mémoire si l'écriture échoue", async () => {
    const user = userEvent.setup();

    renderProvider();

    vi.spyOn(
      Storage.prototype,
      "setItem"
    ).mockImplementationOnce(() => {
      throw new Error("Écriture impossible");
    });

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner A",
      })
    );

    expectCurrentProject(PROJECT_A);
  });

  it("efface le projet en mémoire si la suppression du stockage échoue", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    vi.spyOn(
      Storage.prototype,
      "removeItem"
    ).mockImplementationOnce(() => {
      throw new Error("Suppression impossible");
    });

    await user.click(
      screen.getByRole("button", {
        name: "Effacer le projet",
      })
    );

    expectCurrentProject(null);
  });
});

describe("ProjectProvider - navigation", () => {
  it("identifie le projet depuis une URL directe", () => {
    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("donne la priorité à l'UUID de l'URL", () => {
    localStorage.setItem(STORAGE_KEY, PROJECT_B);

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("normalise un UUID présent dans l'URL en majuscules", () => {
    renderProvider(
      `/projects/${PROJECT_A.toUpperCase()}/analysis`
    );

    expectCurrentProject(PROJECT_A);
  });

  it("ignore une URL contenant un UUID invalide", () => {
    renderProvider(
      "/projects/invalid-id/analysis"
    );

    expectCurrentProject(null);
  });

  it("préserve le projet stocké face à une URL invalide", () => {
    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider(
      "/projects/invalid-id/analysis"
    );

    expectCurrentProject(PROJECT_A);
  });

  it("sélectionne un projet lors d'une navigation interne", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("link", {
        name: "Analyse A",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("conserve le projet entre deux sections", async () => {
    const user = userEvent.setup();

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    await user.click(
      screen.getByRole("link", {
        name: "Graphe A",
      })
    );

    expectCurrentProject(PROJECT_A);
  });

  it("actualise le projet lors d'un changement d'UUID", async () => {
    const user = userEvent.setup();

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    await user.click(
      screen.getByRole("link", {
        name: "Analyse B",
      })
    );

    expectCurrentProject(PROJECT_B);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_B);
  });

  it("conserve le projet après une navigation interne puis un retour à l'accueil", async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(
      screen.getByRole("link", {
        name: "Analyse A",
      })
    );

    await user.click(
      screen.getByRole("link", {
        name: "Accueil",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("conserve le projet après une navigation vers une route invalide", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_A);

    renderProvider();

    await user.click(
      screen.getByRole("link", {
        name: "Route invalide",
      })
    );

    expectCurrentProject(PROJECT_A);
  });
});

describe("ProjectProvider - tests de régression", () => {
  it("conserve le projet après un accès direct et un retour à l'accueil avec stockage initialement vide", async () => {
    const user = userEvent.setup();

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    expectCurrentProject(PROJECT_A);

    await user.click(
      screen.getByRole("link", {
        name: "Accueil",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("conserve le projet après un accès direct et une navigation vers l'importation", async () => {
    const user = userEvent.setup();

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    await user.click(
      screen.getByRole("link", {
        name: "Importation",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("ne restaure pas un ancien projet après avoir ouvert un autre projet directement", async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEY, PROJECT_B);

    renderProvider(
      `/projects/${PROJECT_A}/analysis`
    );

    expectCurrentProject(PROJECT_A);

    await user.click(
      screen.getByRole("link", {
        name: "Accueil",
      })
    );

    expectCurrentProject(PROJECT_A);

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBe(PROJECT_A);
  });

  it("conserve le projet après démontage et remontage du provider", async () => {
    const user = userEvent.setup();

    const view = renderProvider();

    await user.click(
      screen.getByRole("button", {
        name: "Sélectionner A",
      })
    );

    view.unmount();

    renderProvider();

    expectCurrentProject(PROJECT_A);
  });
});

describe("useProject", () => {
  it("fournit les propriétés du contexte", () => {
    function Wrapper({ children }) {
      return (
        <MemoryRouter>
          <ProjectProvider>
            {children}
          </ProjectProvider>
        </MemoryRouter>
      );
    }

    const { result } = renderHook(
      () => useProject(),
      { wrapper: Wrapper }
    );

    expect(result.current).toMatchObject({
      projectId: null,
      hasProject: false,
      setCurrentProject: expect.any(Function),
      clearCurrentProject: expect.any(Function),
    });
  });

  it("rejette une utilisation en dehors du provider", () => {
    expect(() =>
      renderHook(() => useProject())
    ).toThrow(
      "useProject doit être utilisé dans ProjectProvider."
    );
  });
});