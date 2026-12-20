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
  waitFor,
  act,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Link,
} from "react-router-dom";

import Header from "../../components/layout/Header";
import { checkHealth } from "../../services/healthService";
import { ApiError } from "../../services/apiErrors";

vi.mock("../../services/healthService", () => ({
  checkHealth: vi.fn(),
}));

const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

const REFRESH_LABEL =
  "Actualiser le statut du backend";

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

function renderHeader({
  initialPath = "/",
  onMenuClick = vi.fn(),
} = {}) {
  const view = render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Header onMenuClick={onMenuClick} />

      <div>
        <Link to="/upload">
          Aller à l'importation
        </Link>

        <Link
          to={`/projects/${PROJECT_ID}/analysis`}
        >
          Aller à l'analyse
        </Link>
      </div>
    </MemoryRouter>
  );

  return {
    ...view,
    onMenuClick,
  };
}

function getStatus() {
  return screen.getByRole("status");
}

function getRefreshButton() {
  return screen.getByRole("button", {
    name: REFRESH_LABEL,
  });
}

function expectBreadcrumb(label) {
  const header = screen.getByRole("banner");

  const breadcrumb = header.querySelector(
    ".breadcrumb"
  );

  expect(breadcrumb).toBeInTheDocument();

  expect(
    within(breadcrumb).getByText(label, {
      exact: true,
    })
  ).toBeInTheDocument();
}

beforeEach(() => {
  checkHealth.mockReset();

  checkHealth.mockResolvedValue({
    status: "UP",
  });
});

describe("Header - structure générale", () => {
  it("affiche le header principal", async () => {
    renderHeader();

    expect(
      screen.getByRole("banner")
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("affiche le texte Espace de travail", async () => {
    renderHeader();

    expect(
      screen.getByText("Espace de travail")
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("possède un bouton accessible pour ouvrir le menu", async () => {
    renderHeader();

    expect(
      screen.getByRole("button", {
        name: "Ouvrir le menu",
      })
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("possède un bouton accessible pour actualiser le statut", async () => {
    renderHeader();

    expect(
      getRefreshButton()
    ).toBeInTheDocument();

    await screen.findByText("API connectée");
  });

  it("possède une zone de statut accessible", async () => {
    renderHeader();

    expect(getStatus()).toBeInTheDocument();

    await screen.findByText("API connectée");
  });
});

describe("Header - fil d'Ariane", () => {
  it.each([
    ["/", "Accueil"],
    ["/upload", "Importation"],
    [
      `/projects/${PROJECT_ID}/analysis`,
      "Analyse",
    ],
    [
      `/projects/${PROJECT_ID}/clustering`,
      "Décomposition",
    ],
    [
      `/projects/${PROJECT_ID}/graph`,
      "Graphe interactif",
    ],
    [
      `/projects/${PROJECT_ID}/metrics`,
      "Évaluation",
    ],
    [
      `/projects/${PROJECT_ID}/decision`,
      "Aide à la décision",
    ],
    [
      `/projects/${PROJECT_ID}/report`,
      "Rapport",
    ],
    [
      "/projects/invalid-id/analysis",
      "Projet invalide",
    ],
    [
      "/unknown-page",
      "Page introuvable",
    ],
  ])(
    "affiche le bon libellé pour %s",
    async (path, label) => {
      renderHeader({
        initialPath: path,
      });

      expectBreadcrumb(label);

      await screen.findByText(
        "API connectée"
      );
    }
  );

  it("actualise le fil d'Ariane lors d'une navigation", async () => {
    const user = userEvent.setup();

    renderHeader();

    await screen.findByText("API connectée");

    expectBreadcrumb("Accueil");

    await user.click(
      screen.getByRole("link", {
        name: "Aller à l'importation",
      })
    );

    expectBreadcrumb("Importation");

    await user.click(
      screen.getByRole("link", {
        name: "Aller à l'analyse",
      })
    );

    expectBreadcrumb("Analyse");
  });

  it("ne relance pas le contrôle Health lors d'une navigation", async () => {
    const user = userEvent.setup();

    renderHeader();

    await screen.findByText("API connectée");

    expect(checkHealth).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("link", {
        name: "Aller à l'importation",
      })
    );

    expectBreadcrumb("Importation");

    expect(checkHealth).toHaveBeenCalledTimes(1);
  });
});

describe("Header - état de chargement", () => {
  it("affiche Vérification pendant la requête", () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    renderHeader();

    expect(getStatus()).toHaveTextContent(
      "Vérification..."
    );

    expect(getStatus()).toHaveClass(
      "status-loading"
    );
  });

  it("désactive le bouton d'actualisation pendant le chargement", () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    renderHeader();

    expect(
      getRefreshButton()
    ).toBeDisabled();
  });

  it("empêche une nouvelle requête pendant le chargement", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    renderHeader();

    await user.click(getRefreshButton());

    expect(checkHealth).toHaveBeenCalledTimes(1);
  });

  it("transmet un signal AbortSignal au service Health", async () => {
    renderHeader();

    await screen.findByText("API connectée");

    expect(checkHealth).toHaveBeenCalledTimes(1);

    expect(checkHealth).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
    });

    const { signal } =
      checkHealth.mock.calls[0][0];

    expect(signal.aborted).toBe(false);
  });

  it("quitte le chargement après réception d'une réponse", async () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    renderHeader();

    expect(getStatus()).toHaveClass(
      "status-loading"
    );

    await act(async () => {
      deferred.resolve({
        status: "UP",
      });
    });

    expect(getStatus()).toHaveTextContent(
      "API connectée"
    );

    expect(
      getRefreshButton()
    ).toBeEnabled();
  });
});

describe("Header - disponibilité du backend", () => {
  it("affiche API connectée pour une réponse UP", async () => {
    renderHeader();

    await screen.findByText("API connectée");

    expect(getStatus()).toHaveClass(
      "status-up"
    );

    expect(
      getRefreshButton()
    ).toBeEnabled();
  });

  it("affiche API indisponible pour une réponse DOWN", async () => {
    checkHealth.mockResolvedValueOnce({
      status: "DOWN",
    });

    renderHeader();

    await screen.findByText(
      "API indisponible"
    );

    expect(getStatus()).toHaveClass(
      "status-down"
    );

    expect(
      getRefreshButton()
    ).toBeEnabled();
  });

  it.each([
    ["UNKNOWN", { status: "UNKNOWN" }],
    ["OUT_OF_SERVICE", { status: "OUT_OF_SERVICE" }],
    ["statut vide", { status: "" }],
    ["statut absent", {}],
    ["réponse null", null],
    ["réponse undefined", undefined],
    ["UP en minuscules", { status: "up" }],
  ])(
    "considère le backend indisponible pour %s",
    async (_label, response) => {
      checkHealth.mockResolvedValueOnce(
        response
      );

      renderHeader();

      await screen.findByText(
        "API indisponible"
      );

      expect(getStatus()).toHaveClass(
        "status-down"
      );
    }
  );
});

describe("Header - gestion des erreurs", () => {
  it.each([
    "NETWORK_ERROR",
    "TIMEOUT",
    "HTTP_500",
    "HTTP_503",
    "UNKNOWN_ERROR",
  ])(
    "affiche API indisponible pour %s",
    async (code) => {
      checkHealth.mockRejectedValueOnce(
        new ApiError("Erreur simulée", {
          code,
        })
      );

      renderHeader();

      await screen.findByText(
        "API indisponible"
      );

      expect(getStatus()).toHaveClass(
        "status-down"
      );

      expect(
        getRefreshButton()
      ).toBeEnabled();
    }
  );

  it("gère une erreur JavaScript standard", async () => {
    checkHealth.mockRejectedValueOnce(
      new Error("Erreur inattendue")
    );

    renderHeader();

    await screen.findByText(
      "API indisponible"
    );

    expect(getStatus()).toHaveClass(
      "status-down"
    );
  });

  it("ne relance pas automatiquement une requête échouée", async () => {
    checkHealth.mockRejectedValueOnce(
      new ApiError("Backend indisponible", {
        code: "NETWORK_ERROR",
      })
    );

    renderHeader();

    await screen.findByText(
      "API indisponible"
    );

    expect(checkHealth).toHaveBeenCalledTimes(1);
  });
});

describe("Header - actualisation du statut", () => {
  it("effectue une nouvelle requête après actualisation", async () => {
    const user = userEvent.setup();

    renderHeader();

    await screen.findByText("API connectée");

    await user.click(getRefreshButton());

    await waitFor(() => {
      expect(checkHealth).toHaveBeenCalledTimes(2);
    });

    await screen.findByText("API connectée");
  });

  it("repasse en chargement pendant l'actualisation", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();

    checkHealth
      .mockResolvedValueOnce({
        status: "UP",
      })
      .mockReturnValueOnce(
        deferred.promise
      );

    renderHeader();

    await screen.findByText("API connectée");

    await user.click(getRefreshButton());

    expect(getStatus()).toHaveClass(
      "status-loading"
    );

    expect(
      getRefreshButton()
    ).toBeDisabled();

    await act(async () => {
      deferred.resolve({
        status: "UP",
      });
    });

    expect(getStatus()).toHaveClass(
      "status-up"
    );
  });

  it("détecte le rétablissement du backend", async () => {
    const user = userEvent.setup();

    checkHealth
      .mockResolvedValueOnce({
        status: "DOWN",
      })
      .mockResolvedValueOnce({
        status: "UP",
      });

    renderHeader();

    await screen.findByText(
      "API indisponible"
    );

    await user.click(getRefreshButton());

    await screen.findByText(
      "API connectée"
    );

    expect(getStatus()).toHaveClass(
      "status-up"
    );

    expect(checkHealth).toHaveBeenCalledTimes(2);
  });

  it("détecte une panne après une connexion réussie", async () => {
    const user = userEvent.setup();

    checkHealth
      .mockResolvedValueOnce({
        status: "UP",
      })
      .mockResolvedValueOnce({
        status: "DOWN",
      });

    renderHeader();

    await screen.findByText(
      "API connectée"
    );

    await user.click(getRefreshButton());

    await screen.findByText(
      "API indisponible"
    );

    expect(getStatus()).toHaveClass(
      "status-down"
    );
  });

  it("permet de réessayer après une erreur réseau", async () => {
    const user = userEvent.setup();

    checkHealth
      .mockRejectedValueOnce(
        new ApiError("Erreur réseau", {
          code: "NETWORK_ERROR",
        })
      )
      .mockResolvedValueOnce({
        status: "UP",
      });

    renderHeader();

    await screen.findByText(
      "API indisponible"
    );

    await user.click(getRefreshButton());

    await screen.findByText(
      "API connectée"
    );

    expect(checkHealth).toHaveBeenCalledTimes(2);
  });

  it("gère une erreur pendant l'actualisation", async () => {
    const user = userEvent.setup();

    checkHealth
      .mockResolvedValueOnce({
        status: "UP",
      })
      .mockRejectedValueOnce(
        new ApiError("Timeout", {
          code: "TIMEOUT",
        })
      );

    renderHeader();

    await screen.findByText(
      "API connectée"
    );

    await user.click(getRefreshButton());

    await screen.findByText(
      "API indisponible"
    );

    expect(
      getRefreshButton()
    ).toBeEnabled();
  });

  it("crée un nouveau signal lors de chaque actualisation", async () => {
    const user = userEvent.setup();

    renderHeader();

    await screen.findByText(
      "API connectée"
    );

    const firstSignal =
      checkHealth.mock.calls[0][0].signal;

    await user.click(getRefreshButton());

    await waitFor(() => {
      expect(checkHealth).toHaveBeenCalledTimes(2);
    });

    await screen.findByText(
      "API connectée"
    );

    const secondSignal =
      checkHealth.mock.calls[1][0].signal;

    expect(firstSignal).not.toBe(secondSignal);

    expect(firstSignal.aborted).toBe(true);

    expect(secondSignal.aborted).toBe(false);
  });
});

describe("Header - annulation et nettoyage", () => {
  it("annule le signal lors du démontage", () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    const view = renderHeader();

    const { signal } =
      checkHealth.mock.calls[0][0];

    expect(signal.aborted).toBe(false);

    view.unmount();

    expect(signal.aborted).toBe(true);
  });

  it("ignore une réponse reçue après le démontage", async () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    const view = renderHeader();

    const { signal } =
      checkHealth.mock.calls[0][0];

    view.unmount();

    await act(async () => {
      deferred.resolve({
        status: "UP",
      });
    });

    expect(signal.aborted).toBe(true);

    expect(
      screen.queryByRole("status")
    ).not.toBeInTheDocument();
  });

  it("gère un rejet lié à l'annulation après démontage", async () => {
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    const view = renderHeader();

    const { signal } =
      checkHealth.mock.calls[0][0];

    view.unmount();

    await act(async () => {
      deferred.reject(
        new ApiError("Requête annulée", {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        })
      );
    });

    expect(signal.aborted).toBe(true);

    expect(
      screen.queryByRole("status")
    ).not.toBeInTheDocument();
  });
});

describe("Header - menu mobile", () => {
  it("appelle onMenuClick lors du clic sur le bouton menu", async () => {
    const user = userEvent.setup();

    const { onMenuClick } = renderHeader();

    await screen.findByText(
      "API connectée"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Ouvrir le menu",
      })
    );

    expect(onMenuClick).toHaveBeenCalledTimes(1);
  });

  it("n'appelle pas onMenuClick lors d'une actualisation", async () => {
    const user = userEvent.setup();

    const { onMenuClick } = renderHeader();

    await screen.findByText(
      "API connectée"
    );

    await user.click(getRefreshButton());

    await screen.findByText(
      "API connectée"
    );

    expect(onMenuClick).not.toHaveBeenCalled();
  });

  it("permet d'ouvrir le menu pendant la vérification du backend", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();

    checkHealth.mockReturnValueOnce(
      deferred.promise
    );

    const { onMenuClick } = renderHeader();

    await user.click(
      screen.getByRole("button", {
        name: "Ouvrir le menu",
      })
    );

    expect(onMenuClick).toHaveBeenCalledTimes(1);

    expect(getStatus()).toHaveClass(
      "status-loading"
    );
  });
});
describe("Header - annulation pendant une vérification active", () => {
  it("quitte le chargement après une annulation active", async () => {
    checkHealth.mockRejectedValueOnce(
      new ApiError("Requête annulée.", {
        code: "REQUEST_CANCELLED",
        cancelled: true,
      })
    );

    renderHeader();

    expect(
      await screen.findByText("API indisponible")
    ).toBeInTheDocument();

    expect(getStatus()).toHaveClass("status-down");

    expect(
      checkHealth.mock.calls[0][0].signal.aborted
    ).toBe(false);
  });

  it("réactive le bouton après une annulation active", async () => {
    checkHealth.mockRejectedValueOnce(
      new ApiError("Requête annulée.", {
        code: "REQUEST_CANCELLED",
        cancelled: true,
      })
    );

    renderHeader();

    await screen.findByText("API indisponible");

    expect(getRefreshButton()).toBeEnabled();
  });

  it("permet de récupérer la connexion après une annulation", async () => {
    const user = userEvent.setup();

    checkHealth
      .mockRejectedValueOnce(
        new ApiError("Requête annulée.", {
          code: "REQUEST_CANCELLED",
          cancelled: true,
        })
      )
      .mockResolvedValueOnce({
        status: "UP",
      });

    renderHeader();

    await screen.findByText("API indisponible");

    await user.click(getRefreshButton());

    expect(
      await screen.findByText("API connectée")
    ).toBeInTheDocument();

    expect(getStatus()).toHaveClass("status-up");

    expect(checkHealth).toHaveBeenCalledTimes(2);

    expect(getRefreshButton()).toBeEnabled();
  });
});