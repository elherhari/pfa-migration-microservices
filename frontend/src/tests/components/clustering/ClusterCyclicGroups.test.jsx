
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import ClusterCyclicGroups from "../../../components/clustering/ClusterCyclicGroups";

import {
  createClusteringResult,
} from "../../fixtures/clusteringFixtures";

import {
  getClusterColor,
} from "../../../utils/clusteringUtils";

import {
  getClassTypeInfo,
  getSimpleName,
} from "../../../utils/analysisUtils";

function getFixture() {
  return createClusteringResult();
}

function getClusterWithCycles() {
  return getFixture().clusters.find(
    (cluster) => cluster.cyclicGroups.length > 0
  );
}

function getClusterWithoutCycles() {
  return getFixture().clusters.find(
    (cluster) => cluster.cyclicGroups.length === 0
  );
}

function renderGroups(
  cluster = getClusterWithCycles(),
  placements = getFixture().placements
) {
  return render(
    <ClusterCyclicGroups
      cluster={cluster}
      placements={placements}
    />
  );
}

function createMultipleGroups(count) {
  const template = getClusterWithCycles();

  const cyclicGroups = Array.from(
    { length: count },
    (_, index) => [
      `com.example.Group${index + 1}Service`,
      `com.example.Group${index + 1}Entity`,
    ]
  );

  const placements = cyclicGroups
    .flat()
    .map((id, index) => ({
      id,
      label: getSimpleName(id),
      type: index % 2 === 0 ? "SERVICE" : "ENTITY",
      category: "CLUSTER_CORE",
      clusterId: template.id,
      sharedWith: [],
      reason: "Classe métier du groupe cyclique",
    }));

  return {
    cluster: {
      ...template,
      coreClasses: cyclicGroups.flat(),
      satellites: [],
      cyclicGroups,
    },
    placements,
  };
}

function getPanel() {
  return screen.getByRole("region", {
    name: "Groupes cycliques du cluster",
  });
}

function getGroup(index = 1) {
  return screen.getByRole("article", {
    name: `Groupe cyclique ${index}`,
  });
}

function getStat(label) {
  return screen
    .getByText(label, { exact: true })
    .closest(".cluster-cyclic-stat");
}

describe("ClusterCyclicGroups — structure", () => {
  it("affiche la section principale", () => {
    renderGroups();

    expect(getPanel()).toBeInTheDocument();
  });

  it("affiche le titre principal", () => {
    renderGroups();

    expect(
      screen.getByRole("heading", {
        name: "Groupes cycliques",
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("affiche la description", () => {
    renderGroups();

    expect(
      screen.getByText(
        "Classes interdépendantes conservées dans le même cluster."
      )
    ).toBeInTheDocument();
  });

  it("affiche un groupe cyclique", () => {
    renderGroups();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(1);
  });

  it("utilise le singulier pour un groupe", () => {
    renderGroups();

    expect(
      screen.getByText("1 groupe")
    ).toBeInTheDocument();
  });

  it("affiche le titre du groupe", () => {
    renderGroups();

    expect(
      within(getGroup()).getByRole("heading", {
        name: "Groupe cyclique 1",
      })
    ).toBeInTheDocument();
  });

  it("affiche le nombre de membres", () => {
    renderGroups();

    expect(
      within(getGroup()).getByText("2 classes")
    ).toBeInTheDocument();
  });

  it("affiche une liste de membres", () => {
    renderGroups();

    expect(
      within(getGroup()).getByRole("list")
    ).toBeInTheDocument();
  });

  it("affiche deux membres dans le groupe", () => {
    renderGroups();

    expect(
      within(getGroup()).getAllByRole("listitem")
    ).toHaveLength(2);
  });

  it("affiche la confirmation de conservation", () => {
    const cluster = getClusterWithCycles();

    renderGroups(cluster);

    expect(
      screen.getByText(
        `Groupe conservé dans ${cluster.id}`
      )
    ).toBeInTheDocument();
  });
});

describe("ClusterCyclicGroups — statistiques", () => {
  it("affiche le nombre de groupes conservés", () => {
    renderGroups();

    expect(
      getStat("Groupes conservés")
        .querySelector("strong")
    ).toHaveTextContent("1");
  });

  it("affiche le nombre de classes concernées", () => {
    renderGroups();

    expect(
      getStat("Classes concernées")
        .querySelector("strong")
    ).toHaveTextContent("2");
  });

  it.each([1, 2, 3, 5, 10])(
    "affiche correctement %i groupes",
    (count) => {
      const { cluster, placements } =
        createMultipleGroups(count);

      renderGroups(cluster, placements);

      expect(
        screen.getAllByRole("article")
      ).toHaveLength(count);

      expect(
        getStat("Groupes conservés")
          .querySelector("strong")
      ).toHaveTextContent(String(count));
    }
  );

  it.each([1, 2, 3, 5, 10])(
    "compte les classes de %i groupes",
    (count) => {
      const { cluster, placements } =
        createMultipleGroups(count);

      renderGroups(cluster, placements);

      expect(
        getStat("Classes concernées")
          .querySelector("strong")
      ).toHaveTextContent(String(count * 2));
    }
  );

  it("utilise le pluriel pour plusieurs groupes", () => {
    const { cluster, placements } =
      createMultipleGroups(3);

    renderGroups(cluster, placements);

    expect(
      screen.getByText("3 groupes")
    ).toBeInTheDocument();
  });

  it("numérote les groupes dans leur ordre", () => {
    const { cluster, placements } =
      createMultipleGroups(3);

    renderGroups(cluster, placements);

    const articles = screen.getAllByRole("article");

    articles.forEach((article, index) => {
      expect(article).toHaveAccessibleName(
        `Groupe cyclique ${index + 1}`
      );
    });
  });

  it("compte chaque classe une seule fois dans le résumé", () => {
    const { cluster, placements } =
      createMultipleGroups(2);

    const firstId = cluster.cyclicGroups[0][0];

    cluster.cyclicGroups[1].push(firstId);

    renderGroups(cluster, placements);

    expect(
      getStat("Classes concernées")
        .querySelector("strong")
    ).toHaveTextContent("4");
  });
});

describe("ClusterCyclicGroups — membres", () => {
  it("affiche les noms simples des classes", () => {
    const cluster = getClusterWithCycles();

    const placements = getFixture().placements;

    renderGroups(cluster, placements);

    for (const id of cluster.cyclicGroups[0]) {
      const placement = placements.find(
        (item) => item.id === id
      );

      expect(
        within(getGroup()).getByText(placement.label)
      ).toBeInTheDocument();
    }
  });

  it("affiche les noms qualifiés des classes", () => {
    const cluster = getClusterWithCycles();

    renderGroups(cluster);

    for (const id of cluster.cyclicGroups[0]) {
      expect(
        within(getGroup()).getByText(id)
      ).toBeInTheDocument();
    }
  });

  it("affiche le type de chaque classe", () => {
    const cluster = getClusterWithCycles();

    const placements = getFixture().placements;

    renderGroups(cluster, placements);

    const members =
      within(getGroup()).getAllByRole("listitem");

    cluster.cyclicGroups[0].forEach((id, index) => {
      const placement = placements.find(
        (item) => item.id === id
      );

      expect(
        within(members[index]).getByText(
          getClassTypeInfo(placement.type).label
        )
      ).toBeInTheDocument();
    });
  });

  it("respecte l'ordre des membres", () => {
    const cluster = getClusterWithCycles();

    renderGroups(cluster);

    const members =
      within(getGroup()).getAllByRole("listitem");

    cluster.cyclicGroups[0].forEach((id, index) => {
      expect(
        within(members[index]).getByText(id)
      ).toBeInTheDocument();
    });
  });

  it("sépare les membres de plusieurs groupes", () => {
    const { cluster, placements } =
      createMultipleGroups(3);

    renderGroups(cluster, placements);

    cluster.cyclicGroups.forEach((group, index) => {
      const article = getGroup(index + 1);

      for (const id of group) {
        expect(
          within(article).getByText(id)
        ).toBeInTheDocument();
      }
    });
  });

  it("n'affiche pas les classes hors des groupes", () => {
    const cluster = getClusterWithCycles();

    const placements = getFixture().placements;

    const cyclicIds = new Set(
      cluster.cyclicGroups.flat()
    );

    renderGroups(cluster, placements);

    for (const placement of placements) {
      if (!cyclicIds.has(placement.id)) {
        expect(
          screen.queryByText(placement.id)
        ).not.toBeInTheDocument();
      }
    }
  });

  it("utilise le libellé fourni par le placement", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const placements = getFixture().placements.map(
      (placement) =>
        placement.id === id
          ? {
              ...placement,
              label: "Nom personnalisé",
            }
          : placement
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText("Nom personnalisé")
    ).toBeInTheDocument();
  });

  it("affiche le nom simple si le placement manque", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const placements = getFixture().placements.filter(
      (placement) => placement.id !== id
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText(getSimpleName(id))
    ).toBeInTheDocument();
  });

  it("affiche un type inconnu si le placement manque", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const placements = getFixture().placements.filter(
      (placement) => placement.id !== id
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText("Type inconnu")
    ).toBeInTheDocument();
  });

  it("gère une liste de placements vide", () => {
    const cluster = getClusterWithCycles();

    renderGroups(cluster, []);

    expect(
      screen.getAllByText("Type inconnu")
    ).toHaveLength(
      cluster.cyclicGroups.flat().length
    );
  });

  it("utilise le nom simple si le libellé est vide", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const placements = getFixture().placements.map(
      (placement) =>
        placement.id === id
          ? { ...placement, label: "" }
          : placement
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText(getSimpleName(id))
    ).toBeInTheDocument();
  });

  it("gère un type personnalisé", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const placements = getFixture().placements.map(
      (placement) =>
        placement.id === id
          ? { ...placement, type: "CUSTOM_TYPE" }
          : placement
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText(
        getClassTypeInfo("CUSTOM_TYPE").label
      )
    ).toBeInTheDocument();
  });

  it("affiche le singulier pour un groupe à un membre", () => {
    const template = getClusterWithCycles();

    const id = template.cyclicGroups[0][0];

    const cluster = {
      ...template,
      cyclicGroups: [[id]],
    };

    renderGroups(cluster);

    expect(
      within(getGroup()).getByText("1 classe")
    ).toBeInTheDocument();
  });

  it.each([2, 3, 5, 10, 20])(
    "affiche un groupe de %i membres",
    (count) => {
      const { cluster, placements } =
        createMultipleGroups(count);

      const members = placements.slice(0, count);

      const updatedCluster = {
        ...cluster,
        coreClasses: members.map(
          (placement) => placement.id
        ),
        cyclicGroups: [
          members.map((placement) => placement.id),
        ],
      };

      renderGroups(updatedCluster, members);

      expect(
        within(getGroup()).getAllByRole("listitem")
      ).toHaveLength(count);

      expect(
        within(getGroup()).getByText(
          `${count} classes`
        )
      ).toBeInTheDocument();
    }
  );
});

describe("ClusterCyclicGroups — état vide", () => {
  it("affiche zéro groupe", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.getByText("0 groupes")
    ).toBeInTheDocument();
  });

  it("affiche le message d'absence de groupe", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.getByRole("heading", {
        name: "Aucun groupe cyclique",
      })
    ).toBeInTheDocument();
  });

  it("affiche une description de l'état vide", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.getByText(
        "Aucun groupe cyclique conservé n'est signalé dans ce cluster."
      )
    ).toBeInTheDocument();
  });

  it("utilise un statut accessible", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Aucun groupe cyclique");
  });

  it("n'affiche aucun article de groupe", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.queryByRole("article")
    ).not.toBeInTheDocument();
  });

  it("masque les statistiques de groupes", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.queryByText("Groupes conservés")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("Classes concernées")
    ).not.toBeInTheDocument();
  });

  it("masque la notice de conservation", () => {
    renderGroups(getClusterWithoutCycles());

    expect(
      screen.queryByRole("heading", {
        name: "Conservation des cycles",
      })
    ).not.toBeInTheDocument();
  });
});

describe("ClusterCyclicGroups — information", () => {
  it("affiche la notice de conservation", () => {
    renderGroups();

    expect(
      screen.getByRole("heading", {
        name: "Conservation des cycles",
      })
    ).toBeInTheDocument();
  });

  it("indique que les classes sont conservées ensemble", () => {
    renderGroups();

    expect(
      screen.getByText(
        /Les classes de ces groupes sont conservées ensemble/
      )
    ).toBeInTheDocument();
  });

  it("ne présente pas les cycles comme supprimés", () => {
    renderGroups();

    expect(
      screen.getByText(
        /ne signifie pas que les dépendances cycliques ont été supprimées/
      )
    ).toBeInTheDocument();
  });

  it("affiche une confirmation pour chaque groupe", () => {
    const { cluster, placements } =
      createMultipleGroups(4);

    renderGroups(cluster, placements);

    expect(
      screen.getAllByText(
        `Groupe conservé dans ${cluster.id}`
      )
    ).toHaveLength(4);
  });
});

describe("ClusterCyclicGroups — changement de données", () => {
  it("actualise le contenu lors du changement de cluster", () => {
    const { rerender } = renderGroups();

    rerender(
      <ClusterCyclicGroups
        cluster={getClusterWithoutCycles()}
        placements={getFixture().placements}
      />
    );

    expect(
      screen.getByText("Aucun groupe cyclique")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("article")
    ).not.toBeInTheDocument();
  });

  it("gère le passage d'un cluster vide à un cluster cyclique", () => {
    const { rerender } = renderGroups(
      getClusterWithoutCycles()
    );

    rerender(
      <ClusterCyclicGroups
        cluster={getClusterWithCycles()}
        placements={getFixture().placements}
      />
    );

    expect(getGroup()).toBeInTheDocument();

    expect(
      screen.queryByText("Aucun groupe cyclique")
    ).not.toBeInTheDocument();
  });

  it("actualise le nombre de groupes", () => {
    const { rerender } = renderGroups();

    const { cluster, placements } =
      createMultipleGroups(5);

    rerender(
      <ClusterCyclicGroups
        cluster={cluster}
        placements={placements}
      />
    );

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(5);
  });

  it("actualise les informations des membres", () => {
    const cluster = getClusterWithCycles();

    const placements = getFixture().placements;

    const id = cluster.cyclicGroups[0][0];

    const { rerender } = renderGroups(
      cluster,
      placements
    );

    const updatedPlacements = placements.map(
      (placement) =>
        placement.id === id
          ? {
              ...placement,
              label: "Classe actualisée",
            }
          : placement
    );

    rerender(
      <ClusterCyclicGroups
        cluster={cluster}
        placements={updatedPlacements}
      />
    );

    expect(
      screen.getByText("Classe actualisée")
    ).toBeInTheDocument();
  });
});

describe("ClusterCyclicGroups — robustesse", () => {
  it("ne modifie pas le cluster reçu", () => {
    const cluster = getClusterWithCycles();

    const snapshot = JSON.stringify(cluster);

    renderGroups(cluster);

    expect(JSON.stringify(cluster)).toBe(snapshot);
  });

  it("ne modifie pas les placements reçus", () => {
    const placements = getFixture().placements;

    const snapshot = JSON.stringify(placements);

    renderGroups(
      getClusterWithCycles(),
      placements
    );

    expect(JSON.stringify(placements)).toBe(snapshot);
  });

  it("affiche un nom de classe très long", () => {
    const cluster = getClusterWithCycles();

    const id = cluster.cyclicGroups[0][0];

    const longName = "VeryLongClassName".repeat(20);

    const placements = getFixture().placements.map(
      (placement) =>
        placement.id === id
          ? { ...placement, label: longName }
          : placement
    );

    renderGroups(cluster, placements);

    expect(
      screen.getByText(longName)
    ).toBeInTheDocument();
  });

  it("affiche un identifiant de cluster personnalisé", () => {
    const cluster = {
      ...getClusterWithCycles(),
      id: "CUSTOM_CLUSTER",
    };

    renderGroups(cluster);

    expect(
      screen.getByText(
        "Groupe conservé dans CUSTOM_CLUSTER"
      )
    ).toBeInTheDocument();
  });
});

describe("ClusterCyclicGroups — styles et accessibilité", () => {
  it.each(["C1", "C2", "C3", "C4", "C10"])(
    "applique la couleur du cluster %s",
    (clusterId) => {
      const cluster = {
        ...getClusterWithCycles(),
        id: clusterId,
      };

      const expected = getClusterColor(clusterId);

      renderGroups(cluster);

      expect(
        getPanel().style.getPropertyValue(
          "--cluster-color"
        )
      ).toBe(expected.color);
    }
  );

  it.each(["C1", "C2", "C3", "C4", "C10"])(
    "applique la couleur de fond du cluster %s",
    (clusterId) => {
      const cluster = {
        ...getClusterWithCycles(),
        id: clusterId,
      };

      const expected = getClusterColor(clusterId);

      renderGroups(cluster);

      expect(
        getPanel().style.getPropertyValue(
          "--cluster-background"
        )
      ).toBe(expected.background);
    }
  );

  it("masque les icônes décoratives aux lecteurs d'écran", () => {
    const { container } = renderGroups();

    const icons = container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("masque également les icônes de l'état vide", () => {
    const { container } = renderGroups(
      getClusterWithoutCycles()
    );

    const icons = container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("identifie chaque groupe de manière accessible", () => {
    const { cluster, placements } =
      createMultipleGroups(3);

    renderGroups(cluster, placements);

    for (let index = 1; index <= 3; index++) {
      expect(getGroup(index)).toHaveAccessibleName(
        `Groupe cyclique ${index}`
      );
    }
  });

  it("ne propose aucune modification des groupes", () => {
    renderGroups();

    expect(
      screen.queryByRole("button")
    ).not.toBeInTheDocument();
  });
});
