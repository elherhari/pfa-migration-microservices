
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ExternalClassesPanel from "../../../components/clustering/ExternalClassesPanel";

import {
  createClusteringResult,
  createEmptyClustering,
  createLargeClustering,
} from "../../fixtures/clusteringFixtures";

const CATEGORIES = [
  ["SHARED", "Classes partagées", "sharedClasses"],
  ["TRANSVERSAL", "Classes transversales", "transversalClasses"],
  ["ORPHAN", "Classes orphelines", "orphanClasses"],
  ["ENTRY_POINT", "Points d'entrée", "entryPoints"],
];

function getExternalPlacements(clustering) {
  return [
    ...clustering.sharedClasses,
    ...clustering.transversalClasses,
    ...clustering.orphanClasses,
    ...clustering.entryPoints,
  ];
}

function renderPanel(
  clustering = createClusteringResult()
) {
  return {
    ...render(
      <ExternalClassesPanel clustering={clustering} />
    ),
    clustering,
  };
}

function getCards() {
  return screen.queryAllByRole("article");
}

function getSearch() {
  return screen.getByRole("searchbox", {
    name: "Rechercher une classe externe",
  });
}

function getSummary() {
  return screen.getByRole("group", {
    name: "Répartition des classes externes",
  });
}

function getFilters() {
  return screen.getByRole("group", {
    name: "Filtrer par catégorie",
  });
}

function getFilter(label, count) {
  return within(getFilters()).getByRole("button", {
    name: `${label} (${count})`,
  });
}

function getCategoryCard(label, count) {
  return within(getSummary()).getByRole("button", {
    name: `${label} : ${count}`,
  });
}

function getPrevious() {
  return screen.getByRole("button", {
    name: "Page précédente",
  });
}

function getNext() {
  return screen.getByRole("button", {
    name: "Page suivante",
  });
}

function expectVisiblePlacements(placements) {
  expect(getCards()).toHaveLength(
    placements.length
  );

  for (const placement of placements) {
    expect(
      screen.getByRole("article", {
        name: placement.id,
      })
    ).toBeInTheDocument();
  }
}

describe("ExternalClassesPanel — structure", () => {
  it("affiche une section accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("region", {
        name: "Classes non affectées exclusivement",
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre principal", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Classes non affectées exclusivement",
      })
    ).toBeInTheDocument();
  });

  it("affiche les quatre catégories", () => {
    renderPanel();

    expect(
      within(getSummary()).getAllByRole("button")
    ).toHaveLength(4);
  });

  it("affiche les cinq filtres", () => {
    renderPanel();

    expect(
      within(getFilters()).getAllByRole("button")
    ).toHaveLength(5);
  });

  it("affiche le champ de recherche", () => {
    renderPanel();

    expect(getSearch()).toBeEnabled();
    expect(getSearch()).toHaveValue("");
  });

  it("affiche le total des classes externes", () => {
    const { container, clustering } = renderPanel();

    const total = getExternalPlacements(
      clustering
    ).length;

    expect(
      container.querySelector(
        ".external-classes-total"
      )
    ).toHaveTextContent(`${total} classes`);
  });

  it("affiche les classes externes initiales", () => {
    const { clustering } = renderPanel();

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );
  });

  it("exclut les classes métier et satellites", () => {
    const { clustering } = renderPanel();

    const assigned = clustering.placements.filter(
      (placement) =>
        placement.category === "CLUSTER_CORE" ||
        placement.category === "CLUSTER_SATELLITE"
    );

    for (const placement of assigned) {
      expect(
        screen.queryByRole("article", {
          name: placement.id,
        })
      ).not.toBeInTheDocument();
    }
  });

  it("affiche la notice d'interprétation", () => {
    renderPanel();

    expect(
      screen.getByText(
        "Interprétation des placements"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /leur présence ne signifie pas/i
      )
    ).toBeInTheDocument();
  });

  it("sélectionne Toutes par défaut", () => {
    const { clustering } = renderPanel();

    expect(
      getFilter(
        "Toutes",
        getExternalPlacements(clustering).length
      )
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("ne sélectionne aucune catégorie spécifique initialement", () => {
    renderPanel();

    for (const button of within(
      getSummary()
    ).getAllByRole("button")) {
      expect(button).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    }
  });

  it("n'affiche pas de réinitialisation initialement", () => {
    renderPanel();

    expect(
      screen.queryByRole("button", {
        name: "Réinitialiser",
      })
    ).not.toBeInTheDocument();
  });
});

describe("ExternalClassesPanel — compteurs", () => {
  it.each(CATEGORIES)(
    "affiche le compteur de %s",
    (category, label, property) => {
      const { clustering } = renderPanel();

      const count = clustering[property].length;

      expect(
        getCategoryCard(label, count)
      ).toBeInTheDocument();

      expect(
        getFilter(label, count)
      ).toBeInTheDocument();

      expect(
        clustering[property].every(
          (placement) =>
            placement.category === category
        )
      ).toBe(true);
    }
  );

  it.each(CATEGORIES)(
    "affiche un compteur nul pour %s",
    (category, label) => {
      renderPanel(createEmptyClustering());

      expect(
        getCategoryCard(label, 0)
      ).toBeInTheDocument();

      expect(
        getFilter(label, 0)
      ).toBeInTheDocument();
    }
  );

  it("affiche les compteurs du grand scénario", () => {
    const clustering = createLargeClustering();

    renderPanel(clustering);

    for (const [, label, property] of CATEGORIES) {
      expect(
        getCategoryCard(
          label,
          clustering[property].length
        )
      ).toBeInTheDocument();
    }
  });
});

describe("ExternalClassesPanel — filtrage", () => {
  it.each(CATEGORIES)(
    "filtre %s depuis une carte de catégorie",
    async (category, label, property) => {
      const user = userEvent.setup();

      const { clustering } = renderPanel();

      const expected = clustering[property];

      await user.click(
        getCategoryCard(label, expected.length)
      );

      expectVisiblePlacements(expected);

      expect(
        getCategoryCard(label, expected.length)
      ).toHaveAttribute("aria-pressed", "true");

      expect(
        getFilter(label, expected.length)
      ).toHaveAttribute("aria-pressed", "true");

      expect(
        expected.every(
          (placement) =>
            placement.category === category
        )
      ).toBe(true);
    }
  );

  it.each(CATEGORIES)(
    "filtre %s depuis la barre de filtres",
    async (category, label, property) => {
      const user = userEvent.setup();

      const { clustering } = renderPanel();

      const expected = clustering[property];

      await user.click(
        getFilter(label, expected.length)
      );

      expectVisiblePlacements(expected);

      expect(
        getCategoryCard(label, expected.length)
      ).toHaveAttribute("aria-pressed", "true");
    }
  );

  it("synchronise les deux groupes de filtres", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getCategoryCard(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    await user.click(
      getFilter(
        "Classes transversales",
        clustering.transversalClasses.length
      )
    );

    expect(
      getCategoryCard(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    ).toHaveAttribute("aria-pressed", "false");

    expect(
      getCategoryCard(
        "Classes transversales",
        clustering.transversalClasses.length
      )
    ).toHaveAttribute("aria-pressed", "true");

    expectVisiblePlacements(
      clustering.transversalClasses
    );
  });

  it("revient à toutes les catégories", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    await user.click(
      getFilter(
        "Toutes",
        getExternalPlacements(clustering).length
      )
    );

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );
  });

  it("affiche un seul filtre actif", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes orphelines",
        clustering.orphanClasses.length
      )
    );

    const active = within(getFilters())
      .getAllByRole("button")
      .filter(
        (button) =>
          button.getAttribute("aria-pressed") ===
          "true"
      );

    expect(active).toHaveLength(1);
  });

  it("actualise le nombre de résultats", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      `${clustering.sharedClasses.length} résultat`
    );
  });
});

describe("ExternalClassesPanel — recherche", () => {
  it("recherche une classe par son nom", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const placement = clustering.sharedClasses[0];

    await user.type(getSearch(), placement.label);

    expect(
      screen.getByRole("article", {
        name: placement.id,
      })
    ).toBeInTheDocument();
  });

  it("recherche par nom qualifié", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const placement = clustering.sharedClasses[0];

    await user.type(getSearch(), placement.id);

    expectVisiblePlacements([placement]);
  });

  it("ignore la casse pendant la recherche", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const placement = clustering.sharedClasses[0];

    await user.type(
      getSearch(),
      placement.id.toUpperCase()
    );

    expectVisiblePlacements([placement]);
  });

  it("recherche par catégorie", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.type(getSearch(), "TRANSVERSAL");

    for (const placement of clustering.transversalClasses) {
      expect(
        screen.getByRole("article", {
          name: placement.id,
        })
      ).toBeInTheDocument();
    }
  });

  it("recherche par type de classe", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const placement = clustering.sharedClasses[0];

    await user.type(getSearch(), placement.type);

    expect(
      screen.getByRole("article", {
        name: placement.id,
      })
    ).toBeInTheDocument();
  });

  it("combine recherche et filtre de catégorie", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    await user.type(
      getSearch(),
      clustering.sharedClasses[0].id
    );

    expectVisiblePlacements([
      clustering.sharedClasses[0],
    ]);
  });

  it("conserve la recherche lors du changement de catégorie", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const query = clustering.sharedClasses[0].id;

    await user.type(getSearch(), query);

    await user.click(
      getFilter(
        "Classes transversales",
        clustering.transversalClasses.length
      )
    );

    expect(getSearch()).toHaveValue(query);

    expect(getCards()).toHaveLength(0);
  });

  it("affiche un état sans résultat", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(
      getSearch(),
      "ClasseInexistanteXYZ123"
    );

    expect(
      screen.getByRole("heading", {
        name: "Aucun résultat trouvé",
      })
    ).toBeInTheDocument();

    expect(getCards()).toHaveLength(0);
  });

  it("actualise les résultats après effacement", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.type(
      getSearch(),
      "ClasseInexistanteXYZ123"
    );

    await user.clear(getSearch());

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );
  });

  it("gère une recherche composée d'espaces", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.type(getSearch(), "   ");

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );
  });
});

describe("ExternalClassesPanel — réinitialisation", () => {
  it("affiche le bouton après une recherche", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(getSearch(), "DTO");

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
      })
    ).toBeInTheDocument();
  });

  it("affiche le bouton après un filtrage", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
      })
    ).toBeInTheDocument();
  });

  it("réinitialise la recherche et la catégorie", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    await user.type(getSearch(), "DTO");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
      })
    );

    expect(getSearch()).toHaveValue("");

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );

    expect(
      getFilter(
        "Toutes",
        getExternalPlacements(clustering).length
      )
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("réinitialise depuis un état sans résultat", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    await user.type(
      getSearch(),
      "ClasseInexistanteXYZ123"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(getSearch()).toHaveValue("");

    expectVisiblePlacements(
      getExternalPlacements(clustering)
    );
  });

  it("masque le bouton après réinitialisation", async () => {
    const user = userEvent.setup();

    renderPanel();

    await user.type(getSearch(), "DTO");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
      })
    );

    expect(
      screen.queryByRole("button", {
        name: "Réinitialiser",
      })
    ).not.toBeInTheDocument();
  });
});

describe("ExternalClassesPanel — états vides", () => {
  it("gère une décomposition vide", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.getByRole("heading", {
        name: "Aucune classe externe.",
      })
    ).toBeInTheDocument();

    expect(getCards()).toHaveLength(0);
  });

  it.each([
    ["Classes partagées", "Aucune classe partagée."],
    ["Classes transversales", "Aucune classe transversale."],
    ["Classes orphelines", "Aucune classe orpheline."],
    ["Points d'entrée", "Aucun point d'entrée identifié."],
  ])(
    "affiche le message vide de %s",
    async (label, message) => {
      const user = userEvent.setup();

      renderPanel(createEmptyClustering());

      await user.click(getFilter(label, 0));

      expect(
        screen.getByRole("heading", {
          name: message,
        })
      ).toBeInTheDocument();

      expect(getCards()).toHaveLength(0);
    }
  );

  it("gère une recherche dans une décomposition vide", async () => {
    const user = userEvent.setup();

    renderPanel(createEmptyClustering());

    await user.type(getSearch(), "DTO");

    expect(
      screen.getByRole("heading", {
        name: "Aucun résultat trouvé",
      })
    ).toBeInTheDocument();
  });

  it("masque la pagination lorsque la liste est vide", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.queryByRole("button", {
        name: "Page suivante",
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: "Page précédente",
      })
    ).not.toBeInTheDocument();
  });

  it("affiche zéro résultat sur zéro", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("0 résultats sur 0");
  });

  it("permet de sélectionner une catégorie vide", async () => {
    const user = userEvent.setup();

    renderPanel(createEmptyClustering());

    const button = getCategoryCard(
      "Classes orphelines",
      0
    );

    expect(button).toBeEnabled();

    await user.click(button);

    expect(button).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });
});

describe("ExternalClassesPanel — pagination", () => {
  it("limite la première page à six cartes", () => {
    const clustering = createLargeClustering();

    renderPanel(clustering);

    expectVisiblePlacements(
      getExternalPlacements(clustering).slice(0, 6)
    );
  });

  it("affiche la première page", () => {
    renderPanel(createLargeClustering());

    expect(
      screen.getByText("Page 1 / 2")
    ).toBeInTheDocument();
  });

  it("désactive le bouton précédent initialement", () => {
    renderPanel(createLargeClustering());

    expect(getPrevious()).toBeDisabled();
  });

  it("active le bouton suivant", () => {
    renderPanel(createLargeClustering());

    expect(getNext()).toBeEnabled();
  });

  it("affiche les classes de la deuxième page", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    renderPanel(clustering);

    await user.click(getNext());

    expectVisiblePlacements(
      getExternalPlacements(clustering).slice(6, 12)
    );
  });

  it("affiche le numéro de la deuxième page", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());

    expect(
      screen.getByText("Page 2 / 2")
    ).toBeInTheDocument();
  });

  it("désactive Suivant sur la dernière page", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    await user.click(getNext());

    expect(getNext()).toBeDisabled();
    expect(getPrevious()).toBeEnabled();
  });

  it("revient à la première page", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    renderPanel(clustering);

    await user.click(getNext());
    await user.click(getPrevious());

    expectVisiblePlacements(
      getExternalPlacements(clustering).slice(0, 6)
    );
  });

  it("revient à la première page après recherche", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    renderPanel(clustering);

    await user.click(getNext());

    await user.type(
      getSearch(),
      clustering.sharedClasses[0].id
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();

    expectVisiblePlacements([
      clustering.sharedClasses[0],
    ]);
  });

  it("revient à la première page après filtrage", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    renderPanel(clustering);

    await user.click(getNext());

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();

    expectVisiblePlacements(
      clustering.sharedClasses
    );
  });

  it("affiche la plage de la première page", () => {
    const clustering = createLargeClustering();

    renderPanel(clustering);

    const total = getExternalPlacements(
      clustering
    ).length;

    expect(
      screen.getByText(`1 – 6 sur ${total}`)
    ).toBeInTheDocument();
  });

  it("affiche la plage de la dernière page", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    renderPanel(clustering);

    const total = getExternalPlacements(
      clustering
    ).length;

    await user.click(getNext());

    expect(
      screen.getByText(`7 – ${total} sur ${total}`)
    ).toBeInTheDocument();
  });

  it("désactive les deux boutons pour une page unique", () => {
    renderPanel();

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeDisabled();
  });

  it("ajuste la page après réduction des données", async () => {
    const user = userEvent.setup();

    const { rerender } = renderPanel(
      createLargeClustering()
    );

    await user.click(getNext());

    const updated = createClusteringResult();

    rerender(
      <ExternalClassesPanel clustering={updated} />
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();

    expectVisiblePlacements(
      getExternalPlacements(updated)
    );
  });
});

describe("ExternalClassesPanel — actualisation", () => {
  it("actualise les classes après changement des données", () => {
    const { rerender } = renderPanel();

    const updated = createLargeClustering();

    rerender(
      <ExternalClassesPanel clustering={updated} />
    );

    expectVisiblePlacements(
      getExternalPlacements(updated).slice(0, 6)
    );
  });

  it("actualise les compteurs", () => {
    const { rerender } = renderPanel();

    rerender(
      <ExternalClassesPanel
        clustering={createEmptyClustering()}
      />
    );

    for (const [, label] of CATEGORIES) {
      expect(
        getCategoryCard(label, 0)
      ).toBeInTheDocument();
    }
  });

  it("gère la disparition de toutes les classes", () => {
    const { rerender } = renderPanel();

    rerender(
      <ExternalClassesPanel
        clustering={createEmptyClustering()}
      />
    );

    expect(getCards()).toHaveLength(0);

    expect(
      screen.getByRole("heading", {
        name: "Aucune classe externe.",
      })
    ).toBeInTheDocument();
  });

  it("gère l'arrivée de nouvelles classes", () => {
    const { rerender } = renderPanel(
      createEmptyClustering()
    );

    const updated = createClusteringResult();

    rerender(
      <ExternalClassesPanel clustering={updated} />
    );

    expectVisiblePlacements(
      getExternalPlacements(updated)
    );
  });

  it("conserve la catégorie sélectionnée après actualisation", async () => {
    const user = userEvent.setup();

    const { rerender, clustering } = renderPanel();

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    const updated = createLargeClustering();

    rerender(
      <ExternalClassesPanel clustering={updated} />
    );

    expectVisiblePlacements(
      updated.sharedClasses
    );

    expect(
      getFilter(
        "Classes partagées",
        updated.sharedClasses.length
      )
    ).toHaveAttribute("aria-pressed", "true");
  });
});

describe("ExternalClassesPanel — accessibilité et robustesse", () => {
  it("permet le filtrage au clavier", async () => {
    const user = userEvent.setup();

    const { clustering } = renderPanel();

    const button = getCategoryCard(
      "Classes partagées",
      clustering.sharedClasses.length
    );

    button.focus();

    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");

    expectVisiblePlacements(
      clustering.sharedClasses
    );
  });

  it("permet la pagination au clavier", async () => {
    const user = userEvent.setup();

    renderPanel(createLargeClustering());

    getNext().focus();

    await user.keyboard("{Enter}");

    expect(
      screen.getByText("Page 2 / 2")
    ).toBeInTheDocument();
  });

  it("annonce le nombre de résultats", () => {
    renderPanel();

    expect(
      screen.getByRole("status")
    ).toBeInTheDocument();
  });

  it("annonce le changement de page", () => {
    renderPanel(createLargeClustering());

    expect(
      screen.getByText("Page 1 / 2")
    ).toHaveAttribute("aria-live", "polite");
  });

  it("masque les icônes décoratives", () => {
    const { container } = renderPanel();

    const icons = container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("attribue un identifiant distinct à chaque recherche", () => {
    const clustering = createClusteringResult();

    render(
      <>
        <ExternalClassesPanel clustering={clustering} />
        <ExternalClassesPanel clustering={clustering} />
      </>
    );

    const searches = screen.getAllByRole("searchbox");

    expect(searches).toHaveLength(2);
    expect(searches[0].id).not.toBe(searches[1].id);
  });

  it("ne modifie pas les données au montage", () => {
    const clustering = createClusteringResult();

    const snapshot = JSON.stringify(clustering);

    renderPanel(clustering);

    expect(
      JSON.stringify(clustering)
    ).toBe(snapshot);
  });

  it("ne modifie pas les données après interaction", async () => {
    const user = userEvent.setup();

    const clustering = createLargeClustering();

    const snapshot = JSON.stringify(clustering);

    renderPanel(clustering);

    await user.click(getNext());
    await user.click(getPrevious());

    await user.click(
      getFilter(
        "Classes partagées",
        clustering.sharedClasses.length
      )
    );

    await user.type(getSearch(), "DTO");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
      })
    );

    expect(
      JSON.stringify(clustering)
    ).toBe(snapshot);
  });

  it("transmet les noms des clusters aux cartes partagées", () => {
    const { clustering } = renderPanel();

    const placement = clustering.sharedClasses[0];

    const card = screen.getByRole("article", {
      name: placement.id,
    });

    for (const clusterId of placement.sharedWith) {
      const cluster = clustering.clusters.find(
        (item) => item.id === clusterId
      );

      expect(
        within(card).getByText(
          cluster.suggestedName
        )
      ).toBeInTheDocument();
    }
  });
});
