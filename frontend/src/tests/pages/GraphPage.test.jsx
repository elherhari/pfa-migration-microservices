import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import GraphPage from "../../pages/GraphPage";

import { useGraph } from "../../hooks/useGraph";

import {
  buildGraphElements,
  getGraphSummary,
} from "../../utils/graphUtils";

import {
  createGraphFixture,
} from "../fixtures/graphFixtures";

import {
  createClusteringResult,
  createEmptyClustering,
} from "../fixtures/clusteringFixtures";

vi.mock("../../hooks/useGraph", () => ({
  useGraph: vi.fn(),
}));

vi.mock("../../components/graph/GraphCanvas", () => ({
  default: function MockGraphCanvas({
    elements,
    onSelect,
  }) {
    const cluster = elements.find(
      item => item.classes === "cluster"
    );

    return (
      <div>
        <div
          role="img"
          aria-label="Graphe interactif simulé"
        />

        {cluster && (
          <button
            type="button"
            onClick={() => onSelect(cluster.data.id)}
          >
            Choisir un cluster
          </button>
        )}
      </div>
    );
  },
}));

function createData(clustering = createClusteringResult()) {
  const graph = createGraphFixture(clustering);

  return {
    graph,
    clustering,
    elements: buildGraphElements(graph, clustering),
    summary: getGraphSummary(graph, clustering),
  };
}

function renderPage(projectId) {
  return render(
    <MemoryRouter
      initialEntries={[`/projects/${projectId}/graph`]}
    >
      <Routes>
        <Route
          path="/projects/:projectId/graph"
          element={<GraphPage />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("GraphPage", () => {
  let data;
  let projectId;
  let reload;

  beforeEach(() => {
    vi.resetAllMocks();

    data = createData();
    projectId = data.graph.projectId;
    reload = vi.fn();

    useGraph.mockReturnValue({
      data,
      loading: false,
      error: null,
      reload,
    });
  });

  it("affiche la page du graphe", () => {
    renderPage(projectId);

    expect(screen.getByRole("heading", {
      name: "Graphe de dépendances",
    })).toBeInTheDocument();

    expect(screen.getByRole("img")).toBeInTheDocument();

    expect(useGraph).toHaveBeenCalledWith(projectId);
  });

  it("affiche les classes et les dépendances", () => {
    renderPage(projectId);

    expect(screen.getByRole("status")).toHaveTextContent(
      `${data.graph.nodeCount} classes sur ${data.graph.nodeCount}`
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      `${data.graph.edgeCount} dépendances sur ${data.graph.edgeCount}`
    );
  });

  it("affiche le chargement", () => {
    useGraph.mockReturnValue({
      data: null,
      loading: true,
      error: null,
      reload,
    });

    renderPage(projectId);

    expect(
      screen.getByText("Construction du graphe")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Actualiser" })
    ).toBeDisabled();
  });

  it("affiche une erreur et permet de réessayer", () => {
    useGraph.mockReturnValue({
      data: null,
      loading: false,
      error: "Erreur réseau",
      reload,
    });

    renderPage(projectId);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Erreur réseau"
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Réessayer" })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("permet d'actualiser les données", () => {
    renderPage(projectId);

    fireEvent.click(
      screen.getByRole("button", { name: "Actualiser" })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("gère un projet invalide", () => {
    renderPage("invalide");

    expect(
      screen.getByRole("link", {
        name: "Importer un projet",
      })
    ).toHaveAttribute("href", "/upload");
  });

  it("gère un graphe vide", () => {
    const empty = createData(createEmptyClustering());

    useGraph.mockReturnValue({
      data: empty,
      loading: false,
      error: null,
      reload,
    });

    renderPage(empty.graph.projectId);

    expect(
      screen.getByRole("heading", { name: "Graphe vide" })
    ).toBeInTheDocument();
  });

  it("filtre les classes par recherche", () => {
    renderPage(projectId);

    fireEvent.change(
      screen.getByLabelText("Rechercher une classe"),
      { target: { value: "zzzz-inexistant" } }
    );

    expect(
      screen.getByText(
        "Aucune classe ne correspond aux filtres."
      )
    ).toBeInTheDocument();
  });

  it("réinitialise les filtres", () => {
    renderPage(projectId);

    const search = screen.getByLabelText(
      "Rechercher une classe"
    );

    fireEvent.change(search, {
      target: { value: "zzzz-inexistant" },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(search).toHaveValue("");

    expect(
      screen.queryByText(
        "Aucune classe ne correspond aux filtres."
      )
    ).not.toBeInTheDocument();
  });

  it("filtre les classes par catégorie", () => {
    renderPage(projectId);

    fireEvent.change(
      screen.getByLabelText("Catégorie"),
      { target: { value: "CLUSTER_CORE" } }
    );

    const count = data.clustering.placements.filter(
      p => p.category === "CLUSTER_CORE"
    ).length;

    expect(screen.getByRole("status")).toHaveTextContent(
      `${count} classes sur ${data.graph.nodeCount}`
    );
  });

  it("filtre les classes par cluster", () => {
    renderPage(projectId);

    const cluster = data.clustering.clusters[0];

    fireEvent.change(
      screen.getByLabelText("Cluster d'appartenance"),
      { target: { value: cluster.id } }
    );

    const count =
      cluster.coreClasses.length +
      cluster.satellites.length;

    expect(screen.getByRole("status")).toHaveTextContent(
      `${count} classes sur ${data.graph.nodeCount}`
    );
  });

  it("filtre les arêtes par catégorie", () => {
    renderPage(projectId);

    fireEvent.change(
      screen.getByLabelText("Dépendances"),
      { target: { value: "external-edge" } }
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      `${data.summary.interClusterEdgeCount} dépendances`
    );
  });

  it("inspecte une classe", () => {
    renderPage(projectId);

    const node = data.elements.find(
      e => e.classes.includes("java-class")
    );

    fireEvent.change(
      screen.getByLabelText("Classe à inspecter"),
      { target: { value: node.data.id } }
    );

    expect(screen.getByText("Nom qualifié"))
      .toBeInTheDocument();

    expect(screen.getByText("Dépendances entrantes"))
      .toBeInTheDocument();
  });

  it("inspecte une dépendance", () => {
    renderPage(projectId);

    const edge = data.elements.find(
      e => e.group === "edges"
    );

    fireEvent.change(
      screen.getByLabelText("Dépendance à inspecter"),
      { target: { value: edge.data.id } }
    );

    expect(
      screen.getByRole("heading", {
        name: "Dépendance orientée",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Natures des dépendances",
      })
    ).toBeInTheDocument();
  });

  it("inspecte un cluster", () => {
    renderPage(projectId);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Choisir un cluster",
      })
    );

    expect(screen.getByText("Classes affectées"))
      .toBeInTheDocument();
  });

  it("ferme les détails", () => {
    renderPage(projectId);

    const node = data.elements.find(
      e => e.classes.includes("java-class")
    );

    fireEvent.change(
      screen.getByLabelText("Classe à inspecter"),
      { target: { value: node.data.id } }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Fermer les détails",
      })
    );

    expect(
      screen.queryByText("Nom qualifié")
    ).not.toBeInTheDocument();
  });

  it("propose la navigation vers la décomposition", () => {
    renderPage(projectId);

    expect(
      screen.getByRole("link", {
        name: "Retour à la décomposition",
      })
    ).toHaveAttribute(
      "href",
      `/projects/${projectId}/clustering`
    );
  });

  it("propose la navigation vers l'évaluation", () => {
    renderPage(projectId);

    expect(
      screen.getByRole("link", {
        name: "Continuer vers l'évaluation",
      })
    ).toHaveAttribute(
      "href",
      `/projects/${projectId}/metrics`
    );
  });
});