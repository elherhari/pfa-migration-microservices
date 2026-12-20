import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ClassesTable from
  "../../components/analysis/ClassesTable";

import {
  createAnalysisResult,
  createLargeAnalysis,
  createClassInfo,
} from "../fixtures/analysisFixtures";

function renderTable(overrides = {}) {
  const props = {
    classes: createAnalysisResult().classes,
    selectedClassId: null,
    onSelectClass: vi.fn(),
    ...overrides,
  };

  const user = userEvent.setup();

  const view = render(
    <ClassesTable {...props} />
  );

  return {
    ...view,
    user,
    props,
    onSelectClass: props.onSelectClass,
  };
}

function renderLargeTable(overrides = {}) {
  return renderTable({
    classes: createLargeAnalysis().classes,
    ...overrides,
  });
}

function getSearch() {
  return screen.getByRole("searchbox", {
    name: "Rechercher une classe",
  });
}

function getTypeFilter() {
  return screen.getByRole("combobox", {
    name: "Filtrer par type de classe",
  });
}

function getPageSize() {
  return screen.getByRole("combobox", {
    name: "Lignes par page :",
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

function getRows() {
  const table = screen.queryByRole("table");

  if (!table) {
    return [];
  }

  return within(table)
    .getAllByRole("row")
    .slice(1);
}

function getNames() {
  return getRows().map((row) =>
    row.querySelector(
      ".analysis-class-name strong"
    ).textContent
  );
}

function getRow(name) {
  const row = screen
    .getByText(name, {
      exact: true,
      selector: "strong",
    })
    .closest("tr");

  expect(row).not.toBeNull();

  return row;
}

function getDetailsButton(fqn) {
  return screen.getByRole("button", {
    name: `Voir les détails de ${fqn}`,
  });
}

function expectResults(filtered, total) {
  expect(
    screen.getByText(
      `${filtered} classe(s) sur ${total}`
    )
  ).toBeInTheDocument();
}

describe("ClassesTable - structure générale", () => {
  it("affiche le titre du panneau", () => {
    renderTable();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Classes détectées",
      })
    ).toBeInTheDocument();
  });

  it("affiche la description du panneau", () => {
    renderTable();

    expect(
      screen.getByText(
        "Explorez les classes Java identifiées dans le code source."
      )
    ).toBeInTheDocument();
  });

  it("affiche le nombre total de classes", () => {
    renderTable();

    expect(
      screen.getByText("5 classes")
    ).toBeInTheDocument();
  });

  it("affiche les six colonnes attendues", () => {
    renderTable();

    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.textContent);

    expect(headers).toEqual([
      "Classe",
      "Type",
      "Nature",
      "Méthodes",
      "Lignes",
      "Détails",
    ]);
  });

  it("affiche les cinq classes de la fixture standard", () => {
    renderTable();

    expect(getRows()).toHaveLength(5);
  });

  it("affiche le compteur de résultats initial", () => {
    renderTable();

    expectResults(5, 5);
  });

  it("initialise la recherche avec une valeur vide", () => {
    renderTable();

    expect(getSearch()).toHaveValue("");
  });

  it("sélectionne tous les types par défaut", () => {
    renderTable();

    expect(getTypeFilter()).toHaveValue("ALL");
  });
});

describe("ClassesTable - données des classes", () => {
  it("affiche les informations du contrôleur", () => {
    renderTable();

    const cells = within(
      getRow("UtilisateurController")
    ).getAllByRole("cell");

    expect(cells[0]).toHaveTextContent(
      "UtilisateurController"
    );

    expect(cells[0]).toHaveTextContent(
      "com.gestionrdv.backend.controller"
    );

    expect(cells[1]).toHaveTextContent("Controller");
    expect(cells[2]).toHaveTextContent("class");
    expect(cells[3]).toHaveTextContent("5");
    expect(cells[4]).toHaveTextContent("108");
  });

  it("affiche la nature interface du repository", () => {
    renderTable();

    expect(
      within(getRow("UtilisateurRepository"))
        .getByText("interface")
    ).toBeInTheDocument();
  });

  it("affiche les nombres de méthodes et de lignes", () => {
    renderTable();

    const cells = within(
      getRow("UtilisateurService")
    ).getAllByRole("cell");

    expect(cells[3].textContent).toBe("8");
    expect(cells[4].textContent).toBe("150");
  });

  it("affiche le package par défaut", () => {
    renderTable({
      classes: [
        createClassInfo({
          simpleName: "Main",
          packageName: "",
          fqn: "Main",
          filePath: "src/main/java/Main.java",
        }),
      ],
    });

    expect(
      screen.getByText("Package par défaut")
    ).toBeInTheDocument();
  });

  it("affiche une catégorie inconnue", () => {
    renderTable({
      classes: [
        createClassInfo({
          type: "CUSTOM_TYPE",
        }),
      ],
    });

    expect(
      within(getRows()[0])
        .getByText("CUSTOM_TYPE")
    ).toBeInTheDocument();
  });

  it("affiche les grands nombres au format français", () => {
    renderTable({
      classes: [
        createClassInfo({
          methodCount: 1234,
          lineCount: 12345,
        }),
      ],
    });

    const cells = within(
      getRows()[0]
    ).getAllByRole("cell");

    const formatter =
      new Intl.NumberFormat("fr-FR");

    expect(cells[3].textContent).toBe(
      formatter.format(1234)
    );

    expect(cells[4].textContent).toBe(
      formatter.format(12345)
    );
  });

  it("affiche les valeurs numériques nulles", () => {
    renderTable({
      classes: [
        createClassInfo({
          methodCount: 0,
          lineCount: 0,
        }),
      ],
    });

    const cells = within(
      getRows()[0]
    ).getAllByRole("cell");

    expect(cells[3].textContent).toBe("0");
    expect(cells[4].textContent).toBe("0");
  });
});

describe("ClassesTable - tri", () => {
  it("trie les classes alphabétiquement", () => {
    renderTable();

    expect(getNames()).toEqual([
      "Utilisateur",
      "UtilisateurController",
      "UtilisateurDTO",
      "UtilisateurRepository",
      "UtilisateurService",
    ]);
  });

  it("utilise le FQN pour départager les noms identiques", () => {
    renderTable({
      classes: [
        createClassInfo({
          simpleName: "Demo",
          packageName: "com.z",
        }),
        createClassInfo({
          simpleName: "Demo",
          packageName: "com.a",
        }),
      ],
    });

    const packages = getRows().map((row) =>
      row.querySelector(
        ".analysis-class-name span"
      ).textContent
    );

    expect(packages).toEqual([
      "com.a",
      "com.z",
    ]);
  });

  it("ne modifie pas l'ordre du tableau reçu", () => {
    const classes = createAnalysisResult().classes;

    const initialOrder = classes.map(
      (item) => item.fqn
    );

    renderTable({ classes });

    expect(
      classes.map((item) => item.fqn)
    ).toEqual(initialOrder);
  });
});

describe("ClassesTable - recherche", () => {
  it.each([
    ["UtilisateurService", "UtilisateurService"],
    ["controller", "UtilisateurController"],
    ["UTILISATEURDTO", "UtilisateurDTO"],
    ["  repository  ", "UtilisateurRepository"],
    ["RestController", "UtilisateurController"],
    ["RequestMapping", "UtilisateurController"],
    ["interface", "UtilisateurRepository"],
    ["UtilisateurDTO.java", "UtilisateurDTO"],
    [
      "com.gestionrdv.backend.entity",
      "Utilisateur",
    ],
  ])(
    "recherche %s et affiche %s",
    async (query, expectedName) => {
      const { user } = renderTable();

      await user.type(getSearch(), query);

      expect(getNames()).toEqual([
        expectedName,
      ]);

      expectResults(1, 5);
    }
  );

  it("ignore les différences d'accents", async () => {
    const { user } = renderTable({
      classes: [
        createClassInfo({
          simpleName: "ÉvaluationService",
        }),
      ],
    });

    await user.type(
      getSearch(),
      "evaluation"
    );

    expect(getNames()).toEqual([
      "ÉvaluationService",
    ]);
  });

  it("affiche plusieurs résultats correspondants", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Utilisateur"
    );

    expect(getRows()).toHaveLength(5);
    expectResults(5, 5);
  });

  it("affiche un état vide sans correspondance", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "ClasseInexistante"
    );

    expect(getRows()).toHaveLength(0);

    expect(
      screen.getByRole("heading", {
        name: "Aucune classe trouvée",
      })
    ).toBeInTheDocument();

    expectResults(0, 5);
  });

  it("restaure les résultats lorsque la recherche est effacée", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    expect(getRows()).toHaveLength(1);

    await user.clear(getSearch());

    expect(getRows()).toHaveLength(5);
  });

  it("traite une recherche composée uniquement d'espaces", async () => {
    const { user } = renderTable();

    await user.type(getSearch(), "   ");

    expect(getRows()).toHaveLength(5);
  });

  it("ne déclenche pas la sélection pendant la recherche", async () => {
    const { user, onSelectClass } =
      renderTable();

    await user.type(
      getSearch(),
      "UtilisateurService"
    );

    expect(onSelectClass).not.toHaveBeenCalled();
  });
});

describe("ClassesTable - filtrage par type", () => {
  it("affiche uniquement les types disponibles", () => {
    renderTable();

    const values = within(getTypeFilter())
      .getAllByRole("option")
      .map((option) => option.value);

    expect(values).toEqual([
      "ALL",
      "CONTROLLER",
      "DTO",
      "ENTITY",
      "REPOSITORY",
      "SERVICE",
    ]);
  });

  it.each([
    ["CONTROLLER", "UtilisateurController"],
    ["DTO", "UtilisateurDTO"],
    ["ENTITY", "Utilisateur"],
    ["REPOSITORY", "UtilisateurRepository"],
    ["SERVICE", "UtilisateurService"],
  ])(
    "filtre correctement le type %s",
    async (type, expectedName) => {
      const { user } = renderTable();

      await user.selectOptions(
        getTypeFilter(),
        type
      );

      expect(getNames()).toEqual([
        expectedName,
      ]);

      expectResults(1, 5);
    }
  );

  it("restaure toutes les classes avec ALL", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    await user.selectOptions(
      getTypeFilter(),
      "ALL"
    );

    expect(getRows()).toHaveLength(5);
  });

  it("ne duplique pas les options de type", () => {
    renderLargeTable();

    const options = within(getTypeFilter())
      .getAllByRole("option");

    expect(options).toHaveLength(10);

    expect(
      new Set(options.map((item) => item.value))
        .size
    ).toBe(10);
  });

  it("affiche toutes les classes d'un même type", async () => {
    const { user } = renderLargeTable();

    await user.selectOptions(
      getTypeFilter(),
      "CONTROLLER"
    );

    expect(getRows()).toHaveLength(8);
    expectResults(8, 41);
  });
});

describe("ClassesTable - recherche combinée et réinitialisation", () => {
  it("combine la recherche et le filtre", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Utilisateur"
    );

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    expect(getNames()).toEqual([
      "UtilisateurService",
    ]);
  });

  it("affiche zéro résultat si les critères sont incompatibles", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "UtilisateurDTO"
    );

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    expectResults(0, 5);

    expect(
      screen.getByText("Aucune classe trouvée")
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

    await user.type(getSearch(), "DTO");

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("affiche le bouton après un filtrage", async () => {
    const { user } = renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    expect(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    ).toBeInTheDocument();
  });

  it("réinitialise simultanément les deux critères", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Utilisateur"
    );

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser",
        exact: true,
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getTypeFilter()).toHaveValue("ALL");
    expect(getRows()).toHaveLength(5);
  });

  it("réinitialise depuis l'état sans résultat", async () => {
    const { user } = renderTable();

    await user.type(
      getSearch(),
      "Inexistante"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Réinitialiser les filtres",
      })
    );

    expect(getSearch()).toHaveValue("");
    expect(getRows()).toHaveLength(5);
  });
});

describe("ClassesTable - pagination", () => {
  it("affiche dix classes par défaut", () => {
    renderLargeTable();

    expect(getRows()).toHaveLength(10);
    expect(getPageSize()).toHaveValue("10");
  });

  it("affiche les informations de la première page", () => {
    renderLargeTable();

    expect(
      screen.getByText("1–10 sur 41")
    ).toBeInTheDocument();

    expect(
      screen.getByText("1 / 5")
    ).toBeInTheDocument();
  });

  it("désactive le bouton précédent sur la première page", () => {
    renderLargeTable();

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeEnabled();
  });

  it("navigue vers la deuxième page", async () => {
    const { user } = renderLargeTable();

    await user.click(getNext());

    expect(
      screen.getByText("11–20 sur 41")
    ).toBeInTheDocument();

    expect(
      screen.getByText("2 / 5")
    ).toBeInTheDocument();

    expect(getPrevious()).toBeEnabled();
  });

  it("revient à la première page", async () => {
    const { user } = renderLargeTable();

    await user.click(getNext());
    await user.click(getPrevious());

    expect(
      screen.getByText("1 / 5")
    ).toBeInTheDocument();

    expect(getPrevious()).toBeDisabled();
  });

  it("affiche des classes différentes sur deux pages successives", async () => {
    const { user } = renderLargeTable();

    const firstPage = getNames();

    await user.click(getNext());

    const secondPage = getNames();

    expect(
      secondPage.some(
        (name) => firstPage.includes(name)
      )
    ).toBe(false);
  });

  it("affiche une seule classe sur la dernière page", async () => {
    const { user } = renderLargeTable();

    for (let index = 0; index < 4; index++) {
      await user.click(getNext());
    }

    expect(getRows()).toHaveLength(1);

    expect(
      screen.getByText("41–41 sur 41")
    ).toBeInTheDocument();

    expect(
      screen.getByText("5 / 5")
    ).toBeInTheDocument();

    expect(getNext()).toBeDisabled();
  });

  it("ne dépasse pas la dernière page", async () => {
    const { user } = renderLargeTable();

    for (let index = 0; index < 4; index++) {
      await user.click(getNext());
    }

    await user.click(getNext());

    expect(
      screen.getByText("5 / 5")
    ).toBeInTheDocument();
  });

  it("désactive les deux boutons pour une page unique", () => {
    renderTable();

    expect(getPrevious()).toBeDisabled();
    expect(getNext()).toBeDisabled();
  });

  it("propose les tailles 10, 20 et 50", () => {
    renderLargeTable();

    const options = within(getPageSize())
      .getAllByRole("option")
      .map((option) => option.value);

    expect(options).toEqual([
      "10",
      "20",
      "50",
    ]);
  });

  it("affiche vingt classes par page", async () => {
    const { user } = renderLargeTable();

    await user.selectOptions(
      getPageSize(),
      "20"
    );

    expect(getRows()).toHaveLength(20);

    expect(
      screen.getByText("1 / 3")
    ).toBeInTheDocument();
  });

  it("affiche toutes les classes avec une taille de cinquante", async () => {
    const { user } = renderLargeTable();

    await user.selectOptions(
      getPageSize(),
      "50"
    );

    expect(getRows()).toHaveLength(41);

    expect(
      screen.getByText("1–41 sur 41")
    ).toBeInTheDocument();

    expect(getNext()).toBeDisabled();
  });

  it("revient à la première page après changement de taille", async () => {
    const { user } = renderLargeTable();

    await user.click(getNext());
    await user.click(getNext());

    await user.selectOptions(
      getPageSize(),
      "20"
    );

    expect(
      screen.getByText("1 / 3")
    ).toBeInTheDocument();
  });

  it("revient à la première page après une recherche", async () => {
    const { user } = renderLargeTable();

    await user.click(getNext());

    await user.type(
      getSearch(),
      "CONTROLLER"
    );

    expect(getRows()).toHaveLength(8);

    expect(
      screen.getByText("1 / 1")
    ).toBeInTheDocument();
  });

  it("revient à la première page après un filtrage", async () => {
    const { user } = renderLargeTable();

    await user.click(getNext());

    await user.selectOptions(
      getTypeFilter(),
      "ENTITY"
    );

    expect(getRows()).toHaveLength(8);

    expect(
      screen.getByText("1 / 1")
    ).toBeInTheDocument();
  });

  it("parcourt toutes les classes sans doublon ni omission", async () => {
    const { user, props } =
      renderLargeTable();

    const names = [];

    for (let page = 1; page <= 5; page++) {
      names.push(...getNames());

      if (page < 5) {
        await user.click(getNext());
      }
    }

    expect(names).toHaveLength(41);
    expect(new Set(names).size).toBe(41);

    expect([...names].sort()).toEqual(
      props.classes
        .map((item) => item.simpleName)
        .sort()
    );
  });
});

describe("ClassesTable - sélection", () => {
  it("affiche un bouton de détails par classe", () => {
    renderTable();

    expect(
      screen.getAllByRole("button", {
        name: /^Voir les détails de /,
      })
    ).toHaveLength(5);
  });

  it("transmet le FQN exact au callback", async () => {
    const {
      user,
      props,
      onSelectClass,
    } = renderTable();

    const target = props.classes.find(
      (item) => item.type === "SERVICE"
    );

    await user.click(
      getDetailsButton(target.fqn)
    );

    expect(onSelectClass)
      .toHaveBeenCalledExactlyOnceWith(
        target.fqn
      );
  });

  it("met en évidence la classe sélectionnée", () => {
    const classes =
      createAnalysisResult().classes;

    const target = classes.find(
      (item) => item.type === "SERVICE"
    );

    renderTable({
      classes,
      selectedClassId: target.fqn,
    });

    expect(
      getRow(target.simpleName)
    ).toHaveClass("analysis-row-selected");
  });

  it("ne sélectionne aucune classe initialement", () => {
    renderTable();

    for (const row of getRows()) {
      expect(row).not.toHaveClass(
        "analysis-row-selected"
      );
    }
  });

  it("indique la sélection avec aria-pressed", () => {
    const classes =
      createAnalysisResult().classes;

    const target = classes[0];

    renderTable({
      classes,
      selectedClassId: target.fqn,
    });

    expect(
      getDetailsButton(target.fqn)
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("indique false pour les classes non sélectionnées", () => {
    const { props } = renderTable();

    for (const item of props.classes) {
      expect(
        getDetailsButton(item.fqn)
      ).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    }
  });

  it("actualise la sélection après changement de propriété", () => {
    const { rerender, props } = renderTable();

    const first = props.classes[0];
    const second = props.classes[1];

    rerender(
      <ClassesTable
        {...props}
        selectedClassId={first.fqn}
      />
    );

    expect(
      getRow(first.simpleName)
    ).toHaveClass("analysis-row-selected");

    rerender(
      <ClassesTable
        {...props}
        selectedClassId={second.fqn}
      />
    );

    expect(
      getRow(first.simpleName)
    ).not.toHaveClass("analysis-row-selected");

    expect(
      getRow(second.simpleName)
    ).toHaveClass("analysis-row-selected");
  });

  it("retire la sélection lorsque la propriété devient null", () => {
    const classes =
      createAnalysisResult().classes;

    const { rerender, props } = renderTable({
      classes,
      selectedClassId: classes[0].fqn,
    });

    rerender(
      <ClassesTable
        {...props}
        selectedClassId={null}
      />
    );

    expect(
      getRow(classes[0].simpleName)
    ).not.toHaveClass("analysis-row-selected");
  });

  it("conserve la sélection contrôlée après filtrage", async () => {
    const classes =
      createAnalysisResult().classes;

    const target = classes.find(
      (item) => item.type === "SERVICE"
    );

    const { user } = renderTable({
      classes,
      selectedClassId: target.fqn,
    });

    await user.selectOptions(
      getTypeFilter(),
      "DTO"
    );

    expect(
      screen.queryByRole("button", {
        name: `Voir les détails de ${target.fqn}`,
      })
    ).not.toBeInTheDocument();

    await user.selectOptions(
      getTypeFilter(),
      "ALL"
    );

    expect(
      getDetailsButton(target.fqn)
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("distingue deux classes de même nom par leur FQN", async () => {
    const first = createClassInfo({
      simpleName: "Demo",
      packageName: "com.a",
    });

    const second = createClassInfo({
      simpleName: "Demo",
      packageName: "com.b",
    });

    const { user, onSelectClass } =
      renderTable({
        classes: [first, second],
      });

    await user.click(
      getDetailsButton(second.fqn)
    );

    expect(onSelectClass)
      .toHaveBeenCalledExactlyOnceWith(
        second.fqn
      );
  });
});

describe("ClassesTable - états vides", () => {
  it("gère un tableau de classes vide", () => {
    renderTable({ classes: [] });

    expect(
      screen.getByText("Aucune classe trouvée")
    ).toBeInTheDocument();

    expectResults(0, 0);
  });

  it("gère la propriété classes absente", () => {
    render(
      <ClassesTable
        onSelectClass={vi.fn()}
      />
    );

    expectResults(0, 0);
  });

  it("masque le tableau en absence de résultats", () => {
    renderTable({ classes: [] });

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  it("masque les contrôles de pagination", () => {
    renderTable({ classes: [] });

    expect(
      screen.queryByRole("button", {
        name: "Page suivante",
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("combobox", {
        name: "Lignes par page :",
      })
    ).not.toBeInTheDocument();
  });

  it("conserve les contrôles de recherche et de filtrage", () => {
    renderTable({ classes: [] });

    expect(getSearch()).toBeEnabled();
    expect(getTypeFilter()).toBeEnabled();

    expect(
      within(getTypeFilter())
        .getAllByRole("option")
    ).toHaveLength(1);
  });
});

describe("ClassesTable - mise à jour des données", () => {
  it("actualise le tableau après changement des classes", () => {
    const { rerender, props } = renderTable();

    rerender(
      <ClassesTable
        {...props}
        classes={createLargeAnalysis().classes}
      />
    );

    expectResults(41, 41);
    expect(getRows()).toHaveLength(10);
  });

  it("actualise les options de filtrage", () => {
    const { rerender, props } = renderTable();

    rerender(
      <ClassesTable
        {...props}
        classes={[
          createClassInfo({
            type: "SECURITY",
          }),
        ]}
      />
    );

    expect(
      within(getTypeFilter())
        .getAllByRole("option")
        .map((option) => option.value)
    ).toEqual(["ALL", "SECURITY"]);
  });

  it("limite la page courante lorsque les données diminuent", async () => {
    const { user, rerender, props } =
      renderLargeTable();

    await user.click(getNext());
    await user.click(getNext());

    rerender(
      <ClassesTable
        {...props}
        classes={createAnalysisResult().classes}
      />
    );

    expect(getRows()).toHaveLength(5);

    expect(
      screen.getByText("1 / 1")
    ).toBeInTheDocument();
  });

  it("passe d'un tableau vide à un tableau rempli", () => {
    const { rerender, props } = renderTable({
      classes: [],
    });

    rerender(
      <ClassesTable
        {...props}
        classes={createAnalysisResult().classes}
      />
    );

    expect(getRows()).toHaveLength(5);

    expect(
      screen.queryByText("Aucune classe trouvée")
    ).not.toBeInTheDocument();
  });

  it("passe d'un tableau rempli à un tableau vide", () => {
    const { rerender, props } = renderTable();

    rerender(
      <ClassesTable
        {...props}
        classes={[]}
      />
    );

    expectResults(0, 0);

    expect(
      screen.getByText("Aucune classe trouvée")
    ).toBeInTheDocument();
  });
});

describe("ClassesTable - accessibilité", () => {
  it("possède un champ de recherche accessible", () => {
    renderTable();

    expect(getSearch()).toHaveAccessibleName(
      "Rechercher une classe"
    );
  });

  it("possède un filtre accessible", () => {
    renderTable();

    expect(getTypeFilter()).toHaveAccessibleName(
      "Filtrer par type de classe"
    );
  });

  it("annonce les changements du nombre de résultats", () => {
    renderTable();

    expect(
      screen.getByText("5 classe(s) sur 5")
    ).toHaveAttribute("aria-live", "polite");
  });

  it("associe les en-têtes aux colonnes", () => {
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

  it("masque les icônes décoratives", () => {
    const { container } = renderTable();

    const icons = container.querySelectorAll(
      "svg"
    );

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("permet la sélection au clavier", async () => {
    const {
      user,
      props,
      onSelectClass,
    } = renderTable();

    const target = props.classes[0];

    const button =
      getDetailsButton(target.fqn);

    button.focus();

    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onSelectClass)
      .toHaveBeenCalledExactlyOnceWith(
        target.fqn
      );
  });

  it("associe le libellé au sélecteur de pagination", () => {
    renderTable();

    expect(getPageSize()).toHaveAccessibleName(
      "Lignes par page :"
    );
  });
});
describe("ClassesTable - régression des états obsolètes", () => {
  it("réinitialise un type devenu indisponible", async () => {
    const { user, rerender, props } = renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    expectResults(1, 5);

    const remainingClasses = props.classes.filter(
      (item) => item.type !== "SERVICE"
    );

    rerender(
      <ClassesTable
        {...props}
        classes={remainingClasses}
      />
    );

    expect(getTypeFilter()).toHaveValue("ALL");

    expectResults(4, 4);

    expect(getRows()).toHaveLength(4);
  });

  it("ne réactive pas un ancien type après restauration des données", async () => {
    const { user, rerender, props } = renderTable();

    await user.selectOptions(
      getTypeFilter(),
      "SERVICE"
    );

    rerender(
      <ClassesTable
        {...props}
        classes={props.classes.filter(
          (item) => item.type !== "SERVICE"
        )}
      />
    );

    rerender(
      <ClassesTable {...props} />
    );

    expect(getTypeFilter()).toHaveValue("ALL");

    expectResults(5, 5);

    expect(getRows()).toHaveLength(5);
  });

  it("conserve la page corrigée après restauration des classes", async () => {
    const { user, rerender, props } =
      renderLargeTable();

    for (let index = 0; index < 4; index++) {
      await user.click(getNext());
    }

    expect(
      screen.getByText("5 / 5")
    ).toBeInTheDocument();

    rerender(
      <ClassesTable
        {...props}
        classes={props.classes.slice(0, 6)}
      />
    );

    expect(
      screen.getByText("1 / 1")
    ).toBeInTheDocument();

    rerender(
      <ClassesTable {...props} />
    );

    expect(
      screen.getByText("1 / 5")
    ).toBeInTheDocument();

    expect(getRows()).toHaveLength(10);

    expect(getPrevious()).toBeDisabled();
  });
});