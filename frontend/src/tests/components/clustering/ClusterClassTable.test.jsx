
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ClusterClassTable from "../../../components/clustering/ClusterClassTable";

import {
  createClusteringResult,
} from "../../fixtures/clusteringFixtures";

import {
  getClassTypeInfo,
} from "../../../utils/analysisUtils";

import {
  getCategoryInfo,
} from "../../../utils/clusteringUtils";

function getPlacements() {
  return createClusteringResult().placements;
}

function createManyPlacements(count) {
  const template = getPlacements()[0];

  return Array.from({ length: count }, (_, index) => ({
    ...template,
    id: `com.example.GeneratedClass${index + 1}`,
    label: `GeneratedClass${index + 1}`,
    type: "SERVICE",
    category: "CLUSTER_CORE",
    clusterId: "C1",
    sharedWith: [],
    reason: `Justification ${index + 1}`,
  }));
}

function renderTable(
  placements = getPlacements(),
  props = {}
) {
  return render(
    <ClusterClassTable
      placements={placements}
      {...props}
    />
  );
}

function getTable() {
  return screen.getByRole("table");
}

function getDataRows() {
  return within(getTable())
    .getAllByRole("row")
    .slice(1);
}

function getSearch() {
  return screen.getByRole("searchbox", {
    name: "Rechercher une classe",
  });
}

function getTypeFilter() {
  return screen.getByRole("combobox", {
    name: "Type de classe",
  });
}

function getCategoryFilter() {
  return screen.getByRole("combobox", {
    name: "Catégorie",
  });
}

function getPreviousButton() {
  return screen.getByRole("button", {
    name: "Page précédente",
  });
}

function getNextButton() {
  return screen.getByRole("button", {
    name: "Page suivante",
  });
}

describe("ClusterClassTable — structure", () => {
  it("affiche le titre par défaut", () => {
    renderTable();

    expect(
      screen.getByRole("heading", {
        name: "Classes du cluster",
      })
    ).toBeInTheDocument();
  });

  it("accepte un titre personnalisé", () => {
    renderTable(getPlacements(), {
      title: "Classes affectées",
    });

    expect(
      screen.getByRole("region", {
        name: "Classes affectées",
      })
    ).toBeInTheDocument();
  });

  it("affiche le nombre total de classes", () => {
    renderTable();

    expect(
      screen.getByText("10 classes")
    ).toBeInTheDocument();
  });

  it("utilise le singulier pour une classe", () => {
    renderTable(getPlacements().slice(0, 1));

    expect(
      screen.getByText("1 classe")
    ).toBeInTheDocument();
  });

  it.each([
    "Classe",
    "Type",
    "Catégorie",
    "Justification",
  ])("affiche la colonne %s", (name) => {
    renderTable();

    expect(
      screen.getByRole("columnheader", { name })
    ).toBeInTheDocument();
  });

  it("affiche les huit premières classes", () => {
    renderTable();

    expect(getDataRows()).toHaveLength(8);
  });

  it("affiche le nom simple et le nom qualifié", () => {
    const placement = getPlacements()[0];

    renderTable([placement]);

    expect(
      screen.getByText(placement.label)
    ).toBeInTheDocument();

    expect(
      screen.getByText(placement.id)
    ).toBeInTheDocument();
  });

  it("affiche la justification du placement", () => {
    const placement = {
      ...getPlacements()[0],
      reason: "Justification de test",
    };

    renderTable([placement]);

    expect(
      screen.getByText("Justification de test")
    ).toBeInTheDocument();
  });

  it("affiche un tiret si la justification est vide", () => {
    renderTable([
      {
        ...getPlacements()[0],
        reason: "",
      },
    ]);

    expect(
      within(getTable()).getByText("—")
    ).toBeInTheDocument();
  });

  it("affiche le libellé du type", () => {
    const placement = getPlacements()[0];

    renderTable([placement]);

    expect(
      within(getTable()).getByText(
        getClassTypeInfo(placement.type).label
      )
    ).toBeInTheDocument();
  });

  it("affiche le libellé de la catégorie", () => {
    const placement = getPlacements()[0];

    renderTable([placement]);

    expect(
      within(getTable()).getByText(
        getCategoryInfo(placement.category).label
      )
    ).toBeInTheDocument();
  });
});

describe("ClusterClassTable — recherche", () => {
  it("recherche une classe par son nom", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "UserController");

    expect(getDataRows()).toHaveLength(1);

    expect(
      within(getTable()).getByText("UserController")
    ).toBeInTheDocument();
  });

  it("recherche sans distinction de casse", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "USERCONTROLLER");

    expect(getDataRows()).toHaveLength(1);
  });

  it("recherche par nom qualifié", async () => {
    const user = userEvent.setup();

    const placement = getPlacements()[0];

    renderTable();

    await user.type(getSearch(), placement.id);

    expect(
      within(getTable()).getByText(placement.id)
    ).toBeInTheDocument();
  });

  it("recherche par justification", async () => {
    const user = userEvent.setup();

    renderTable([
      {
        ...getPlacements()[0],
        reason: "Affectation spécifique",
      },
    ]);

    await user.type(getSearch(), "specifique");

    expect(getDataRows()).toHaveLength(1);
  });

  it("affiche un état vide sans résultat", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(
      getSearch(),
      "ClasseInexistanteXYZ"
    );

    expect(
      screen.getByText("Aucun résultat trouvé")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("affiche le nombre de résultats", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "UserController");

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("1 résultat sur 10");
  });

  it("restaure les résultats après effacement", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "UserController");

    await user.clear(getSearch());

    expect(getDataRows()).toHaveLength(8);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("10 résultats sur 10");
  });
});

describe("ClusterClassTable — filtres", () => {
  it("sélectionne tous les types initialement", () => {
    renderTable();

    expect(getTypeFilter()).toHaveValue("ALL");
  });

  it("sélectionne toutes les catégories initialement", () => {
    renderTable();

    expect(getCategoryFilter()).toHaveValue("ALL");
  });

  it("affiche uniquement les types disponibles", () => {
    const placements = getPlacements();

    renderTable(placements);

    const expectedTypes = new Set(
      placements.map((placement) => placement.type)
    );

    expect(
      within(getTypeFilter()).getAllByRole("option")
    ).toHaveLength(expectedTypes.size + 1);
  });

  it("affiche uniquement les catégories disponibles", () => {
    const placements = getPlacements();

    renderTable(placements);

    const expectedCategories = new Set(
      placements.map((placement) => placement.category)
    );

    expect(
      within(getCategoryFilter()).getAllByRole("option")
    ).toHaveLength(expectedCategories.size + 1);
  });

  it.each([
    "CONTROLLER",
    "SERVICE",
    "ENTITY",
    "DTO",
  ])("filtre par type %s", async (type) => {
    const user = userEvent.setup();

    const placements = getPlacements();

    const expected = placements.filter(
      (placement) => placement.type === type
    );

    renderTable(placements);

    await user.selectOptions(getTypeFilter(), type);

    expect(getDataRows()).toHaveLength(expected.length);

    for (const placement of expected) {
      expect(
        within(getTable()).getByText(placement.id)
      ).toBeInTheDocument();
    }
  });

  it.each([
    "CLUSTER_CORE",
    "CLUSTER_SATELLITE",
    "SHARED",
    "TRANSVERSAL",
    "ORPHAN",
    "ENTRY_POINT",
  ])("filtre par catégorie %s", async (category) => {
    const user = userEvent.setup();

    const placements = getPlacements();

    const expected = placements.filter(
      (placement) => placement.category === category
    );

    renderTable(placements);

    await user.selectOptions(
      getCategoryFilter(),
      category
    );

    expect(getDataRows()).toHaveLength(expected.length);

    for (const placement of expected) {
      expect(
        within(getTable()).getByText(placement.id)
      ).toBeInTheDocument();
    }
  });

  it("combine les filtres de type et de catégorie", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.selectOptions(getTypeFilter(), "DTO");

    await user.selectOptions(
      getCategoryFilter(),
      "SHARED"
    );

    expect(getDataRows()).toHaveLength(1);

    expect(
      within(getTable()).getByText("SharedDTO")
    ).toBeInTheDocument();
  });

  it("combine recherche et filtres", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.selectOptions(
      getCategoryFilter(),
      "CLUSTER_CORE"
    );

    await user.type(getSearch(), "UserController");

    expect(getDataRows()).toHaveLength(1);
  });

  it("affiche un état vide pour des filtres incompatibles", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "CONTROLLER"
    );

    await user.selectOptions(
      getCategoryFilter(),
      "SHARED"
    );

    expect(
      screen.getByText("Aucun résultat trouvé")
    ).toBeInTheDocument();
  });

  it("masque la réinitialisation sans filtre actif", () => {
    renderTable();

    expect(
      screen.queryByRole("button", {
        name: "Réinitialiser",
      })
    ).not.toBeInTheDocument();
  });

  it("réinitialise tous les filtres", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "User");

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    await user.selectOptions(
      getCategoryFilter(),
      "CLUSTER_CORE"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getTypeFilter()).toHaveValue("ALL");
    expect(getCategoryFilter()).toHaveValue("ALL");
    expect(getDataRows()).toHaveLength(8);
  });

  it("réinitialise depuis l'état sans résultat", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.type(getSearch(), "InexistantXYZ");

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getDataRows()).toHaveLength(8);
  });
});

describe("ClusterClassTable — pagination", () => {
  it("commence à la première page", () => {
    renderTable();

    expect(
      screen.getByText("Page 1 / 2")
    ).toBeInTheDocument();
  });

  it("désactive le bouton précédent initialement", () => {
    renderTable();

    expect(getPreviousButton()).toBeDisabled();
  });

  it("active le bouton suivant", () => {
    renderTable();

    expect(getNextButton()).toBeEnabled();
  });

  it("affiche la première plage", () => {
    renderTable();

    expect(
      screen.getByText("1 – 8 sur 10")
    ).toBeInTheDocument();
  });

  it("accède à la deuxième page", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    expect(
      screen.getByText("Page 2 / 2")
    ).toBeInTheDocument();

    expect(getDataRows()).toHaveLength(2);
  });

  it("affiche la dernière plage", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    expect(
      screen.getByText("9 – 10 sur 10")
    ).toBeInTheDocument();
  });

  it("désactive le bouton suivant sur la dernière page", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    expect(getNextButton()).toBeDisabled();
  });

  it("revient à la première page", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    await user.click(getPreviousButton());

    expect(
      screen.getByText("Page 1 / 2")
    ).toBeInTheDocument();

    expect(getDataRows()).toHaveLength(8);
  });

  it.each([
    [1, 1],
    [8, 1],
    [9, 2],
    [16, 2],
    [17, 3],
    [25, 4],
    [41, 6],
  ])(
    "calcule la pagination pour %i classes",
    (count, pages) => {
      renderTable(createManyPlacements(count));

      expect(
        screen.getByText(`Page 1 / ${pages}`)
      ).toBeInTheDocument();

      expect(getDataRows()).toHaveLength(
        Math.min(8, count)
      );
    }
  );

  it("parcourt plusieurs pages sans duplication", async () => {
    const user = userEvent.setup();

    const placements = createManyPlacements(25);

    renderTable(placements);

    const visited = [];

    for (let page = 1; page <= 4; page++) {
      for (const row of getDataRows()) {
        const cell = within(row).getAllByRole("cell")[0];

        visited.push(
          cell.querySelector("strong").textContent
        );
      }

      if (page < 4) {
        await user.click(getNextButton());
      }
    }

    expect(visited).toHaveLength(25);

    expect(new Set(visited).size).toBe(25);

    expect(visited).toEqual(
      placements.map((placement) => placement.label)
    );
  });

  it("revient à la première page après recherche", async () => {
    const user = userEvent.setup();

    renderTable(createManyPlacements(25));

    await user.click(getNextButton());

    await user.type(getSearch(), "GeneratedClass1");

    expect(
      screen.getByText("Page 1 / 2")
    ).toBeInTheDocument();
  });

  it("revient à la première page après changement de type", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();
  });

  it("revient à la première page après changement de catégorie", async () => {
    const user = userEvent.setup();

    renderTable();

    await user.click(getNextButton());

    await user.selectOptions(
      getCategoryFilter(),
      "CLUSTER_CORE"
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();
  });

  it("désactive les deux boutons avec une seule page", () => {
    renderTable(createManyPlacements(5));

    expect(getPreviousButton()).toBeDisabled();

    expect(getNextButton()).toBeDisabled();
  });
});

describe("ClusterClassTable — états vides", () => {
  it("affiche un message lorsque la liste est vide", () => {
    renderTable([]);

    expect(
      screen.getByText("Aucune classe disponible")
    ).toBeInTheDocument();
  });

  it("affiche zéro classe", () => {
    renderTable([]);

    expect(
      screen.getByText("0 classes")
    ).toBeInTheDocument();
  });

  it("affiche zéro résultat", () => {
    renderTable([]);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("0 résultats sur 0");
  });

  it("ne rend pas de tableau vide", () => {
    renderTable([]);

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("ne rend pas de pagination vide", () => {
    renderTable([]);

    expect(
      screen.queryByRole("button", {
        name: "Page suivante",
      })
    ).not.toBeInTheDocument();
  });

  it("conserve uniquement les options générales", () => {
    renderTable([]);

    expect(
      within(getTypeFilter()).getAllByRole("option")
    ).toHaveLength(1);

    expect(
      within(getCategoryFilter()).getAllByRole("option")
    ).toHaveLength(1);
  });
});

describe("ClusterClassTable — changement de données", () => {
  it("actualise les classes après rerender", () => {
    const { rerender } = renderTable(
      createManyPlacements(3)
    );

    rerender(
      <ClusterClassTable
        placements={createManyPlacements(6)}
      />
    );

    expect(getDataRows()).toHaveLength(6);
  });

  it("corrige une page devenue indisponible", async () => {
    const user = userEvent.setup();

    const { rerender } = renderTable(
      createManyPlacements(25)
    );

    await user.click(getNextButton());
    await user.click(getNextButton());
    await user.click(getNextButton());

    rerender(
      <ClusterClassTable
        placements={createManyPlacements(3)}
      />
    );

    expect(
      screen.getByText("Page 1 / 1")
    ).toBeInTheDocument();

    expect(getDataRows()).toHaveLength(3);
  });

  it("réinitialise un type devenu indisponible", async () => {
    const user = userEvent.setup();

    const { rerender } = renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "CONTROLLER"
    );

    rerender(
      <ClusterClassTable
        placements={createManyPlacements(3)}
      />
    );

    expect(getTypeFilter()).toHaveValue("ALL");

    expect(getDataRows()).toHaveLength(3);
  });

  it("réinitialise une catégorie devenue indisponible", async () => {
    const user = userEvent.setup();

    const { rerender } = renderTable();

    await user.selectOptions(
      getCategoryFilter(),
      "SHARED"
    );

    rerender(
      <ClusterClassTable
        placements={createManyPlacements(3)}
      />
    );

    expect(getCategoryFilter()).toHaveValue("ALL");

    expect(getDataRows()).toHaveLength(3);
  });

  it("gère le passage à une liste vide", () => {
    const { rerender } = renderTable();

    rerender(
      <ClusterClassTable placements={[]} />
    );

    expect(
      screen.getByText("Aucune classe disponible")
    ).toBeInTheDocument();
  });

  it("gère le passage d'une liste vide à une liste remplie", () => {
    const { rerender } = renderTable([]);

    rerender(
      <ClusterClassTable
        placements={getPlacements()}
      />
    );

    expect(getDataRows()).toHaveLength(8);
  });
});

describe("ClusterClassTable — robustesse", () => {
  it("ne modifie pas les placements reçus", async () => {
    const user = userEvent.setup();

    const placements = getPlacements();

    const snapshot = JSON.stringify(placements);

    renderTable(placements);

    await user.type(getSearch(), "User");

    await user.selectOptions(
      getCategoryFilter(),
      "CLUSTER_CORE"
    );

    expect(JSON.stringify(placements)).toBe(snapshot);
  });

  it("affiche un type inconnu sans erreur", () => {
    renderTable([
      {
        ...getPlacements()[0],
        type: "CUSTOM_TYPE",
      },
    ]);

    expect(getDataRows()).toHaveLength(1);
  });

  it("affiche une catégorie inconnue sans erreur", () => {
    renderTable([
      {
        ...getPlacements()[0],
        category: "CUSTOM_CATEGORY",
      },
    ]);

    expect(getDataRows()).toHaveLength(1);
  });

  it("affiche un nom de classe très long", () => {
    const longName = "VeryLongClassName".repeat(20);

    renderTable([
      {
        ...getPlacements()[0],
        label: longName,
      },
    ]);

    expect(
      screen.getByText(longName)
    ).toBeInTheDocument();
  });
});

describe("ClusterClassTable — accessibilité", () => {
  it("associe le champ de recherche à son label", () => {
    renderTable();

    expect(
      screen.getByLabelText("Rechercher une classe")
    ).toBe(getSearch());
  });

  it("associe le filtre de type à son label", () => {
    renderTable();

    expect(
      screen.getByLabelText("Type de classe")
    ).toBe(getTypeFilter());
  });

  it("associe le filtre de catégorie à son label", () => {
    renderTable();

    expect(
      screen.getByLabelText("Catégorie")
    ).toBe(getCategoryFilter());
  });

  it("attribue des identifiants distincts aux tableaux", () => {
    const placements = getPlacements();

    render(
      <>
        <ClusterClassTable
          placements={placements}
          title="Classes affectées"
        />

        <ClusterClassTable
          placements={placements}
          title="Classes partagées"
        />
      </>
    );

    const searches = screen.getAllByRole("searchbox");

    expect(searches).toHaveLength(2);

    expect(searches[0].id).not.toBe(searches[1].id);
  });

  it("maintient des filtres indépendants entre tableaux", async () => {
    const user = userEvent.setup();

    const placements = getPlacements();

    render(
      <>
        <ClusterClassTable
          placements={placements}
          title="Premier tableau"
        />

        <ClusterClassTable
          placements={placements}
          title="Deuxième tableau"
        />
      </>
    );

    const first = screen.getByRole("region", {
      name: "Premier tableau",
    });

    const second = screen.getByRole("region", {
      name: "Deuxième tableau",
    });

    await user.type(
      within(first).getByRole("searchbox"),
      "UserController"
    );

    expect(
      within(first).getByRole("status")
    ).toHaveTextContent("1 résultat sur 10");

    expect(
      within(second).getByRole("status")
    ).toHaveTextContent("10 résultats sur 10");

    expect(
      within(second).getByRole("searchbox")
    ).toHaveValue("");
  });
});
