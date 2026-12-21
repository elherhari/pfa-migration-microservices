
import { describe, it, expect, vi } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ClusterDetails from "../../../components/clustering/ClusterDetails";

import {
  createClusteringResult,
  createEmptyClustering,
  createSingleClusterClustering,
  createLargeClustering,
} from "../../fixtures/clusteringFixtures";

import {
  getClusterColor,
  getClusterPlacements,
  getSharedPlacementsForCluster,
} from "../../../utils/clusteringUtils";

function renderDetails(
  clustering = createClusteringResult(),
  selectedClusterId = "C1",
  onClose = vi.fn()
) {
  return {
    ...render(
      <ClusterDetails
        clustering={clustering}
        selectedClusterId={selectedClusterId}
        onClose={onClose}
      />
    ),
    clustering,
    onClose,
  };
}

function getDetails(container) {
  return container.querySelector(".cluster-details");
}

function getCloseButton() {
  return screen.getByRole("button", {
    name: /fermer/i,
  });
}

function getClassTables(container) {
  return Array.from(
    container.querySelectorAll(
      ".cluster-class-table-panel"
    )
  );
}

describe("ClusterDetails — sélection", () => {
  it("affiche un cluster sélectionné", () => {
    const { container } = renderDetails();

    expect(getDetails(container)).toBeInTheDocument();
  });

  it("affiche le nom du cluster C1", () => {
    renderDetails();

    expect(
      screen.getAllByText(/Utilisateur/)
        .length
    ).toBeGreaterThan(0);
  });

  it("affiche le nom du cluster C2", () => {
    const clustering = createClusteringResult();

    renderDetails(clustering, "C2");

    expect(
      screen.getAllByText(/Commande/)
        .length
    ).toBeGreaterThan(0);
  });

  it("affiche le titre d'exploration", () => {
    renderDetails();

    expect(
      screen.getByText(
        "Exploration du microservice candidat"
      )
    ).toBeInTheDocument();
  });

  it("affiche les dépendances inter-clusters", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", {
        name: "Dépendances inter-clusters",
      })
    ).toBeInTheDocument();
  });

  it("affiche le bouton de fermeture", () => {
    renderDetails();

    expect(getCloseButton()).toBeEnabled();
  });

  it("appelle onClose lors de la fermeture", async () => {
    const user = userEvent.setup();

    const { onClose } = renderDetails();

    await user.click(getCloseButton());

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ne déclenche pas onClose au montage", () => {
    const { onClose } = renderDetails();

    expect(onClose).not.toHaveBeenCalled();
  });

  it("permet plusieurs demandes de fermeture", async () => {
    const user = userEvent.setup();

    const { onClose } = renderDetails();

    await user.click(getCloseButton());
    await user.click(getCloseButton());

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("ClusterDetails — absence de sélection", () => {
  it.each([
    null,
    "",
    "C999",
    "UNKNOWN",
  ])(
    "affiche un état vide pour %s",
    (selectedClusterId) => {
      renderDetails(
        createClusteringResult(),
        selectedClusterId
      );

      expect(
        screen.getByText("Aucun cluster sélectionné")
      ).toBeInTheDocument();
    }
  );

  it("gère une sélection non fournie", () => {
    render(
      <ClusterDetails
        clustering={createClusteringResult()}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByText("Aucun cluster sélectionné")
    ).toBeInTheDocument();
  });

  it("gère une décomposition vide", () => {
    renderDetails(createEmptyClustering(), null);

    expect(
      screen.getByText("Aucun cluster sélectionné")
    ).toBeInTheDocument();
  });

  it("gère un identifiant dans une décomposition vide", () => {
    renderDetails(createEmptyClustering(), "C1");

    expect(
      screen.getByText("Aucun cluster sélectionné")
    ).toBeInTheDocument();
  });

  it("ne rend aucun tableau sans sélection", () => {
    renderDetails(createClusteringResult(), null);

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("ne rend aucun bouton de fermeture sans sélection", () => {
    renderDetails(createClusteringResult(), null);

    expect(
      screen.queryByRole("button", {
        name: /fermer/i,
      })
    ).not.toBeInTheDocument();
  });
});

describe("ClusterDetails — classes affectées", () => {
  it.each(["C1", "C2"])(
    "affiche toutes les classes affectées à %s",
    (clusterId) => {
      const clustering = createClusteringResult();

      const expected = getClusterPlacements(
        clustering.placements,
        clusterId
      );

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      const tables = getClassTables(container);

      expect(tables.length).toBeGreaterThan(0);

      const assignedTable = tables[0];

      for (const placement of expected) {
        expect(
          within(assignedTable).getByText(
            placement.id
          )
        ).toBeInTheDocument();
      }
    }
  );

  it.each(["C1", "C2"])(
    "exclut les classes métier des autres clusters de %s",
    (clusterId) => {
      const clustering = createClusteringResult();

      const excluded = clustering.placements.filter(
        (placement) =>
          placement.category === "CLUSTER_CORE" &&
          placement.clusterId !== clusterId
      );

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      const assignedTable =
        getClassTables(container)[0];

      for (const placement of excluded) {
        expect(
          within(assignedTable).queryByText(
            placement.id
          )
        ).not.toBeInTheDocument();
      }
    }
  );

  it("affiche les classes satellites affectées", () => {
    const clustering = createClusteringResult();

    const satellites = clustering.placements.filter(
      (placement) =>
        placement.category === "CLUSTER_SATELLITE" &&
        placement.clusterId === "C1"
    );

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    expect(satellites.length).toBeGreaterThan(0);

    for (const placement of satellites) {
      expect(
        within(assignedTable).getByText(
          placement.id
        )
      ).toBeInTheDocument();
    }
  });

  it("exclut les classes transversales du tableau affecté", () => {
    const clustering = createClusteringResult();

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    for (const placement of clustering.transversalClasses) {
      expect(
        within(assignedTable).queryByText(
          placement.id
        )
      ).not.toBeInTheDocument();
    }
  });

  it("exclut les classes orphelines du tableau affecté", () => {
    const clustering = createClusteringResult();

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    for (const placement of clustering.orphanClasses) {
      expect(
        within(assignedTable).queryByText(
          placement.id
        )
      ).not.toBeInTheDocument();
    }
  });

  it("exclut les points d'entrée du tableau affecté", () => {
    const clustering = createClusteringResult();

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    for (const placement of clustering.entryPoints) {
      expect(
        within(assignedTable).queryByText(
          placement.id
        )
      ).not.toBeInTheDocument();
    }
  });

  it("permet la recherche dans les classes affectées", async () => {
    const user = userEvent.setup();

    const { container } = renderDetails();

    const assignedTable =
      getClassTables(container)[0];

    await user.type(
      within(assignedTable).getByRole("searchbox"),
      "UserController"
    );

    expect(
      within(assignedTable).getByRole("status")
    ).toHaveTextContent("1 résultat");
  });

  it("affiche un état sans résultat après recherche", async () => {
    const user = userEvent.setup();

    const { container } = renderDetails();

    const assignedTable =
      getClassTables(container)[0];

    await user.type(
      within(assignedTable).getByRole("searchbox"),
      "InexistantXYZ"
    );

    expect(
      within(assignedTable).getByText(
        "Aucun résultat trouvé"
      )
    ).toBeInTheDocument();
  });
});

describe("ClusterDetails — classes partagées", () => {
  it.each(["C1", "C2"])(
    "affiche les classes partagées associées à %s",
    (clusterId) => {
      const clustering = createClusteringResult();

      const expected = getSharedPlacementsForCluster(
        clustering.placements,
        clusterId
      );

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      const tables = getClassTables(container);

      expect(tables).toHaveLength(2);

      const sharedTable = tables[1];

      for (const placement of expected) {
        expect(
          within(sharedTable).getByText(
            placement.id
          )
        ).toBeInTheDocument();
      }
    }
  );

  it("sépare les classes partagées des classes affectées", () => {
    const clustering = createClusteringResult();

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    for (const placement of clustering.sharedClasses) {
      expect(
        within(assignedTable).queryByText(
          placement.id
        )
      ).not.toBeInTheDocument();
    }
  });

  it("ne mélange pas les classes métier et partagées", () => {
    const clustering = createClusteringResult();

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const sharedTable =
      getClassTables(container)[1];

    const assigned = getClusterPlacements(
      clustering.placements,
      "C1"
    );

    for (const placement of assigned) {
      expect(
        within(sharedTable).queryByText(
          placement.id
        )
      ).not.toBeInTheDocument();
    }
  });

  it("conserve des recherches indépendantes", async () => {
    const user = userEvent.setup();

    const { container } = renderDetails();

    const [assignedTable, sharedTable] =
      getClassTables(container);

    await user.type(
      within(assignedTable).getByRole("searchbox"),
      "UserController"
    );

    expect(
      within(sharedTable).getByRole("searchbox")
    ).toHaveValue("");

    expect(
      within(sharedTable).getByRole("table")
    ).toBeInTheDocument();
  });
});

describe("ClusterDetails — groupes cycliques", () => {
  it("affiche la section des groupes cycliques", () => {
    renderDetails();

    expect(
      screen.getByRole("region", {
        name: "Groupes cycliques du cluster",
      })
    ).toBeInTheDocument();
  });

  it("affiche l'absence de cycle pour C1", () => {
    renderDetails(createClusteringResult(), "C1");

    expect(
      screen.getByRole("heading", {
        name: "Aucun groupe cyclique",
      })
    ).toBeInTheDocument();
  });

  it("affiche le groupe cyclique de C2", () => {
    renderDetails(createClusteringResult(), "C2");

    expect(
      screen.getByRole("article", {
        name: "Groupe cyclique 1",
      })
    ).toBeInTheDocument();
  });

  it("affiche les membres du groupe cyclique", () => {
    const clustering = createClusteringResult();

    const cluster = clustering.clusters.find(
      (item) => item.id === "C2"
    );

    renderDetails(clustering, "C2");

    const group = screen.getByRole("article", {
      name: "Groupe cyclique 1",
    });

    for (const id of cluster.cyclicGroups[0]) {
      expect(
        within(group).getByText(id)
      ).toBeInTheDocument();
    }
  });

  it("affiche la notice de conservation des cycles", () => {
    renderDetails(createClusteringResult(), "C2");

    expect(
      screen.getByRole("heading", {
        name: "Conservation des cycles",
      })
    ).toBeInTheDocument();
  });
});

describe("ClusterDetails — dépendances", () => {
  it.each(["C1", "C2"])(
    "affiche les informations entrantes et sortantes de %s",
    (clusterId) => {
      renderDetails(
        createClusteringResult(),
        clusterId
      );

      expect(
        screen.getAllByText(/entrantes/i).length
      ).toBeGreaterThan(0);

      expect(
        screen.getAllByText(/sortantes/i).length
      ).toBeGreaterThan(0);
    }
  );

  it("gère un cluster sans dépendances inter-clusters", () => {
    const clustering = createSingleClusterClustering();

    const clusterId = clustering.clusters[0].id;

    renderDetails(clustering, clusterId);

    expect(
      screen.getByRole("heading", {
        name: "Dépendances inter-clusters",
      })
    ).toBeInTheDocument();
  });

  it("gère uniquement des dépendances entrantes", () => {
    const clustering = createClusteringResult();

    clustering.clusterDependencies =
      clustering.clusterDependencies.filter(
        (dependency) => dependency.to === "C1"
      );

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    expect(getDetails(container)).toBeInTheDocument();
  });

  it("gère uniquement des dépendances sortantes", () => {
    const clustering = createClusteringResult();

    clustering.clusterDependencies =
      clustering.clusterDependencies.filter(
        (dependency) => dependency.from === "C1"
      );

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    expect(getDetails(container)).toBeInTheDocument();
  });
});

describe("ClusterDetails — changement de sélection", () => {
  it("actualise le cluster sélectionné", () => {
    const {
      rerender,
      clustering,
      onClose,
    } = renderDetails();

    rerender(
      <ClusterDetails
        clustering={clustering}
        selectedClusterId="C2"
        onClose={onClose}
      />
    );

    expect(
      screen.getByRole("article", {
        name: "Groupe cyclique 1",
      })
    ).toBeInTheDocument();
  });

  it("actualise les classes affectées", () => {
    const {
      container,
      rerender,
      clustering,
      onClose,
    } = renderDetails();

    rerender(
      <ClusterDetails
        clustering={clustering}
        selectedClusterId="C2"
        onClose={onClose}
      />
    );

    const assignedTable =
      getClassTables(container)[0];

    const expected = getClusterPlacements(
      clustering.placements,
      "C2"
    );

    for (const placement of expected) {
      expect(
        within(assignedTable).getByText(
          placement.id
        )
      ).toBeInTheDocument();
    }

    expect(
      within(assignedTable).queryByText(
        "UserController"
      )
    ).not.toBeInTheDocument();
  });

  it("gère la désélection du cluster", () => {
    const {
      rerender,
      clustering,
      onClose,
    } = renderDetails();

    rerender(
      <ClusterDetails
        clustering={clustering}
        selectedClusterId={null}
        onClose={onClose}
      />
    );

    expect(
      screen.getByText("Aucun cluster sélectionné")
    ).toBeInTheDocument();
  });

  it("gère une nouvelle sélection après un état vide", () => {
    const {
      rerender,
      clustering,
      onClose,
    } = renderDetails(
      createClusteringResult(),
      null
    );

    rerender(
      <ClusterDetails
        clustering={clustering}
        selectedClusterId="C1"
        onClose={onClose}
      />
    );

    expect(getCloseButton()).toBeInTheDocument();

    expect(
      screen.queryByText("Aucun cluster sélectionné")
    ).not.toBeInTheDocument();
  });

  it("gère la disparition du cluster sélectionné", () => {
    const { rerender, onClose } = renderDetails();

    rerender(
      <ClusterDetails
        clustering={createEmptyClustering()}
        selectedClusterId="C1"
        onClose={onClose}
      />
    );

    expect(
      screen.getByText("Aucun cluster sélectionné")
    ).toBeInTheDocument();
  });

  it("actualise le nom du cluster", () => {
    const {
      rerender,
      clustering,
      onClose,
    } = renderDetails();

    const updated = {
      ...clustering,
      clusters: clustering.clusters.map(
        (cluster) =>
          cluster.id === "C1"
            ? {
                ...cluster,
                suggestedName: "Nouveau microservice",
              }
            : cluster
      ),
    };

    rerender(
      <ClusterDetails
        clustering={updated}
        selectedClusterId="C1"
        onClose={onClose}
      />
    );

    expect(
      screen.getAllByText(/Nouveau microservice/)
        .length
    ).toBeGreaterThan(0);
  });
});

describe("ClusterDetails — décomposition de grande taille", () => {
  it.each(["C1", "C2", "C3", "C4"])(
    "affiche le cluster %s",
    (clusterId) => {
      const clustering = createLargeClustering();

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      expect(getDetails(container)).toBeInTheDocument();

      expect(getCloseButton()).toBeEnabled();
    }
  );

  it.each(["C1", "C2", "C3", "C4"])(
    "applique la couleur du cluster %s",
    (clusterId) => {
      const clustering = createLargeClustering();

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      const expected = getClusterColor(clusterId);

      expect(
        getDetails(container).style.getPropertyValue(
          "--cluster-color"
        )
      ).toBe(expected.color);
    }
  );

  it.each(["C1", "C2", "C3", "C4"])(
    "affiche les classes de %s avec pagination",
    (clusterId) => {
      const clustering = createLargeClustering();

      const expected = getClusterPlacements(
        clustering.placements,
        clusterId
      );

      const { container } = renderDetails(
        clustering,
        clusterId
      );

      const assignedTable =
        getClassTables(container)[0];

      const rows = within(assignedTable)
        .getAllByRole("row")
        .slice(1);

      expect(rows).toHaveLength(
        Math.min(8, expected.length)
      );
    }
  );
});

describe("ClusterDetails — robustesse et accessibilité", () => {
  it("ne modifie pas la décomposition reçue", () => {
    const clustering = createClusteringResult();

    const snapshot = JSON.stringify(clustering);

    renderDetails(clustering, "C1");

    expect(JSON.stringify(clustering)).toBe(snapshot);
  });

  it("ne modifie pas les données après une recherche", async () => {
    const user = userEvent.setup();

    const clustering = createClusteringResult();

    const snapshot = JSON.stringify(clustering);

    const { container } = renderDetails(
      clustering,
      "C1"
    );

    const assignedTable =
      getClassTables(container)[0];

    await user.type(
      within(assignedTable).getByRole("searchbox"),
      "User"
    );

    expect(JSON.stringify(clustering)).toBe(snapshot);
  });

  it("gère un nom de cluster très long", () => {
    const clustering = createClusteringResult();

    const longName = "VeryLongMicroservice".repeat(20);

    clustering.clusters[0].suggestedName = longName;

    renderDetails(clustering, "C1");

    expect(
      screen.getAllByText(
        (content) => content.includes(longName)
      ).length
    ).toBeGreaterThan(0);
  });

  it("permet la fermeture au clavier", async () => {
    const user = userEvent.setup();

    const { onClose } = renderDetails();

    getCloseButton().focus();

    expect(getCloseButton()).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("masque les icônes décoratives", () => {
    const { container } = renderDetails();

    const icons = container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("attribue des identifiants distincts aux recherches", () => {
    renderDetails();

    const searches =
      screen.getAllByRole("searchbox");

    expect(searches).toHaveLength(2);

    expect(searches[0].id).not.toBe(searches[1].id);
  });
});
