
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ClusterDependenciesPanel from "../../../components/clustering/ClusterDependenciesPanel";

import {
  createClusteringResult,
  createEmptyClustering,
  createLargeClustering,
} from "../../fixtures/clusteringFixtures";

import {
  formatWeight,
} from "../../../utils/clusteringUtils";

function renderPanel(
  clustering = createClusteringResult()
) {
  return {
    ...render(
      <ClusterDependenciesPanel
        clustering={clustering}
      />
    ),
    clustering,
  };
}

function getRows() {
  const table = screen.queryByRole("table");

  return table
    ? within(table).getAllByRole("row").slice(1)
    : [];
}

function getSearch() {
  return screen.getByRole("searchbox", {
    name: "Rechercher une dépendance",
  });
}

function getSource() {
  return screen.getByRole("combobox", {
    name: "Cluster source",
  });
}

function getTarget() {
  return screen.getByRole("combobox", {
    name: "Cluster cible",
  });
}

function getSort() {
  return screen.getByRole("combobox", {
    name: "Trier par",
  });
}

function getNext() {
  return screen.getByRole("button", {
    name: "Page suivante",
  });
}

function getPrevious() {
  return screen.getByRole("button", {
    name: "Page précédente",
  });
}

function expectRelation(row, dependency) {
  const badges = row.querySelectorAll(
    ".cluster-dependency-badge strong"
  );

  expect(badges).toHaveLength(2);
  expect(badges[0]).toHaveTextContent(
    dependency.from
  );
  expect(badges[1]).toHaveTextContent(
    dependency.to
  );

  const cells = within(row).getAllByRole("cell");

  expect(cells[1]).toHaveTextContent(
    String(dependency.edgeCount)
  );

  expect(cells[2]).toHaveTextContent(
    formatWeight(dependency.weight)
  );
}

describe("ClusterDependenciesPanel — structure", () => {
  it("affiche une section accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("region", {
        name: "Dépendances inter-clusters",
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Dépendances inter-clusters",
      })
    ).toBeInTheDocument();
  });

  it.each([
    "Relation",
    "Dépendances",
    "Poids",
    "Exemples",
  ])("affiche la colonne %s", (name) => {
    renderPanel();

    expect(
      screen.getByRole("columnheader", { name })
    ).toBeInTheDocument();
  });

  it("affiche les trois indicateurs", () => {
    renderPanel();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(3);
  });

  it("affiche le nombre de relations", () => {
    const { clustering } = renderPanel();

    const article = screen.getByRole("article", {
      name: "Relations orientées",
    });

    expect(
      article.querySelector("strong")
    ).toHaveTextContent(
      String(clustering.clusterDependencies.length)
    );
  });

  it("affiche le nombre total de dépendances", () => {
    const { clustering } = renderPanel();

    const total = clustering.clusterDependencies.reduce(
      (sum, dependency) =>
        sum + dependency.edgeCount,
      0
    );

    expect(
      screen.getByRole("article", {
        name: "Dépendances entre classes",
      }).querySelector("strong")
    ).toHaveTextContent(String(total));
  });

  it("affiche le poids total", () => {
    const { clustering } = renderPanel();

    const total = clustering.clusterDependencies.reduce(
      (sum, dependency) =>
        sum + dependency.weight,
      0
    );

    expect(
      screen.getByRole("article", {
        name: "Poids inter-clusters",
      }).querySelector("strong")
    ).toHaveTextContent(formatWeight(total));
  });

  it("affiche les relations initiales", () => {
    const { clustering } = renderPanel();

    expect(getRows()).toHaveLength(
      clustering.clusterDependencies.length
    );
  });

  it("affiche les exemples", () => {
    const { clustering } = renderPanel();

    const examples =
      clustering.clusterDependencies.flatMap(
        (dependency) => dependency.examples
      );

    for (const example of examples) {
      expect(
        screen.getAllByText(example).length
      ).toBeGreaterThan(0);
    }
  });

  it("affiche les valeurs initiales des filtres", () => {
    renderPanel();

    expect(getSearch()).toHaveValue("");
    expect(getSource()).toHaveValue("ALL");
    expect(getTarget()).toHaveValue("ALL");
    expect(getSort()).toHaveValue("WEIGHT_DESC");
  });

  it("affiche les options de source et cible", () => {
    const { clustering } = renderPanel();

    expect(
      within(getSource()).getAllByRole("option")
    ).toHaveLength(clustering.clusters.length + 1);

    expect(
      within(getTarget()).getAllByRole("option")
    ).toHaveLength(clustering.clusters.length + 1);
  });

  it("affiche la notice d'interprétation", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Interprétation des dépendances",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/ni un nombre d'appels réseau/i)
    ).toBeInTheDocument();
  });
});

describe("ClusterDependenciesPanel — tri", () => {
  const sorts = [
    [
      "WEIGHT_DESC",
      (a, b) => b.weight - a.weight,
    ],
    [
      "WEIGHT_ASC",
      (a, b) => a.weight - b.weight,
    ],
    [
      "EDGE_COUNT_DESC",
      (a, b) => b.edgeCount - a.edgeCount,
    ],
    [
      "SOURCE_ASC",
      (a, b) => a.from.localeCompare(b.from),
    ],
  ];

  it.each(sorts)(
    "applique le tri %s",
    async (sort, comparator) => {
      const user = userEvent.setup();

      const { clustering } = renderPanel();

      await user.selectOptions(getSort(), sort);

      const expected = [
        ...clustering.clusterDependencies,
      ].sort(
        (a, b) =>
          comparator(a, b) ||
          a.from.localeCompare(b.from) ||
          a.to.localeCompare(b.to)
      );

      getRows().forEach((row, index) => {
        expectRelation(row, expected[index]);
      });
    }
  );

  it("trie les poids identiques de façon déterministe", () => {
    const clustering = createClusteringResult();

    const dependencies =
      clustering.clusterDependencies.map(
        (dependency) => ({
          ...dependency,
          weight: 5,
        })
      ).reverse();

    renderPanel({
      ...clustering,
      clusterDependencies: dependencies,
    });

    const expected = [...dependencies].sort(
      (a, b) =>
        a.from.localeCompare(b.from) ||
        a.to.localeCompare(b.to)
    );

    getRows().forEach((row, index) => {
      expectRelation(row, expected[index]);
    });
  });
});

describe("ClusterDependenciesPanel — filtres", () => {
  it.each(["C1", "C2"])(
    "filtre par source %s",
    async (clusterId) => {
      const user = userEvent.setup();

      const { clustering } = renderPanel();

      await user.selectOptions(
        getSource(),
        clusterId
      );

      const expected =
        clustering.clusterDependencies.filter(
          (dependency) =>
            dependency.from === clusterId
        );

      expect(getRows()).toHaveLength(
        expected.length
      );

      getRows().forEach((row, index) => {
        expectRelation(row, expected[index]);
      });
    }
  );

  it.each(["C1", "C2"])(
    "filtre par cible %s",
    async (clusterId) => {
      const user = userEvent.setup();

      const { clustering } = renderPanel();

      await user.selectOptions(
        getTarget(),
        clusterId
      );

      const expected =
        clustering.clusterDependencies.filter(
          (dependency) =>
            dependency.to === clusterId
        );

      expect(getRows()).toHaveLength(
        expected.length
      );

      getRows().forEach((row, index) => {
        expectRelation(row, expected[index]);
      });
    }
  );

  it("combine source et cible", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.selectOptions(getSource(), "C1");
    await user.selectOptions(getTarget(), "C2");

    expect(getRows()).toHaveLength(1);

    expectRelation(
      getRows()[0],
      clustering.clusterDependencies.find(
        (dependency) =>
          dependency.from === "C1" &&
          dependency.to === "C2"
      )
    );
  });

  it("ne retourne aucune relation vers le même cluster", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.selectOptions(getSource(), "C1");
    await user.selectOptions(getTarget(), "C1");

    expect(getRows()).toHaveLength(0);

    expect(
      screen.getByRole("heading", {
        name: "Aucun résultat trouvé",
      })
    ).toBeInTheDocument();
  });

  it("recherche un identifiant de cluster", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(getSearch(), "C1");

    expect(getRows()).toHaveLength(2);
  });

  it("recherche un nom de cluster", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.type(
      getSearch(),
      clustering.clusters[0].suggestedName
    );

    expect(getRows()).toHaveLength(2);
  });

  it("ignore la casse", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(getSearch(), "c1");

    expect(getRows()).toHaveLength(2);
  });

  it("recherche dans les exemples", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const example =
      clustering.clusterDependencies[0].examples[0];

    await user.type(getSearch(), example);

    expect(getRows().length).toBeGreaterThan(0);
  });

  it("gère une recherche sans résultat", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(
      getSearch(),
      "InexistantXYZ123"
    );

    expect(getRows()).toHaveLength(0);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("0 résultats");
  });

  it("réinitialise tous les filtres", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.selectOptions(getSource(), "C1");
    await user.selectOptions(getTarget(), "C2");
    await user.selectOptions(getSort(), "WEIGHT_ASC");
    await user.type(getSearch(), "C1");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getSource()).toHaveValue("ALL");
    expect(getTarget()).toHaveValue("ALL");
    expect(getSort()).toHaveValue("WEIGHT_DESC");
    expect(getRows()).toHaveLength(2);
  });

  it("réinitialise depuis un état vide", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(getSearch(), "InexistantXYZ");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(getRows()).toHaveLength(2);
  });
});

describe("ClusterDependenciesPanel — pagination", () => {
  it("limite la première page à huit relations", () => {
    renderPanel(createLargeClustering());

    expect(getRows()).toHaveLength(8);
    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeEnabled();
  });

  it("affiche la deuxième page", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());

    expect(getRows()).toHaveLength(1);
    expect(getNext()).toBeDisabled();

    expect(
      screen.getByText("Page 2 / 2")
    ).toBeInTheDocument();
  });

  it("revient à la première page", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());
    await user.click(getPrevious());

    expect(getRows()).toHaveLength(8);
  });

  it("réinitialise la page après filtrage", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());
    await user.selectOptions(getSource(), "C1");

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();
  });

  it("réinitialise la page après changement du tri", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());
    await user.selectOptions(getSort(), "WEIGHT_ASC");

    expect(
      screen.getByText("Page 1 / 2")
    ).toBeInTheDocument();
  });

  it("ajuste la page après réduction des données", async () => {
    const user = userEvent.setup();

    const { rerender } = renderPanel(
      createLargeClustering()
    );

    await user.click(getNext());

    rerender(
      <ClusterDependenciesPanel
        clustering={createClusteringResult()}
      />
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();
  });
});

describe("ClusterDependenciesPanel — robustesse", () => {
  it("gère une décomposition vide", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.getByRole("heading", {
        name: "Aucune dépendance inter-clusters",
      })
    ).toBeInTheDocument();

    expect(getRows()).toHaveLength(0);
  });

  it("masque la pagination sans dépendance", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.queryByRole("button", {
        name: "Page suivante",
      })
    ).not.toBeInTheDocument();
  });

  it("gère une relation sans exemple", () => {
    const clustering = createClusteringResult();

    renderPanel({
      ...clustering,
      clusterDependencies: [
        {
          ...clustering.clusterDependencies[0],
          examples: [],
        },
      ],
    });

    expect(
      screen.getByText("Aucun exemple disponible")
    ).toBeInTheDocument();
  });

  it("réinitialise une source devenue inexistante", async () => {
    const user = userEvent.setup();

    const { rerender } = renderPanel();

    await user.selectOptions(getSource(), "C1");

    rerender(
      <ClusterDependenciesPanel
        clustering={createEmptyClustering()}
      />
    );

    expect(getSource()).toHaveValue("ALL");
  });

  it("réinitialise une cible devenue inexistante", async () => {
    const user = userEvent.setup();

    const { rerender } = renderPanel();

    await user.selectOptions(getTarget(), "C2");

    rerender(
      <ClusterDependenciesPanel
        clustering={createEmptyClustering()}
      />
    );

    expect(getTarget()).toHaveValue("ALL");
  });

  it("ne modifie pas les données après un tri", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    const snapshot = JSON.stringify(clustering);

    renderPanel(clustering);

    await user.selectOptions(getSort(), "WEIGHT_ASC");

    expect(JSON.stringify(clustering)).toBe(snapshot);
  });

  it("masque les icônes décoratives", () => {
    const { container } = renderPanel();

    for (const icon of container.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("génère des identifiants de champs uniques", () => {
    const clustering = createClusteringResult();

    render(
      <>
        <ClusterDependenciesPanel clustering={clustering} />
        <ClusterDependenciesPanel clustering={clustering} />
      </>
    );

    const fields = [
      ...screen.getAllByRole("searchbox"),
      ...screen.getAllByRole("combobox"),
    ];

    expect(
      new Set(fields.map((field) => field.id)).size
    ).toBe(fields.length);
  });
});
