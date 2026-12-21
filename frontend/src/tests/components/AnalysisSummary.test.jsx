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

import AnalysisSummary from
  "../../components/analysis/AnalysisSummary";

import {
  createAnalysisResult,
  createEmptyAnalysis,
  createPartialAnalysis,
  createLargeAnalysis,
} from "../fixtures/analysisFixtures";

function renderSummary(
  analysis = createAnalysisResult()
) {
  return render(
    <AnalysisSummary analysis={analysis} />
  );
}

function getCard(label) {
  const card = screen
    .getByText(label, { exact: true })
    .closest("article");

  expect(card).not.toBeNull();

  return card;
}

function getValue(label) {
  return within(getCard(label))
    .getByText(/^\d[\d\s]*$/, {
      selector: "strong",
    });
}

function expectValue(label, value) {
  expect(getValue(label)).toHaveTextContent(
    new Intl.NumberFormat("fr-FR").format(value)
  );
}

describe("AnalysisSummary - structure générale", () => {
  it("affiche une région accessible", () => {
    renderSummary();

    expect(
      screen.getByRole("region", {
        name: "Indicateurs de l'analyse statique",
      })
    ).toBeInTheDocument();
  });

  it("affiche exactement quatre cartes", () => {
    renderSummary();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(4);
  });

  it.each([
    "Classes analysées",
    "Dépendances",
    "Types de classes",
    "Erreurs de parsing",
  ])("affiche l'indicateur %s", (label) => {
    renderSummary();

    expect(getCard(label)).toBeInTheDocument();
  });

  it("affiche les cartes dans le bon ordre", () => {
    renderSummary();

    const cards = screen.getAllByRole("article");

    const labels = cards.map((card) =>
      card.querySelector(".analysis-stat-label")
        .textContent
    );

    expect(labels).toEqual([
      "Classes analysées",
      "Dépendances",
      "Types de classes",
      "Erreurs de parsing",
    ]);
  });
});

describe("AnalysisSummary - analyse standard", () => {
  it.each([
    ["Classes analysées", 5],
    ["Dépendances", 6],
    ["Types de classes", 5],
    ["Erreurs de parsing", 0],
  ])(
    "affiche %s avec la valeur %s",
    (label, value) => {
      renderSummary();

      expectValue(label, value);
    }
  );

  it.each([
    [
      "Classes analysées",
      "Classes Java détectées",
    ],
    [
      "Dépendances",
      "Relations entre les classes",
    ],
    [
      "Types de classes",
      "Catégories architecturales",
    ],
    [
      "Erreurs de parsing",
      "Aucune erreur détectée",
    ],
  ])(
    "affiche la description de %s",
    (label, description) => {
      renderSummary();

      expect(
        within(getCard(label))
          .getByText(description)
      ).toBeInTheDocument();
    }
  );
});

describe("AnalysisSummary - analyse volumineuse", () => {
  it.each([
    ["Classes analysées", 41],
    ["Dépendances", 98],
    ["Types de classes", 9],
    ["Erreurs de parsing", 0],
  ])(
    "affiche %s avec la valeur %s",
    (label, value) => {
      renderSummary(createLargeAnalysis());

      expectValue(label, value);
    }
  );
});

describe("AnalysisSummary - analyse vide", () => {
  it.each([
    "Classes analysées",
    "Dépendances",
    "Types de classes",
    "Erreurs de parsing",
  ])(
    "affiche zéro pour %s",
    (label) => {
      renderSummary(createEmptyAnalysis());

      expectValue(label, 0);
    }
  );

  it("conserve les quatre indicateurs", () => {
    renderSummary(createEmptyAnalysis());

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(4);
  });
});

describe("AnalysisSummary - erreurs de parsing", () => {
  it("affiche le nombre d'erreurs", () => {
    renderSummary(createPartialAnalysis());

    expectValue("Erreurs de parsing", 2);
  });

  it("affiche une description d'avertissement", () => {
    renderSummary(createPartialAnalysis());

    expect(
      within(getCard("Erreurs de parsing"))
        .getByText(
          "Des fichiers nécessitent une vérification"
        )
    ).toBeInTheDocument();
  });

  it("n'affiche pas le message de succès en présence d'erreurs", () => {
    renderSummary(createPartialAnalysis());

    expect(
      screen.queryByText("Aucune erreur détectée")
    ).not.toBeInTheDocument();
  });

  it("affiche une seule erreur", () => {
    renderSummary(
      createAnalysisResult({
        parseErrors: ["Erreur de syntaxe."],
      })
    );

    expectValue("Erreurs de parsing", 1);
  });

  it("compte toutes les erreurs disponibles", () => {
    renderSummary(
      createAnalysisResult({
        parseErrors: Array.from(
          { length: 12 },
          (_, index) => `Erreur ${index + 1}`
        ),
      })
    );

    expectValue("Erreurs de parsing", 12);
  });

  it("gère une liste d'erreurs absente", () => {
    renderSummary({
      ...createAnalysisResult(),
      parseErrors: undefined,
    });

    expectValue("Erreurs de parsing", 0);
  });

  it("gère une liste d'erreurs null", () => {
    renderSummary({
      ...createAnalysisResult(),
      parseErrors: null,
    });

    expectValue("Erreurs de parsing", 0);
  });
});

describe("AnalysisSummary - calcul des types", () => {
  it("compte les catégories et non les classes", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: {
        CONTROLLER: 8,
        SERVICE: 5,
        ENTITY: 8,
      },
    });

    expectValue("Types de classes", 3);
  });

  it("ignore les catégories dont le nombre est nul", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: {
        CONTROLLER: 8,
        SERVICE: 5,
        ENTITY: 0,
      },
    });

    expectValue("Types de classes", 2);
  });

  it("ignore les catégories dont le nombre est négatif", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: {
        CONTROLLER: 8,
        SERVICE: -2,
      },
    });

    expectValue("Types de classes", 1);
  });

  it("gère une distribution vide", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: {},
    });

    expectValue("Types de classes", 0);
  });

  it("gère une distribution absente", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: undefined,
    });

    expectValue("Types de classes", 0);
  });

  it("gère une distribution null", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: null,
    });

    expectValue("Types de classes", 0);
  });

  it("compte une catégorie inconnue positive", () => {
    renderSummary({
      ...createAnalysisResult(),
      countByType: {
        SERVICE: 5,
        CUSTOM_TYPE: 2,
      },
    });

    expectValue("Types de classes", 2);
  });
});

describe("AnalysisSummary - couleurs des indicateurs", () => {
  it.each([
    ["Classes analysées", "blue"],
    ["Dépendances", "purple"],
    ["Types de classes", "cyan"],
    ["Erreurs de parsing", "green"],
  ])(
    "applique la couleur %s : %s",
    (label, color) => {
      renderSummary();

      expect(
        getCard(label).querySelector(
          ".analysis-stat-icon"
        )
      ).toHaveClass(
        `analysis-stat-icon-${color}`
      );
    }
  );

  it("applique la couleur orange en présence d'erreurs", () => {
    renderSummary(createPartialAnalysis());

    expect(
      getCard("Erreurs de parsing")
        .querySelector(".analysis-stat-icon")
    ).toHaveClass(
      "analysis-stat-icon-orange"
    );
  });

  it("ne conserve pas la couleur verte en présence d'erreurs", () => {
    renderSummary(createPartialAnalysis());

    expect(
      getCard("Erreurs de parsing")
        .querySelector(".analysis-stat-icon")
    ).not.toHaveClass(
      "analysis-stat-icon-green"
    );
  });
});

describe("AnalysisSummary - formatage des nombres", () => {
  it("formate un grand nombre de classes", () => {
    renderSummary({
      ...createAnalysisResult(),
      classCount: 12345,
    });

    expect(
      getValue("Classes analysées").textContent
    ).toBe(
      new Intl.NumberFormat("fr-FR")
        .format(12345)
    );
  });

  it("formate un grand nombre de dépendances", () => {
    renderSummary({
      ...createAnalysisResult(),
      dependencyCount: 987654,
    });

    expect(
      getValue("Dépendances").textContent
    ).toBe(
      new Intl.NumberFormat("fr-FR")
        .format(987654)
    );
  });

  it("affiche zéro si le nombre de classes est absent", () => {
    renderSummary({
      ...createAnalysisResult(),
      classCount: undefined,
    });

    expectValue("Classes analysées", 0);
  });

  it("affiche zéro si le nombre de dépendances est null", () => {
    renderSummary({
      ...createAnalysisResult(),
      dependencyCount: null,
    });

    expectValue("Dépendances", 0);
  });
});

describe("AnalysisSummary - mise à jour des données", () => {
  it("actualise les indicateurs après changement d'analyse", () => {
    const { rerender } = renderSummary();

    expectValue("Classes analysées", 5);
    expectValue("Dépendances", 6);

    rerender(
      <AnalysisSummary
        analysis={createLargeAnalysis()}
      />
    );

    expectValue("Classes analysées", 41);
    expectValue("Dépendances", 98);
    expectValue("Types de classes", 9);
  });

  it("passe du succès à l'avertissement", () => {
    const { rerender } = renderSummary();

    rerender(
      <AnalysisSummary
        analysis={createPartialAnalysis()}
      />
    );

    expectValue("Erreurs de parsing", 2);

    expect(
      screen.getByText(
        "Des fichiers nécessitent une vérification"
      )
    ).toBeInTheDocument();

    expect(
      getCard("Erreurs de parsing")
        .querySelector(".analysis-stat-icon")
    ).toHaveClass("analysis-stat-icon-orange");
  });

  it("revient au succès après disparition des erreurs", () => {
    const { rerender } = renderSummary(
      createPartialAnalysis()
    );

    rerender(
      <AnalysisSummary
        analysis={createAnalysisResult()}
      />
    );

    expectValue("Erreurs de parsing", 0);

    expect(
      screen.getByText("Aucune erreur détectée")
    ).toBeInTheDocument();

    expect(
      getCard("Erreurs de parsing")
        .querySelector(".analysis-stat-icon")
    ).toHaveClass("analysis-stat-icon-green");
  });

  it("actualise tous les indicateurs vers une analyse vide", () => {
    const { rerender } = renderSummary(
      createLargeAnalysis()
    );

    rerender(
      <AnalysisSummary
        analysis={createEmptyAnalysis()}
      />
    );

    expectValue("Classes analysées", 0);
    expectValue("Dépendances", 0);
    expectValue("Types de classes", 0);
    expectValue("Erreurs de parsing", 0);
  });
});

describe("AnalysisSummary - accessibilité", () => {
  it("masque les quatre icônes décoratives aux lecteurs d'écran", () => {
    const { container } = renderSummary();

    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(4);

    for (const icon of icons) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("masque également l'icône d'avertissement", () => {
    renderSummary(createPartialAnalysis());

    const icon = getCard("Erreurs de parsing")
      .querySelector("svg");

    expect(icon).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("présente les valeurs sous forme de texte", () => {
    renderSummary();

    for (const card of screen.getAllByRole("article")) {
      expect(
        card.querySelector("strong")
      ).toBeVisible();
    }
  });

  it("ne contient aucun contrôle interactif inutile", () => {
    renderSummary();

    expect(
      screen.queryByRole("button")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("link")
    ).not.toBeInTheDocument();
  });
});