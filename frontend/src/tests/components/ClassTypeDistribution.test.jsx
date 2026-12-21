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

import ClassTypeDistribution from
  "../../components/analysis/ClassTypeDistribution";

import {
  createAnalysisResult,
  createLargeAnalysis,
} from "../fixtures/analysisFixtures";

function renderDistribution(
  countByType = {
    CONTROLLER: 8,
    SERVICE: 5,
    ENTITY: 7,
  },
  classCount = 20
) {
  return render(
    <ClassTypeDistribution
      countByType={countByType}
      classCount={classCount}
    />
  );
}

function getRow(label) {
  const row = screen
    .getByText(label, { exact: true })
    .closest(".analysis-distribution-row");

  expect(row).not.toBeNull();

  return row;
}

function getRows(container) {
  return Array.from(
    container.querySelectorAll(
      ".analysis-distribution-row"
    )
  );
}

function getLabels(container) {
  return getRows(container).map((row) =>
    row.querySelector(
      ".analysis-distribution-label"
    ).textContent
  );
}

function expectCount(label, count) {
  expect(
    getRow(label).querySelector(
      ".analysis-distribution-count"
    ).textContent
  ).toBe(
    new Intl.NumberFormat("fr-FR").format(count)
  );
}

function expectPercentage(label, percentage) {
  expect(
    getRow(label).querySelector(
      ".analysis-distribution-percent"
    ).textContent
  ).toBe(percentage);
}

function getBar(label) {
  return getRow(label).querySelector(
    ".analysis-distribution-bar"
  );
}

describe("ClassTypeDistribution - structure générale", () => {
  it("affiche le titre principal", () => {
    renderDistribution();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Répartition des classes par type",
      })
    ).toBeInTheDocument();
  });

  it("affiche la description du panneau", () => {
    renderDistribution();

    expect(
      screen.getByText(
        "Distribution des catégories architecturales détectées."
      )
    ).toBeInTheDocument();
  });

  it("affiche le nombre total de classes", () => {
    renderDistribution();

    expect(
      screen.getByText("20 classes", {
        selector: ".analysis-panel-count",
      })
    ).toBeInTheDocument();
  });

  it("affiche une ligne par catégorie positive", () => {
    const { container } = renderDistribution();

    expect(getRows(container)).toHaveLength(3);
  });

  it("affiche le nombre de types distincts", () => {
    renderDistribution();

    expect(
      screen.getByText("3 types distincts")
    ).toBeInTheDocument();
  });

  it("affiche le total dans le pied du panneau", () => {
    renderDistribution();

    expect(
      screen.getByText("Total : 20 classes")
    ).toBeInTheDocument();
  });
});

describe("ClassTypeDistribution - effectifs", () => {
  it.each([
    ["Controller", 8],
    ["Service", 5],
    ["Entity", 7],
  ])(
    "affiche %s avec %s classes",
    (label, count) => {
      renderDistribution();

      expectCount(label, count);
    }
  );

  it("affiche correctement une catégorie unique", () => {
    const { container } = renderDistribution(
      { SERVICE: 12 },
      12
    );

    expect(getRows(container)).toHaveLength(1);

    expectCount("Service", 12);

    expect(
      screen.getByText("1 types distincts")
    ).toBeInTheDocument();
  });

  it("formate les grands effectifs en français", () => {
    renderDistribution(
      { CONTROLLER: 12345 },
      12345
    );

    expectCount("Controller", 12345);
  });

  it("formate le total en français", () => {
    const { container } = renderDistribution(
      { CONTROLLER: 12345 },
      12345
    );

    const formatted =
      new Intl.NumberFormat("fr-FR").format(12345);

    expect(
      container.querySelector(
        ".analysis-panel-count"
      ).textContent
    ).toBe(`${formatted} classes`);

    expect(
      container.querySelector(
        ".analysis-distribution-footer strong"
      ).textContent
    ).toBe(`Total : ${formatted} classes`);
  });
});

describe("ClassTypeDistribution - pourcentages", () => {
  it.each([
    ["Controller", "40,0 %"],
    ["Service", "25,0 %"],
    ["Entity", "35,0 %"],
  ])(
    "affiche %s avec le pourcentage %s",
    (label, percentage) => {
      renderDistribution();

      expectPercentage(label, percentage);
    }
  );

  it("affiche 100 % pour une catégorie unique", () => {
    renderDistribution(
      { SERVICE: 10 },
      10
    );

    expectPercentage("Service", "100,0 %");
  });

  it("arrondit les pourcentages à une décimale", () => {
    renderDistribution(
      {
        SERVICE: 1,
        ENTITY: 2,
      },
      3
    );

    expectPercentage("Service", "33,3 %");
    expectPercentage("Entity", "66,7 %");
  });

  it("utilise le total fourni comme dénominateur", () => {
    renderDistribution(
      { SERVICE: 5 },
      20
    );

    expectPercentage("Service", "25,0 %");
  });

  it("gère un total égal à zéro", () => {
    renderDistribution(
      { SERVICE: 5 },
      0
    );

    expectPercentage("Service", "0,0 %");
  });

  it("gère un total négatif sans division invalide", () => {
    renderDistribution(
      { SERVICE: 5 },
      -10
    );

    expectPercentage("Service", "0,0 %");
  });
});

describe("ClassTypeDistribution - largeur des barres", () => {
  it.each([
    ["Controller", "100%"],
    ["Service", "62.5%"],
    ["Entity", "87.5%"],
  ])(
    "calcule la largeur de %s : %s",
    (label, width) => {
      renderDistribution();

      expect(getBar(label).style.width)
        .toBe(width);
    }
  );

  it("affiche une barre complète pour une catégorie unique", () => {
    renderDistribution(
      { SERVICE: 3 },
      3
    );

    expect(getBar("Service").style.width)
      .toBe("100%");
  });

  it("affiche des barres identiques pour des effectifs égaux", () => {
    renderDistribution(
      {
        CONTROLLER: 5,
        SERVICE: 5,
        ENTITY: 5,
      },
      15
    );

    expect(getBar("Controller").style.width)
      .toBe("100%");

    expect(getBar("Service").style.width)
      .toBe("100%");

    expect(getBar("Entity").style.width)
      .toBe("100%");
  });

  it("distingue la largeur du pourcentage affiché", () => {
    renderDistribution();

    expect(getBar("Controller").style.width)
      .toBe("100%");

    expectPercentage("Controller", "40,0 %");
  });

  it("ne dépend pas du total pour calculer les largeurs", () => {
    renderDistribution(
      {
        SERVICE: 5,
        ENTITY: 10,
      },
      100
    );

    expect(getBar("Service").style.width)
      .toBe("50%");

    expectPercentage("Service", "5,0 %");
  });
});

describe("ClassTypeDistribution - tri et filtrage", () => {
  it("trie les catégories par effectif décroissant", () => {
    const { container } = renderDistribution();

    expect(getLabels(container)).toEqual([
      "Controller",
      "Entity",
      "Service",
    ]);
  });

  it("trie alphabétiquement les catégories de même effectif", () => {
    const { container } = renderDistribution(
      {
        SERVICE: 5,
        ENTITY: 5,
        CONTROLLER: 5,
      },
      15
    );

    expect(getLabels(container)).toEqual([
      "Controller",
      "Entity",
      "Service",
    ]);
  });

  it("ignore les catégories dont l'effectif est nul", () => {
    const { container } = renderDistribution(
      {
        CONTROLLER: 5,
        SERVICE: 0,
      },
      5
    );

    expect(getRows(container)).toHaveLength(1);

    expect(
      screen.queryByText("Service")
    ).not.toBeInTheDocument();
  });

  it("ignore les catégories dont l'effectif est négatif", () => {
    const { container } = renderDistribution(
      {
        CONTROLLER: 5,
        SERVICE: -2,
      },
      5
    );

    expect(getRows(container)).toHaveLength(1);

    expect(
      screen.queryByText("Service")
    ).not.toBeInTheDocument();
  });

  it("affiche une catégorie inconnue positive", () => {
    renderDistribution(
      { CUSTOM_TYPE: 4 },
      4
    );

    expectCount("CUSTOM_TYPE", 4);

    expectPercentage("CUSTOM_TYPE", "100,0 %");
  });

  it("compte uniquement les catégories positives", () => {
    renderDistribution(
      {
        CONTROLLER: 5,
        SERVICE: 2,
        ENTITY: 0,
        DTO: -1,
      },
      7
    );

    expect(
      screen.getByText("2 types distincts")
    ).toBeInTheDocument();
  });
});

describe("ClassTypeDistribution - distribution vide", () => {
  it.each([
    ["vide", {}],
    ["null", null],
    ["effectifs nuls", { SERVICE: 0 }],
    ["effectifs négatifs", { SERVICE: -5 }],
    [
      "effectifs non positifs",
      { SERVICE: 0, ENTITY: -2 },
    ],
  ])(
    "affiche l'état vide pour une distribution %s",
    (_label, distribution) => {
      const { container } = renderDistribution(
        distribution,
        0
      );

      expect(
        screen.getByRole("heading", {
          level: 3,
          name: "Aucune classe à afficher",
        })
      ).toBeInTheDocument();

      expect(getRows(container)).toHaveLength(0);
    }
  );

  it("gère une propriété countByType absente", () => {
    render(
      <ClassTypeDistribution classCount={0} />
    );

    expect(
      screen.getByText("Aucune classe à afficher")
    ).toBeInTheDocument();
  });

  it("affiche la description de l'état vide", () => {
    renderDistribution({}, 0);

    expect(
      screen.getByText(
        "Aucune catégorie de classe n'a été détectée."
      )
    ).toBeInTheDocument();
  });

  it("conserve le compteur total dans l'en-tête", () => {
    renderDistribution({}, 0);

    expect(
      screen.getByText("0 classes")
    ).toBeInTheDocument();
  });

  it("masque le pied du panneau sans catégorie", () => {
    const { container } = renderDistribution({}, 0);

    expect(
      container.querySelector(
        ".analysis-distribution-footer"
      )
    ).not.toBeInTheDocument();
  });

  it("n'affiche pas l'état vide si une catégorie existe", () => {
    renderDistribution();

    expect(
      screen.queryByText("Aucune classe à afficher")
    ).not.toBeInTheDocument();
  });
});

describe("ClassTypeDistribution - couleurs", () => {
  it.each([
    ["CONTROLLER", "Controller", "#2563eb"],
    ["SERVICE", "Service", "#b45309"],
    ["REPOSITORY", "Repository", "#7c3aed"],
    ["ENTITY", "Entity", "#15803d"],
    ["DTO", "DTO", "#0e7490"],
    ["CONFIGURATION", "Configuration", "#9333ea"],
    ["SECURITY", "Security", "#dc2626"],
    ["EXCEPTION", "Exception", "#475569"],
    ["OTHER", "Autre", "#64748b"],
    ["CUSTOM_TYPE", "CUSTOM_TYPE", "#64748b"],
  ])(
    "applique la couleur de %s",
    (type, label, color) => {
      renderDistribution(
        { [type]: 1 },
        1
      );

      const reference = document.createElement("div");

      reference.style.backgroundColor = color;

      const expectedColor =
        reference.style.backgroundColor;

      expect(
        getBar(label).style.backgroundColor
      ).toBe(expectedColor);

      expect(
        getRow(label).querySelector(
          ".analysis-type-dot"
        ).style.backgroundColor
      ).toBe(expectedColor);
    }
  );
});

describe("ClassTypeDistribution - fixtures d'analyse", () => {
  it("affiche les cinq catégories de l'analyse standard", () => {
    const analysis = createAnalysisResult();

    const { container } = renderDistribution(
      analysis.countByType,
      analysis.classCount
    );

    expect(getRows(container)).toHaveLength(5);

    expect(
      screen.getByText("5 types distincts")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Total : 5 classes")
    ).toBeInTheDocument();
  });

  it("affiche les neuf catégories de l'analyse volumineuse", () => {
    const analysis = createLargeAnalysis();

    const { container } = renderDistribution(
      analysis.countByType,
      analysis.classCount
    );

    expect(getRows(container)).toHaveLength(9);

    expect(
      screen.getByText("9 types distincts")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Total : 41 classes")
    ).toBeInTheDocument();
  });

  it("respecte la distribution de la fixture volumineuse", () => {
    const analysis = createLargeAnalysis();

    renderDistribution(
      analysis.countByType,
      analysis.classCount
    );

    const expected = [
      ["Controller", 8],
      ["Entity", 8],
      ["Repository", 8],
      ["DTO", 6],
      ["Service", 5],
      ["Exception", 2],
      ["Security", 2],
      ["Autre", 1],
      ["Configuration", 1],
    ];

    for (const [label, count] of expected) {
      expectCount(label, count);
    }
  });

  it("calcule correctement les pourcentages de la fixture volumineuse", () => {
    const analysis = createLargeAnalysis();

    renderDistribution(
      analysis.countByType,
      analysis.classCount
    );

    expectPercentage("Controller", "19,5 %");
    expectPercentage("Entity", "19,5 %");
    expectPercentage("Repository", "19,5 %");
    expectPercentage("DTO", "14,6 %");
    expectPercentage("Service", "12,2 %");
    expectPercentage("Exception", "4,9 %");
    expectPercentage("Security", "4,9 %");
    expectPercentage("Autre", "2,4 %");
    expectPercentage("Configuration", "2,4 %");
  });

  it("respecte l'ordre complet de la fixture volumineuse", () => {
    const analysis = createLargeAnalysis();

    const { container } = renderDistribution(
      analysis.countByType,
      analysis.classCount
    );

    expect(getLabels(container)).toEqual([
      "Controller",
      "Entity",
      "Repository",
      "DTO",
      "Service",
      "Exception",
      "Security",
      "Autre",
      "Configuration",
    ]);
  });
});

describe("ClassTypeDistribution - mise à jour", () => {
  it("actualise les effectifs et les pourcentages", () => {
    const { rerender } = renderDistribution();

    rerender(
      <ClassTypeDistribution
        countByType={{
          CONTROLLER: 10,
          SERVICE: 10,
        }}
        classCount={20}
      />
    );

    expectCount("Controller", 10);
    expectCount("Service", 10);

    expectPercentage("Controller", "50,0 %");
    expectPercentage("Service", "50,0 %");

    expect(
      screen.queryByText("Entity")
    ).not.toBeInTheDocument();
  });

  it("recalcule les largeurs après changement des données", () => {
    const { rerender } = renderDistribution();

    rerender(
      <ClassTypeDistribution
        countByType={{
          CONTROLLER: 2,
          SERVICE: 8,
        }}
        classCount={10}
      />
    );

    expect(getBar("Controller").style.width)
      .toBe("25%");

    expect(getBar("Service").style.width)
      .toBe("100%");
  });

  it("passe d'une distribution remplie à une distribution vide", () => {
    const { rerender, container } =
      renderDistribution();

    rerender(
      <ClassTypeDistribution
        countByType={{}}
        classCount={0}
      />
    );

    expect(getRows(container)).toHaveLength(0);

    expect(
      screen.getByText("Aucune classe à afficher")
    ).toBeInTheDocument();
  });

  it("passe d'une distribution vide à une distribution remplie", () => {
    const { rerender } = renderDistribution({}, 0);

    rerender(
      <ClassTypeDistribution
        countByType={{ SERVICE: 4 }}
        classCount={4}
      />
    );

    expectCount("Service", 4);

    expect(
      screen.queryByText("Aucune classe à afficher")
    ).not.toBeInTheDocument();
  });

  it("actualise les pourcentages lorsque seul le total change", () => {
    const distribution = {
      SERVICE: 5,
      ENTITY: 5,
    };

    const { rerender } = renderDistribution(
      distribution,
      10
    );

    expectPercentage("Service", "50,0 %");

    rerender(
      <ClassTypeDistribution
        countByType={distribution}
        classCount={20}
      />
    );

    expectPercentage("Service", "25,0 %");

    expect(getBar("Service").style.width)
      .toBe("100%");
  });
});

describe("ClassTypeDistribution - accessibilité", () => {
  it("masque l'icône décorative du panneau", () => {
    const { container } = renderDistribution();

    expect(
      container.querySelector(
        ".analysis-panel-icon svg"
      )
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("masque les points de couleur décoratifs", () => {
    const { container } = renderDistribution();

    const dots = container.querySelectorAll(
      ".analysis-type-dot"
    );

    expect(dots).toHaveLength(3);

    for (const dot of dots) {
      expect(dot).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("masque les barres graphiques décoratives", () => {
    const { container } = renderDistribution();

    const tracks = container.querySelectorAll(
      ".analysis-distribution-track"
    );

    expect(tracks).toHaveLength(3);

    for (const track of tracks) {
      expect(track).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("conserve les effectifs et pourcentages sous forme de texte", () => {
    renderDistribution();

    const row = within(getRow("Controller"));

    expect(row.getByText("8")).toBeVisible();

    expect(row.getByText("40,0 %")).toBeVisible();
  });

  it("masque l'icône décorative de l'état vide", () => {
    const { container } = renderDistribution({}, 0);

    expect(
      container.querySelector(
        ".analysis-empty-state svg"
      )
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("ne contient aucun contrôle interactif inutile", () => {
    renderDistribution();

    expect(
      screen.queryByRole("button")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("link")
    ).not.toBeInTheDocument();
  });
});