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
  within,
} from "@testing-library/react";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import userEvent from "@testing-library/user-event";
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

function openAdvancedFilters() {
  const button = screen.getByRole("button", { name: /Filtres et inspection avancés/ });
  if (button.getAttribute("aria-expanded") === "false") fireEvent.click(button);
  return button;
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
    openAdvancedFilters();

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
    openAdvancedFilters();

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
    openAdvancedFilters();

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
    openAdvancedFilters();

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

  it("conserve toutes les statistiques, mais replie les complémentaires", async () => {
    const user = userEvent.setup();
    renderPage(projectId);
    const main = screen.getByLabelText("Statistiques du graphe");
    expect(main).toBeVisible();
    expect(within(main).getByText("Classes").parentElement).toHaveTextContent(String(data.summary.nodeCount));
    expect(within(main).getByText("Dépendances").parentElement).toHaveTextContent(String(data.summary.edgeCount));
    expect(within(main).getByText("Clusters").parentElement).toHaveTextContent(String(data.summary.clusterCount));
    const extra = screen.getByLabelText("Statistiques complémentaires du graphe");
    const button = screen.getByRole("button", { name: "Statistiques complémentaires" });
    expect(extra).not.toBeVisible();
    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(extra).toBeVisible();
    expect(within(extra).getByText("Groupes cycliques").parentElement).toHaveTextContent(String(data.summary.cyclicGroupCount));
    expect(within(extra).getByText("Classes isolées").parentElement).toHaveTextContent(String(data.summary.isolatedCount));
    expect(within(extra).getByText("Composantes").parentElement).toHaveTextContent(String(data.summary.connectedComponentCount));
    await user.keyboard("{Enter}");
    expect(extra).not.toBeVisible();
  });

  it("replie les contrôles avancés par défaut, sans masquer les principaux", async () => {
    const user = userEvent.setup();
    renderPage(projectId);
    const button = screen.getByRole("button", { name: /Filtres et inspection avancés/ });
    expect(screen.getByLabelText("Catégorie")).not.toBeVisible();
    expect(screen.getByLabelText("Classe à inspecter")).not.toBeVisible();
    expect(screen.getByLabelText("Dépendance à inspecter")).not.toBeVisible();
    expect(screen.getByRole("searchbox", { name: "Rechercher une classe" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Cluster d'appartenance" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Dépendances" })).toBeVisible();
    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Classe à inspecter" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Dépendance à inspecter" })).toBeVisible();
  });

  it("maintient le filtre de catégorie quand les contrôles sont repliés", async () => {
    const user = userEvent.setup();
    renderPage(projectId);
    const button = openAdvancedFilters();
    const category = screen.getByRole("combobox", { name: "Catégorie" });
    await user.selectOptions(category, "CLUSTER_CORE");
    const expected = data.clustering.placements.filter(p => p.category === "CLUSTER_CORE").length;
    await user.click(button);
    expect(button).toHaveTextContent("Filtre actif");
    expect(category).not.toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(`${expected} classes sur ${data.graph.nodeCount}`);
    await user.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));
    expect(button).not.toHaveTextContent("Filtre actif");
    expect(screen.getByRole("status")).toHaveTextContent(`${data.graph.nodeCount} classes sur ${data.graph.nodeCount}`);
    await user.click(button);
    expect(category).toHaveValue("");
  });

  it("agrandit la zone sans sélection et conserve le graphe pendant l'inspection", async () => {
    const user = userEvent.setup();
    renderPage(projectId);
    const graph = screen.getByRole("img");
    const content = graph.closest(".ms-graph-content");
    expect(content).not.toHaveClass("ms-graph-content--selected");
    expect(screen.queryByRole("heading", { name: "Détails de la sélection" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Choisir un cluster" }));
    expect(content).toHaveClass("ms-graph-content--selected");
    expect(screen.getByRole("heading", { name: "Détails de la sélection" })).toBeVisible();
    expect(screen.getByRole("img")).toBe(graph);
    await user.click(screen.getByRole("button", { name: "Fermer les détails" }));
    expect(content).not.toHaveClass("ms-graph-content--selected");
    expect(screen.queryByRole("heading", { name: "Détails de la sélection" })).not.toBeInTheDocument();
    expect(screen.getByRole("img")).toBe(graph);
    expect(screen.getByRole("searchbox", { name: "Rechercher une classe" })).toHaveFocus();
  });

  it("ferme la sélection si un filtre la rend invisible", async () => {
    const user = userEvent.setup();
    renderPage(projectId);
    const button = openAdvancedFilters();
    const node = data.elements.find(e => e.classes.includes("java-class"));
    await user.selectOptions(screen.getByRole("combobox", { name: "Classe à inspecter" }), node.data.id);
    await user.click(button);
    expect(screen.getByRole("heading", { name: "Détails de la sélection" })).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzz-inexistant" } });
    expect(screen.queryByRole("heading", { name: "Détails de la sélection" })).not.toBeInTheDocument();
    expect(screen.getByText("Aucune classe ne correspond aux filtres.")).toBeVisible();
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