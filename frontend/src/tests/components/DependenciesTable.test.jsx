import {
  describe,
  it,
  expect,
} from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import DependenciesTable from
  "../../components/analysis/DependenciesTable";

import {
  createAnalysisResult,
  createLargeAnalysis,
  createDependency,
} from "../fixtures/analysisFixtures";

const KIND_LABELS = [
  ["EXTENDS", "Héritage"],
  ["IMPLEMENTS", "Implémentation"],
  ["FIELD", "Attribut"],
  ["PARAMETER", "Paramètre"],
  ["RETURN_TYPE", "Type de retour"],
  ["INSTANTIATION", "Instanciation"],
  ["STATIC_REFERENCE", "Référence statique"],
  ["LOCAL_VARIABLE", "Variable locale"],
  ["USAGE", "Utilisation"],
];

function createAllKindsDependencies() {
  return KIND_LABELS.map(
    ([kind], index) =>
      createDependency(
        `com.example.Source${index + 1}`,
        `com.example.Target${index + 1}`,
        { [kind]: index + 1 }
      )
  );
}

function renderTable(
  dependencies = createAnalysisResult().dependencies
) {
  const user = userEvent.setup();

  const view = render(
    <DependenciesTable
      dependencies={dependencies}
    />
  );

  return {
    ...view,
    user,
    dependencies,
  };
}

function getSearch() {
  return screen.getByRole("searchbox", {
    name: "Rechercher une dépendance",
  });
}

function getKindFilter() {
  return screen.getByRole("combobox", {
    name: "Filtrer par nature de dépendance",
  });
}

function getSort() {
  return screen.getByRole("combobox", {
    name: "Trier les dépendances par poids",
  });
}

function getPageSize() {
  return screen.getByLabelText(
    "Lignes par page :"
  );
}

function getPrevious() {
  return screen.getByRole("button", {
    name: "Page précédente des dépendances",
  });
}

function getNext() {
  return screen.getByRole("button", {
    name: "Page suivante des dépendances",
  });
}

function getRows() {
  const table = screen.queryByRole("table");

  if (!table) {
    return [];
  }

  return within(table)
    .getAllByRole("row")
    .slice(1);
}

function getCells(row) {
  return within(row).getAllByRole("cell");
}

function getWeights() {
  return getRows().map(
    (row) =>
      Number(
        getCells(row)[3].textContent
          .replace(/\s/g, "")
      )
  );
}

function getRelations() {
  return getRows().map((row) => {
    const cells = getCells(row);

    return {
      from: cells[0]
        .querySelector("strong").title,
      to: cells[2]
        .querySelector("strong").title,
      weight: Number(
        cells[3].textContent
          .replace(/\s/g, "")
      ),
    };
  });
}

function getSummaryValue(label) {
  const article = screen
    .getByText(label, {
      exact: true,
      selector: "span",
    })
    .closest("article");

  expect(article).not.toBeNull();

  return article.querySelector("strong");
}

function expectSummary(label, value) {
  expect(
    getSummaryValue(label).textContent
  ).toBe(
    new Intl.NumberFormat("fr-FR")
      .format(value)
  );
}

function expectResults(filtered, total) {
  expect(
    screen.getByText(
      `${filtered} dépendance(s) sur ${total}`
    )
  ).toBeInTheDocument();
}

function expectPagination(range, page) {
  expect(
    screen.getByText(range, {
      selector: ".analysis-pagination-info",
    })
  ).toBeInTheDocument();

  expect(
    screen.getByText(page, {
      selector:
        ".analysis-pagination-controls span",
    })
  ).toBeInTheDocument();
}

describe("DependenciesTable - structure générale", () => {
  it("affiche le titre du tableau", () => {
    renderTable();

    expect(
      screen.getByRole("heading", {
        name: "Dépendances détectées",
      })
    ).toBeInTheDocument();
  });

  it("affiche la description", () => {
    renderTable();

    expect(
      screen.getByText(
        "Relations orientées entre les classes du monolithe."
      )
    ).toBeInTheDocument();
  });

  it("affiche le nombre total de dépendances", () => {
    renderTable();

    expect(
      screen.getByText("6 dépendances", {
        selector: ".analysis-panel-count",
      })
    ).toBeInTheDocument();
  });

  it("affiche les trois cartes statistiques", () => {
    renderTable();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(3);
  });

  it("affiche un tableau", () => {
    renderTable();

    expect(
      screen.getByRole("table")
    ).toBeInTheDocument();
  });

  it("affiche les cinq en-têtes", () => {
    renderTable();

    expect(
      screen.getAllByRole("columnheader")
        .map((item) => item.textContent)
    ).toEqual([
      "Classe source",
      "Relation",
      "Classe cible",
      "Poids",
      "Natures de dépendance",
    ]);
  });

  it("affiche les contrôles de recherche et de filtrage", () => {
    renderTable();

    expect(getSearch()).toBeEnabled();
    expect(getKindFilter()).toBeEnabled();
    expect(getSort()).toBeEnabled();
  });

  it("explique la différence avec le poids de clustering", () => {
    renderTable();

    expect(
      screen.getByText(
        /non le poids de clustering/
      )
    ).toBeInTheDocument();
  });
});

describe("DependenciesTable - statistiques globales", () => {
  it("compte les six relations orientées", () => {
    renderTable();

    expectSummary(
      "Relations orientées",
      6
    );
  });

  it("calcule les dix-sept références", () => {
    renderTable();

    expectSummary(
      "Références détectées",
      17
    );
  });

  it("compte les six natures distinctes", () => {
    renderTable();

    expectSummary(
      "Natures de dépendances",
      6
    );
  });

  it("ne compte pas plusieurs fois une même nature", () => {
    renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        { FIELD: 3 }
      ),
      createDependency(
        "com.example.B",
        "com.example.C",
        { FIELD: 5 }
      ),
    ]);

    expectSummary(
      "Natures de dépendances",
      1
    );

    expectSummary(
      "Références détectées",
      8
    );
  });

  it("affiche les statistiques du grand jeu de données", () => {
    const analysis = createLargeAnalysis();

    renderTable(analysis.dependencies);

    expectSummary(
      "Relations orientées",
      98
    );

    expectSummary(
      "Natures de dépendances",
      2
    );

    expectSummary(
      "Références détectées",
      analysis.dependencies.reduce(
        (sum, item) => sum + item.weight,
        0
      )
    );
  });

  it("conserve les statistiques globales après une recherche", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    expectSummary("Relations orientées", 6);
    expectSummary("Références détectées", 17);
    expectSummary("Natures de dépendances", 6);

    expectResults(2, 6);
  });

  it("conserve les statistiques globales après un filtrage", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getKindFilter(),
      "EXTENDS"
    );

    expectSummary("Relations orientées", 6);
    expectSummary("Références détectées", 17);
    expectSummary("Natures de dépendances", 6);

    expectResults(1, 6);
  });

  it("formate les grands nombres en français", () => {
    renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        { USAGE: 12345 }
      ),
    ]);

    expectSummary(
      "Références détectées",
      12345
    );

    expect(
      getCells(getRows()[0])[3].textContent
    ).toBe(
      new Intl.NumberFormat("fr-FR")
        .format(12345)
    );
  });
});

describe("DependenciesTable - affichage des relations", () => {
  it("affiche les six lignes de la fixture standard", () => {
    renderTable();

    expect(getRows()).toHaveLength(6);
  });

  it("affiche cinq cellules par ligne", () => {
    renderTable();

    for (const row of getRows()) {
      expect(getCells(row)).toHaveLength(5);
    }
  });

  it("affiche les noms simples des classes", () => {
    renderTable();

    const cells = getCells(getRows()[0]);

    expect(cells[0])
      .toHaveTextContent("UtilisateurService");

    expect(cells[2])
      .toHaveTextContent("Utilisateur");
  });

  it("conserve le FQN source", () => {
    const { dependencies } = renderTable();

    const expected = dependencies.find(
      (item) => item.weight === 5
    );

    expect(
      getRelations()[0].from
    ).toBe(expected.from);
  });

  it("conserve le FQN cible", () => {
    const { dependencies } = renderTable();

    const expected = dependencies.find(
      (item) => item.weight === 5
    );

    expect(
      getRelations()[0].to
    ).toBe(expected.to);
  });

  it("affiche le sens de chaque relation", () => {
    renderTable();

    for (const row of getRows()) {
      expect(
        getCells(row)[1]
      ).toHaveTextContent("utilise");
    }
  });

  it("distingue les relations réciproques", () => {
    renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        { FIELD: 2 }
      ),
      createDependency(
        "com.example.B",
        "com.example.A",
        { USAGE: 5 }
      ),
    ]);

    expect(getRelations()).toEqual([
      {
        from: "com.example.B",
        to: "com.example.A",
        weight: 5,
      },
      {
        from: "com.example.A",
        to: "com.example.B",
        weight: 2,
      },
    ]);
  });

  it("distingue les classes de même nom simple", () => {
    renderTable([
      createDependency(
        "com.a.Demo",
        "com.example.Target"
      ),
      createDependency(
        "com.b.Demo",
        "com.example.Target"
      ),
    ]);

    expect(
      getRelations().map((item) => item.from)
    ).toEqual([
      "com.a.Demo",
      "com.b.Demo",
    ]);
  });
});

describe("DependenciesTable - natures de dépendances", () => {
  it.each(KIND_LABELS)(
    "affiche le libellé français de %s",
    (kind, label) => {
      renderTable([
        createDependency(
          "com.example.A",
          "com.example.B",
          { [kind]: 3 }
        ),
      ]);

      const tag = screen.getByTitle(kind);

      expect(tag).toHaveTextContent(
        `${label} : 3`
      );
    }
  );

  it("affiche plusieurs natures pour une relation", () => {
    renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        {
          FIELD: 2,
          USAGE: 3,
          PARAMETER: 1,
        }
      ),
    ]);

    expect(
      screen.getByTitle("FIELD")
    ).toHaveTextContent("Attribut : 2");

    expect(
      screen.getByTitle("USAGE")
    ).toHaveTextContent("Utilisation : 3");

    expect(
      screen.getByTitle("PARAMETER")
    ).toHaveTextContent("Paramètre : 1");
  });

  it("trie les natures par nombre de références décroissant", () => {
    const { container } = renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        {
          FIELD: 1,
          PARAMETER: 3,
          USAGE: 5,
        }
      ),
    ]);

    const kinds = Array.from(
      container.querySelectorAll(
        ".analysis-kind-tag"
      )
    ).map((item) => item.title);

    expect(kinds).toEqual([
      "USAGE",
      "PARAMETER",
      "FIELD",
    ]);
  });

  it("départage les natures de même poids par leur clé", () => {
    const { container } = renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        {
          USAGE: 2,
          PARAMETER: 2,
          FIELD: 2,
        }
      ),
    ]);

    const kinds = Array.from(
      container.querySelectorAll(
        ".analysis-kind-tag"
      )
    ).map((item) => item.title);

    expect(kinds).toEqual([
      "FIELD",
      "PARAMETER",
      "USAGE",
    ]);
  });

  it("affiche une nature inconnue sans perdre son nom", () => {
    renderTable([
      createDependency(
        "com.example.A",
        "com.example.B",
        { CUSTOM_KIND: 4 }
      ),
    ]);

    expect(
      screen.getByTitle("CUSTOM_KIND")
    ).toHaveTextContent("CUSTOM_KIND : 4");
  });

  it("gère une relation sans nature", () => {
    const { container } = renderTable([
      {
        from: "com.example.A",
        to: "com.example.B",
        weight: 0,
        kinds: {},
      },
    ]);

    expect(getRows()).toHaveLength(1);

    expect(
      container.querySelectorAll(
        ".analysis-kind-tag"
      )
    ).toHaveLength(0);

    expectSummary(
      "Natures de dépendances",
      0
    );
  });

  it("gère les natures null", () => {
    renderTable([
      {
        from: "com.example.A",
        to: "com.example.B",
        weight: 0,
        kinds: null,
      },
    ]);

    expect(getRows()).toHaveLength(1);

    expectSummary(
      "Natures de dépendances",
      0
    );
  });

  it("gère les natures absentes", () => {
    renderTable([
      {
        from: "com.example.A",
        to: "com.example.B",
        weight: 0,
      },
    ]);

    expect(getRows()).toHaveLength(1);

    expectSummary(
      "Natures de dépendances",
      0
    );
  });
});

describe("DependenciesTable - recherche", () => {
  it("possède une recherche vide initialement", () => {
    renderTable();

    expect(getSearch()).toHaveValue("");
  });

  it.each([
    ["UtilisateurController", 2],
    ["UtilisateurService", 4],
    ["UtilisateurRepository", 2],
    ["UtilisateurDTO", 2],
    ["com.gestionrdv.backend", 6],
    ["com.gestionrdv.backend.controller", 2],
    ["UTILISATEURDTO", 2],
    ["  UtilisateurDTO  ", 2],
    ["UtilisatéurDTO", 2],
    ["Utilisateur", 6],
    ["ClasseInexistante", 0],
  ])(
    "recherche %s et retourne %s relations",
    async (query, expected) => {
      const { user } = renderTable();

      await user.type(getSearch(), query);

      expect(getRows()).toHaveLength(expected);
      expectResults(expected, 6);
    }
  );

  it("restaure les résultats après effacement de la recherche", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    expect(getRows()).toHaveLength(2);

    await user.clear(getSearch());

    expect(getRows()).toHaveLength(6);
    expectResults(6, 6);
  });

  it("ne recherche pas dans les libellés des natures", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Instanciation"
    );

    expectResults(0, 6);
    expect(getRows()).toHaveLength(0);
  });
});

describe("DependenciesTable - filtrage par nature", () => {
  it("sélectionne toutes les natures par défaut", () => {
    renderTable();

    expect(getKindFilter()).toHaveValue("ALL");
  });

  it("affiche uniquement les natures disponibles", () => {
    renderTable();

    const values = within(getKindFilter())
      .getAllByRole("option")
      .map((item) => item.value);

    expect(values).toHaveLength(7);

    expect(values).toContain("ALL");
    expect(values).toContain("FIELD");
    expect(values).toContain("USAGE");

    expect(values).not.toContain("IMPLEMENTS");
    expect(values).not.toContain("LOCAL_VARIABLE");
    expect(values).not.toContain("STATIC_REFERENCE");
  });

  it("trie les options par libellé français", () => {
    renderTable(createAllKindsDependencies());

    const actual = within(getKindFilter())
      .getAllByRole("option")
      .slice(1)
      .map((item) => item.textContent);

    const expected = KIND_LABELS
      .map(([, label]) => label)
      .sort((a, b) => a.localeCompare(b));

    expect(actual).toEqual(expected);
  });

  it.each(KIND_LABELS)(
    "filtre correctement la nature %s",
    async (kind) => {
      const { user } = renderTable(
        createAllKindsDependencies()
      );

      await user.selectOptions(
        getKindFilter(),
        kind
      );

      expectResults(1, 9);
      expect(getRows()).toHaveLength(1);

      expect(
        screen.getByTitle(kind)
      ).toBeInTheDocument();
    }
  );

  it("inclut une relation possédant plusieurs natures", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    expectResults(2, 6);

    for (const row of getRows()) {
      expect(
        within(row).getByTitle("FIELD")
      ).toBeInTheDocument();
    }
  });

  it("restaure toutes les relations après sélection de ALL", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getKindFilter(),
      "EXTENDS"
    );

    expectResults(1, 6);

    await user.selectOptions(
      getKindFilter(),
      "ALL"
    );

    expectResults(6, 6);
  });
});

describe("DependenciesTable - tri", () => {
  it("sélectionne le poids décroissant par défaut", () => {
    renderTable();

    expect(getSort()).toHaveValue("DESC");
  });

  it("trie initialement les poids par ordre décroissant", () => {
    renderTable();

    expect(getWeights()).toEqual([
      5, 4, 3, 3, 1, 1,
    ]);
  });

  it("trie les poids par ordre croissant", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    expect(getWeights()).toEqual([
      1, 1, 3, 3, 4, 5,
    ]);
  });

  it("restaure le tri décroissant", async () => {
    const { user } = renderTable();

    await user.selectOptions(getSort(), "ASC");
    await user.selectOptions(getSort(), "DESC");

    expect(getWeights()).toEqual([
      5, 4, 3, 3, 1, 1,
    ]);
  });

  it.each(["ASC", "DESC"])(
    "départage les poids égaux par FQN source en mode %s",
    async (order) => {
      const { user } = renderTable([
        createDependency(
          "com.z.Source",
          "com.example.Target"
        ),
        createDependency(
          "com.a.Source",
          "com.example.Target"
        ),
      ]);

      await user.selectOptions(
        getSort(),
        order
      );

      expect(
        getRelations().map((item) => item.from)
      ).toEqual([
        "com.a.Source",
        "com.z.Source",
      ]);
    }
  );

  it.each(["ASC", "DESC"])(
    "départage les sources et poids égaux par FQN cible en mode %s",
    async (order) => {
      const { user } = renderTable([
        createDependency(
          "com.example.Source",
          "com.z.Target"
        ),
        createDependency(
          "com.example.Source",
          "com.a.Target"
        ),
      ]);

      await user.selectOptions(
        getSort(),
        order
      );

      expect(
        getRelations().map((item) => item.to)
      ).toEqual([
        "com.a.Target",
        "com.z.Target",
      ]);
    }
  );

  it("ne modifie pas le tableau original", async () => {
    const dependencies =
      createAnalysisResult().dependencies;

    const before = JSON.stringify(dependencies);

    const { user } = renderTable(dependencies);

    await user.selectOptions(getSort(), "ASC");

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    expect(
      JSON.stringify(dependencies)
    ).toBe(before);
  });
});

describe("DependenciesTable - recherche combinée et réinitialisation", () => {
  it("combine la recherche et le filtre", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurController"
    );

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    expectResults(1, 6);
    expect(getRows()).toHaveLength(1);
  });

  it("combine les trois critères", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurService"
    );

    await user.selectOptions(
      getKindFilter(),
      "USAGE"
    );

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    expectResults(3, 6);

    expect(getWeights()).toEqual([
      3, 4, 5,
    ]);
  });

  it("affiche un état vide pour des critères incompatibles", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurController"
    );

    await user.selectOptions(
      getKindFilter(),
      "EXTENDS"
    );

    expectResults(0, 6);

    expect(
      screen.getByRole("heading", {
        name: "Aucune dépendance trouvée",
      })
    ).toBeInTheDocument();
  });

  it("masque le bouton de réinitialisation initialement", () => {
    renderTable();

    expect(
      screen.queryByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    ).not.toBeInTheDocument();
  });

  it("affiche le bouton après une recherche", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Utilisateur"
    );

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("affiche le bouton après un changement de tri", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("réinitialise la recherche, le filtre et le tri", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurService"
    );

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getKindFilter()).toHaveValue("ALL");
    expect(getSort()).toHaveValue("DESC");

    expectResults(6, 6);
  });

  it("réinitialise les critères depuis l'état vide", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Inexistant"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(getSearch()).toHaveValue("");
    expectResults(6, 6);
    expect(getRows()).toHaveLength(6);
  });
});

describe("DependenciesTable - pagination", () => {
  it("affiche dix lignes par défaut", () => {
    renderTable(
      createLargeAnalysis().dependencies
    );

    expect(getPageSize()).toHaveValue("10");
    expect(getRows()).toHaveLength(10);
  });

  it("calcule dix pages pour 98 dépendances", () => {
    renderTable(
      createLargeAnalysis().dependencies
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );
  });

  it("désactive le bouton précédent sur la première page", () => {
    renderTable(
      createLargeAnalysis().dependencies
    );

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeEnabled();
  });

  it("accède à la deuxième page", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    expectPagination(
      "11–20 sur 98",
      "2 / 10"
    );

    expect(getRows()).toHaveLength(10);
  });

  it("affiche des relations différentes sur la page suivante", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    const firstPage = getRelations();

    await user.click(getNext());

    expect(getRelations()).not.toEqual(
      firstPage
    );
  });

  it("revient à la première page", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());
    await user.click(getPrevious());

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );

    expect(getPrevious()).toBeDisabled();
  });

  it("affiche les huit dernières relations", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    for (let index = 0; index < 9; index++) {
      await user.click(getNext());
    }

    expectPagination(
      "91–98 sur 98",
      "10 / 10"
    );

    expect(getRows()).toHaveLength(8);
    expect(getNext()).toBeDisabled();
  });

  it.each([
    ["20", 20, "1–20 sur 98", "1 / 5"],
    ["50", 50, "1–50 sur 98", "1 / 2"],
  ])(
    "permet une taille de page de %s",
    async (size, count, range, page) => {
      const { user } = renderTable(
        createLargeAnalysis().dependencies
      );

      await user.selectOptions(
        getPageSize(),
        size
      );

      expect(getRows()).toHaveLength(count);
      expectPagination(range, page);
    }
  );

  it("affiche 48 relations sur la deuxième page de taille 50", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.selectOptions(
      getPageSize(),
      "50"
    );

    await user.click(getNext());

    expectPagination(
      "51–98 sur 98",
      "2 / 2"
    );

    expect(getRows()).toHaveLength(48);
    expect(getNext()).toBeDisabled();
  });

  it("revient à la première page après changement de taille", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    await user.selectOptions(
      getPageSize(),
      "20"
    );

    expectPagination(
      "1–20 sur 98",
      "1 / 5"
    );
  });

  it("revient à la première page après une recherche", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    await user.type(
      getSearch(),
      "com.example"
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );
  });

  it("revient à la première page après un filtrage", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );
  });

  it("revient à la première page après un changement de tri", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );
  });

  it("revient à la première page après réinitialisation", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    await user.click(getNext());

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );
  });

  it("conserve la taille de page après réinitialisation", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.selectOptions(
      getPageSize(),
      "20"
    );

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expect(getPageSize()).toHaveValue("20");

    expectPagination(
      "1–20 sur 98",
      "1 / 5"
    );
  });

  it("désactive les deux boutons pour une seule page", () => {
    renderTable();

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeDisabled();

    expectPagination(
      "1–6 sur 6",
      "1 / 1"
    );
  });
});

describe("DependenciesTable - états vides", () => {
  it("affiche un état vide sans dépendance", () => {
    renderTable([]);

    expect(
      screen.getByRole("heading", {
        name: "Aucune dépendance trouvée",
      })
    ).toBeInTheDocument();
  });

  it("gère la propriété dependencies absente", () => {
    render(<DependenciesTable />);

    expectResults(0, 0);
    expect(getRows()).toHaveLength(0);
  });

  it("affiche les trois statistiques à zéro", () => {
    renderTable([]);

    expectSummary("Relations orientées", 0);
    expectSummary("Références détectées", 0);
    expectSummary("Natures de dépendances", 0);
  });

  it("masque le tableau lorsqu'il est vide", () => {
    renderTable([]);

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("masque les contrôles de pagination sans résultat", () => {
    renderTable([]);

    expect(
      screen.queryByLabelText(
        "Lignes par page :"
      )
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: "Page suivante des dépendances",
      })
    ).not.toBeInTheDocument();
  });

  it("ne propose que toutes les natures sans dépendance", () => {
    renderTable([]);

    expect(
      within(getKindFilter())
        .getAllByRole("option")
    ).toHaveLength(1);

    expect(getKindFilter()).toHaveValue("ALL");
  });

  it("conserve les statistiques lorsqu'une recherche ne retourne rien", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Inexistant"
    );

    expectResults(0, 6);

    expectSummary("Relations orientées", 6);
    expectSummary("Références détectées", 17);
    expectSummary("Natures de dépendances", 6);
  });
});

describe("DependenciesTable - mise à jour des données", () => {
  it("actualise le tableau lorsque les dépendances changent", () => {
    const { rerender } = renderTable();

    rerender(
      <DependenciesTable
        dependencies={[
          createDependency(
            "com.example.NewSource",
            "com.example.NewTarget",
            { FIELD: 7 }
          ),
        ]}
      />
    );

    expect(getRows()).toHaveLength(1);

    expect(getRelations()).toEqual([
      {
        from: "com.example.NewSource",
        to: "com.example.NewTarget",
        weight: 7,
      },
    ]);
  });

  it("recalcule les statistiques après mise à jour", () => {
    const { rerender } = renderTable();

    rerender(
      <DependenciesTable
        dependencies={[
          createDependency(
            "com.example.A",
            "com.example.B",
            { FIELD: 8, USAGE: 2 }
          ),
        ]}
      />
    );

    expectSummary("Relations orientées", 1);
    expectSummary("Références détectées", 10);
    expectSummary("Natures de dépendances", 2);
  });

  it("actualise les natures disponibles", () => {
    const { rerender } = renderTable();

    rerender(
      <DependenciesTable
        dependencies={[
          createDependency(
            "com.example.A",
            "com.example.B",
            { IMPLEMENTS: 1 }
          ),
        ]}
      />
    );

    const values = within(getKindFilter())
      .getAllByRole("option")
      .map((item) => item.value);

    expect(values).toEqual([
      "ALL",
      "IMPLEMENTS",
    ]);
  });

  it("conserve une recherche lors de la mise à jour", async () => {
    const { user, rerender } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    rerender(
      <DependenciesTable
        dependencies={[
          createDependency(
            "com.example.A",
            "com.example.UtilisateurDTO"
          ),
          createDependency(
            "com.example.B",
            "com.example.C"
          ),
        ]}
      />
    );

    expect(getSearch()).toHaveValue(
      "UtilisateurDTO"
    );

    expectResults(1, 2);
  });

  it("conserve un filtre encore disponible", async () => {
    const { user, rerender } = renderTable();

    await user.selectOptions(
      getKindFilter(),
      "FIELD"
    );

    rerender(
      <DependenciesTable
        dependencies={[
          createDependency(
            "com.example.A",
            "com.example.B",
            { FIELD: 1 }
          ),
          createDependency(
            "com.example.B",
            "com.example.C",
            { USAGE: 1 }
          ),
        ]}
      />
    );

    expect(getKindFilter()).toHaveValue("FIELD");
    expectResults(1, 2);
  });

  it("affiche une page valide lorsque les données diminuent", async () => {
    const { user, rerender } = renderTable(
      createLargeAnalysis().dependencies
    );

    await user.click(getNext());

    rerender(
      <DependenciesTable
        dependencies={
          createAnalysisResult().dependencies
        }
      />
    );

    expectPagination(
      "1–6 sur 6",
      "1 / 1"
    );

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeDisabled();
  });

  it("passe correctement à un état vide", () => {
    const { rerender } = renderTable();

    rerender(
      <DependenciesTable dependencies={[]} />
    );

    expectResults(0, 0);
    expect(getRows()).toHaveLength(0);
  });

  it("restaure le tableau après un état vide", () => {
    const { rerender } = renderTable([]);

    rerender(
      <DependenciesTable
        dependencies={
          createAnalysisResult().dependencies
        }
      />
    );

    expectResults(6, 6);
    expect(getRows()).toHaveLength(6);
  });
});

describe("DependenciesTable - accessibilité", () => {
  it("possède un nom accessible pour la recherche", () => {
    renderTable();

    expect(getSearch()).toHaveAccessibleName(
      "Rechercher une dépendance"
    );
  });

  it("possède un nom accessible pour le filtre", () => {
    renderTable();

    expect(getKindFilter()).toHaveAccessibleName(
      "Filtrer par nature de dépendance"
    );
  });

  it("possède un nom accessible pour le tri", () => {
    renderTable();

    expect(getSort()).toHaveAccessibleName(
      "Trier les dépendances par poids"
    );
  });

  it("indique le tri décroissant avec aria-sort", () => {
    renderTable();

    expect(
      screen.getByRole("columnheader", {
        name: "Poids",
      })
    ).toHaveAttribute(
      "aria-sort",
      "descending"
    );
  });

  it("actualise aria-sort après changement de tri", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getSort(),
      "ASC"
    );

    expect(
      screen.getByRole("columnheader", {
        name: "Poids",
      })
    ).toHaveAttribute(
      "aria-sort",
      "ascending"
    );
  });

  it("déclare les en-têtes comme colonnes", () => {
    renderTable();

    for (
      const header of
      screen.getAllByRole("columnheader")
    ) {
      expect(header).toHaveAttribute(
        "scope",
        "col"
      );
    }
  });

  it("annonce les changements du nombre de résultats", async () => {
    const { user, container } = renderTable();

    const results = container.querySelector(
      ".analysis-results-count"
    );

    expect(results).toHaveAttribute(
      "aria-live",
      "polite"
    );

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    expect(results).toHaveTextContent(
      "2 dépendance(s) sur 6"
    );
  });

  it("associe le libellé à la taille de page", () => {
    renderTable();

    expect(getPageSize()).toHaveAttribute(
      "id",
      "dependencies-page-size"
    );
  });

  it("masque les icônes décoratives", () => {
    const { container } = renderTable();

    const icons =
      container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("permet la navigation avec la touche Entrée", async () => {
    const { user } = renderTable(
      createLargeAnalysis().dependencies
    );

    getNext().focus();

    expect(getNext()).toHaveFocus();

    await user.keyboard("{Enter}");

    expectPagination(
      "11–20 sur 98",
      "2 / 10"
    );
  });
});
describe("DependenciesTable - régression des états obsolètes", () => {
  it("réinitialise une nature devenue indisponible", async () => {
    const { user, rerender, dependencies } =
      renderTable();

    await user.selectOptions(
      getKindFilter(),
      "EXTENDS"
    );

    expectResults(1, 6);

    const remainingDependencies =
      dependencies.filter(
        (item) =>
          !Object.hasOwn(
            item.kinds,
            "EXTENDS"
          )
      );

    rerender(
      <DependenciesTable
        dependencies={remainingDependencies}
      />
    );

    expect(getKindFilter()).toHaveValue("ALL");

    expectResults(5, 5);

    expect(getRows()).toHaveLength(5);
  });

  it("ne réactive pas une ancienne nature après restauration des données", async () => {
    const { user, rerender, dependencies } =
      renderTable();

    await user.selectOptions(
      getKindFilter(),
      "EXTENDS"
    );

    rerender(
      <DependenciesTable
        dependencies={dependencies.filter(
          (item) =>
            !Object.hasOwn(
              item.kinds,
              "EXTENDS"
            )
        )}
      />
    );

    rerender(
      <DependenciesTable
        dependencies={dependencies}
      />
    );

    expect(getKindFilter()).toHaveValue("ALL");

    expectResults(6, 6);

    expect(getRows()).toHaveLength(6);
  });

  it("conserve la page corrigée après restauration des dépendances", async () => {
    const { user, rerender, dependencies } =
      renderTable(
        createLargeAnalysis().dependencies
      );

    for (let index = 0; index < 4; index++) {
      await user.click(getNext());
    }

    expectPagination(
      "41–50 sur 98",
      "5 / 10"
    );

    rerender(
      <DependenciesTable
        dependencies={dependencies.slice(0, 6)}
      />
    );

    expectPagination(
      "1–6 sur 6",
      "1 / 1"
    );

    rerender(
      <DependenciesTable
        dependencies={dependencies}
      />
    );

    expectPagination(
      "1–10 sur 98",
      "1 / 10"
    );

    expect(getRows()).toHaveLength(10);

    expect(getPrevious()).toBeDisabled();
  });
});