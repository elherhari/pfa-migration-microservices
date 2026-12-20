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

import ParseErrors from
  "../../components/analysis/ParseErrors";

import {
  createAnalysisResult,
  createEmptyAnalysis,
  createPartialAnalysis,
} from "../fixtures/analysisFixtures";

const ERRORS = [
  "src/main/java/BrokenService.java: Parse error at line 12",
  "src/main/java/BrokenEntity.java: Unexpected token",
];

function renderErrors(errors = ERRORS) {
  const user = userEvent.setup();

  const view = render(
    <ParseErrors errors={errors} />
  );

  return {
    ...view,
    user,
    errors,
  };
}

function getSuccessRegion() {
  return screen.getByRole("region", {
    name: "État du parsing",
  });
}

function getWarningRegion() {
  return screen.getByRole("region", {
    name: "Avertissements de parsing",
  });
}

function getToggle() {
  return within(
    getWarningRegion()
  ).getByRole("button");
}

function getErrorContainer() {
  const id = getToggle().getAttribute(
    "aria-controls"
  );

  const element =
    document.getElementById(id);

  expect(element).not.toBeNull();

  return element;
}

function getErrorMessages() {
  return Array.from(
    getErrorContainer().querySelectorAll("pre")
  ).map((item) => item.textContent);
}

describe("ParseErrors - état sans erreur", () => {
  it("affiche une région de succès", () => {
    renderErrors([]);

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });

  it("affiche le titre de succès", () => {
    renderErrors([]);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Aucune erreur de parsing détectée",
      })
    ).toBeInTheDocument();
  });

  it("affiche le message explicatif", () => {
    renderErrors([]);

    expect(
      screen.getByText(
        "L'analyse syntaxique n'a signalé aucune erreur de parsing."
      )
    ).toBeInTheDocument();
  });

  it("applique la classe CSS de succès", () => {
    renderErrors([]);

    expect(getSuccessRegion()).toHaveClass(
      "analysis-parse-status",
      "analysis-parse-success"
    );
  });

  it("n'affiche pas la région d'avertissement", () => {
    renderErrors([]);

    expect(
      screen.queryByRole("region", {
        name: "Avertissements de parsing",
      })
    ).not.toBeInTheDocument();
  });

  it("n'affiche pas de bouton sans erreur", () => {
    renderErrors([]);

    expect(
      screen.queryByRole("button")
    ).not.toBeInTheDocument();
  });

  it("n'affiche pas de liste d'erreurs", () => {
    const { container } = renderErrors([]);

    expect(
      container.querySelector(
        ".analysis-parse-error-list"
      )
    ).not.toBeInTheDocument();
  });

  it("gère la propriété errors absente", () => {
    render(<ParseErrors />);

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });

  it("gère la propriété errors undefined", () => {
    render(
      <ParseErrors errors={undefined} />
    );

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });
});

describe("ParseErrors - état avec erreurs", () => {
  it("affiche une région d'avertissement", () => {
    renderErrors();

    expect(
      getWarningRegion()
    ).toBeInTheDocument();
  });

  it("applique la classe CSS d'avertissement", () => {
    renderErrors();

    expect(getWarningRegion()).toHaveClass(
      "analysis-parse-status",
      "analysis-parse-warning"
    );
  });

  it("n'affiche pas la région de succès", () => {
    renderErrors();

    expect(
      screen.queryByRole("region", {
        name: "État du parsing",
      })
    ).not.toBeInTheDocument();
  });

  it.each([1, 2, 5, 10, 100])(
    "affiche correctement un total de %s erreurs",
    (count) => {
      const errors = Array.from(
        { length: count },
        (_, index) => `Erreur ${index + 1}`
      );

      renderErrors(errors);

      expect(
        screen.getByRole("heading", {
          level: 2,
          name:
            `${count} erreur(s) de parsing détectée(s)`,
        })
      ).toBeInTheDocument();
    }
  );

  it("informe que les résultats peuvent être incomplets", () => {
    renderErrors();

    expect(
      screen.getByText(
        /Les résultats disponibles peuvent être incomplets/
      )
    ).toBeInTheDocument();
  });

  it("explique que certains éléments n'ont pas été analysés", () => {
    renderErrors();

    expect(
      screen.getByText(
        /Certains éléments du code source n'ont pas pu être analysés correctement/
      )
    ).toBeInTheDocument();
  });

  it("formate les grands compteurs en français", () => {
    const errors = Array.from(
      { length: 1234 },
      (_, index) => `Erreur ${index + 1}`
    );

    renderErrors(errors);

    const heading = within(
      getWarningRegion()
    ).getByRole("heading", {
      level: 2,
    });

    const formatted =
      new Intl.NumberFormat("fr-FR")
        .format(1234);

    expect(heading.textContent).toBe(
      `${formatted} erreur(s) de parsing détectée(s)`
    );
  });
});

describe("ParseErrors - affichage et masquage", () => {
  it("affiche le bouton Afficher les erreurs initialement", () => {
    renderErrors();

    expect(getToggle()).toHaveAccessibleName(
      "Afficher les erreurs"
    );
  });

  it("masque les détails initialement", () => {
    renderErrors();

    expect(
      getErrorContainer()
    ).toHaveAttribute("hidden");

    expect(
      getErrorContainer()
    ).not.toBeVisible();
  });

  it("affiche les détails après un clic", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(
      getErrorContainer()
    ).toBeVisible();

    expect(
      getErrorContainer()
    ).not.toHaveAttribute("hidden");
  });

  it("actualise le libellé du bouton après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(getToggle()).toHaveAccessibleName(
      "Masquer les erreurs"
    );
  });

  it("masque les détails après un deuxième clic", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());
    await user.click(getToggle());

    expect(
      getErrorContainer()
    ).not.toBeVisible();
  });

  it("restaure le libellé après fermeture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());
    await user.click(getToggle());

    expect(getToggle()).toHaveAccessibleName(
      "Afficher les erreurs"
    );
  });

  it("permet plusieurs ouvertures et fermetures", async () => {
    const { user } = renderErrors();

    for (let index = 0; index < 3; index++) {
      await user.click(getToggle());

      expect(
        getErrorContainer()
      ).toBeVisible();

      await user.click(getToggle());

      expect(
        getErrorContainer()
      ).not.toBeVisible();
    }
  });

  it("conserve le compteur après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(
      screen.getByRole("heading", {
        name: "2 erreur(s) de parsing détectée(s)",
      })
    ).toBeInTheDocument();
  });

  it("conserve le message d'avertissement après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(
      screen.getByText(
        /Les résultats disponibles peuvent être incomplets/
      )
    ).toBeVisible();
  });
});

describe("ParseErrors - contenu des messages", () => {
  it("affiche les messages originaux", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    for (const error of ERRORS) {
      expect(
        screen.getByText(error)
      ).toBeVisible();
    }
  });

  it("respecte l'ordre des erreurs reçues", () => {
    renderErrors();

    expect(
      getErrorMessages()
    ).toEqual(ERRORS);
  });

  it("crée un élément de liste pour chaque erreur", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(
      within(getErrorContainer())
        .getAllByRole("listitem")
    ).toHaveLength(2);
  });

  it("utilise une liste ordonnée", () => {
    renderErrors();

    expect(
      getErrorContainer()
        .querySelector("ol")
    ).toBeInTheDocument();
  });

  it("utilise un élément pre pour chaque message", () => {
    renderErrors();

    expect(
      getErrorContainer()
        .querySelectorAll("pre")
    ).toHaveLength(2);
  });

  it("conserve les retours à la ligne", () => {
    const error =
      "Parse error\nLine 12\nColumn 5";

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);
  });

  it("conserve les espaces et les tabulations", () => {
    const error =
      "Parse error:\n\t  Unexpected token";

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);
  });

  it("conserve les caractères accentués", () => {
    const error =
      "Erreur détectée dans une déclaration";

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);
  });

  it("conserve les caractères spéciaux", () => {
    const error =
      "Unexpected token: <T> & {value}";

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);
  });

  it("conserve les messages répétés", () => {
    const errors = [
      "Unexpected token",
      "Unexpected token",
    ];

    renderErrors(errors);

    expect(
      getErrorMessages()
    ).toEqual(errors);
  });

  it("ne tronque pas un message long", () => {
    const error =
      "Parse error: " + "x".repeat(5000);

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);
  });

  it("ne modifie pas le tableau original", async () => {
    const errors = [...ERRORS];
    const before = [...errors];

    const { user } = renderErrors(errors);

    await user.click(getToggle());
    await user.click(getToggle());

    expect(errors).toEqual(before);
  });
});

describe("ParseErrors - sécurité de l'affichage", () => {
  it("affiche les balises HTML comme texte", async () => {
    const error = "<b>Erreur Java</b>";

    const { user } = renderErrors([error]);

    await user.click(getToggle());

    expect(
      getErrorMessages()
    ).toEqual([error]);

    expect(
      getErrorContainer().querySelector("b")
    ).not.toBeInTheDocument();
  });

  it("n'insère pas de balise script dans le DOM", () => {
    const error =
      "<script>alert('test')</script>";

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);

    expect(
      getErrorContainer()
        .querySelector("script")
    ).not.toBeInTheDocument();
  });

  it("n'insère pas d'image issue du message", () => {
    const error =
      '<img src="invalid" onerror="alert(1)">';

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);

    expect(
      getErrorContainer()
        .querySelector("img")
    ).not.toBeInTheDocument();
  });

  it("n'insère pas de lien HTML issu du message", () => {
    const error =
      '<a href="https://example.com">Erreur</a>';

    renderErrors([error]);

    expect(
      getErrorMessages()
    ).toEqual([error]);

    expect(
      getErrorContainer()
        .querySelector("a")
    ).not.toBeInTheDocument();
  });
});

describe("ParseErrors - mise à jour des données", () => {
  it("passe du succès à l'avertissement", () => {
    const { rerender } = renderErrors([]);

    rerender(
      <ParseErrors errors={ERRORS} />
    );

    expect(
      getWarningRegion()
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("region", {
        name: "État du parsing",
      })
    ).not.toBeInTheDocument();
  });

  it("passe de l'avertissement au succès", () => {
    const { rerender } = renderErrors();

    rerender(
      <ParseErrors errors={[]} />
    );

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });

  it("actualise le compteur après modification des erreurs", () => {
    const { rerender } = renderErrors();

    rerender(
      <ParseErrors errors={["Nouvelle erreur"]} />
    );

    expect(
      screen.getByRole("heading", {
        name: "1 erreur(s) de parsing détectée(s)",
      })
    ).toBeInTheDocument();
  });

  it("remplace les anciens messages", () => {
    const { rerender } = renderErrors();

    rerender(
      <ParseErrors errors={["Nouvelle erreur"]} />
    );

    expect(
      getErrorMessages()
    ).toEqual(["Nouvelle erreur"]);
  });

  it("conserve l'état fermé après mise à jour", () => {
    const { rerender } = renderErrors();

    rerender(
      <ParseErrors errors={["Nouvelle erreur"]} />
    );

    expect(
      getErrorContainer()
    ).not.toBeVisible();
  });

  it("conserve l'état ouvert après mise à jour", async () => {
    const { user, rerender } = renderErrors();

    await user.click(getToggle());

    rerender(
      <ParseErrors errors={["Nouvelle erreur"]} />
    );

    expect(
      getErrorContainer()
    ).toBeVisible();

    expect(
      screen.getByText("Nouvelle erreur")
    ).toBeVisible();
  });

  it("supprime les détails lorsque les erreurs disparaissent", async () => {
  const { user, rerender } = renderErrors();

  await user.click(getToggle());

  const controlledId =
    getToggle().getAttribute("aria-controls");

  expect(controlledId).toBeTruthy();

  expect(
    document.getElementById(controlledId)
  ).toBeInTheDocument();

  rerender(
    <ParseErrors errors={[]} />
  );

  expect(
    screen.queryByRole("button", {
      name: /les erreurs/i,
    })
  ).not.toBeInTheDocument();

  expect(
    document.getElementById(controlledId)
  ).not.toBeInTheDocument();
});

  it("initialise un nouveau montage avec les détails fermés", async () => {
    const { user, unmount } = renderErrors();

    await user.click(getToggle());

    unmount();

    render(
      <ParseErrors errors={ERRORS} />
    );

    expect(
      getErrorContainer()
    ).not.toBeVisible();
  });
});

describe("ParseErrors - fixtures d'analyse", () => {
  it("affiche le succès pour une analyse standard", () => {
    const analysis = createAnalysisResult();

    renderErrors(analysis.parseErrors);

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });

  it("affiche le succès pour une analyse vide sans erreur", () => {
    const analysis = createEmptyAnalysis();

    renderErrors(analysis.parseErrors);

    expect(
      getSuccessRegion()
    ).toBeInTheDocument();
  });

  it("affiche les avertissements pour une analyse partielle", () => {
    const analysis = createPartialAnalysis();

    renderErrors(analysis.parseErrors);

    expect(
      getWarningRegion()
    ).toBeInTheDocument();

    expect(
      getErrorMessages()
    ).toEqual(analysis.parseErrors);
  });

  it("affiche les deux erreurs de la fixture partielle", async () => {
    const analysis = createPartialAnalysis();

    const { user } = renderErrors(
      analysis.parseErrors
    );

    await user.click(getToggle());

    expect(
      within(getErrorContainer())
        .getAllByRole("listitem")
    ).toHaveLength(2);

    for (const error of analysis.parseErrors) {
      expect(
        screen.getByText(error)
      ).toBeVisible();
    }
  });
});

describe("ParseErrors - accessibilité", () => {
  it("possède un nom accessible pour la région de succès", () => {
    renderErrors([]);

    expect(
      getSuccessRegion()
    ).toHaveAccessibleName(
      "État du parsing"
    );
  });

  it("possède un nom accessible pour la région d'avertissement", () => {
    renderErrors();

    expect(
      getWarningRegion()
    ).toHaveAccessibleName(
      "Avertissements de parsing"
    );
  });

  it("utilise un bouton de type button", () => {
    renderErrors();

    expect(getToggle()).toHaveAttribute(
      "type",
      "button"
    );
  });

  it("déclare aria-expanded false initialement", () => {
    renderErrors();

    expect(getToggle()).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("déclare aria-expanded true après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(getToggle()).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("restaure aria-expanded false après fermeture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());
    await user.click(getToggle());

    expect(getToggle()).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("associe aria-controls au conteneur des erreurs", () => {
  renderErrors();

  const toggle = getToggle();
  const container = getErrorContainer();

  const controlledId =
    toggle.getAttribute("aria-controls");

  expect(controlledId).toBeTruthy();

  expect(container).toHaveAttribute(
    "id",
    controlledId
  );

  expect(
    document.getElementById(controlledId)
  ).toBe(container);
});

  it("masque la liste dans l'arbre accessible lorsqu'elle est fermée", () => {
    renderErrors();

    expect(
      screen.queryByRole("list")
    ).not.toBeInTheDocument();
  });

  it("rend la liste accessible après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(
      screen.getByRole("list")
    ).toBeVisible();
  });

  it("permet d'atteindre le bouton avec Tab", async () => {
    const { user } = renderErrors();

    await user.tab();

    expect(getToggle()).toHaveFocus();
  });

  it("permet l'ouverture avec Entrée", async () => {
    const { user } = renderErrors();

    getToggle().focus();

    await user.keyboard("{Enter}");

    expect(
      getErrorContainer()
    ).toBeVisible();
  });

  it("permet l'ouverture avec Espace", async () => {
    const { user } = renderErrors();

    getToggle().focus();

    await user.keyboard(" ");

    expect(
      getErrorContainer()
    ).toBeVisible();
  });

  it("conserve le focus après ouverture", async () => {
    const { user } = renderErrors();

    await user.click(getToggle());

    expect(getToggle()).toHaveFocus();
  });

  it("masque les icônes décoratives du succès", () => {
    const { container } = renderErrors([]);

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

  it("masque les icônes décoratives de l'avertissement", async () => {
    const { user, container } = renderErrors();

    await user.click(getToggle());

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
});
describe("ParseErrors - régression de robustesse", () => {
  it("génère un identifiant unique pour chaque instance", () => {
    render(
      <>
        <ParseErrors errors={["Première erreur"]} />

        <ParseErrors errors={["Deuxième erreur"]} />
      </>
    );

    const buttons = screen.getAllByRole("button", {
      name: "Afficher les erreurs",
    });

    expect(buttons).toHaveLength(2);

    const firstId =
      buttons[0].getAttribute("aria-controls");

    const secondId =
      buttons[1].getAttribute("aria-controls");

    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();

    expect(firstId).not.toBe(secondId);

    expect(
      document.getElementById(firstId)
    ).toBeInTheDocument();

    expect(
      document.getElementById(secondId)
    ).toBeInTheDocument();
  });

  it("réinitialise l'expansion après disparition complète des erreurs", async () => {
    const { user, rerender } = renderErrors();

    await user.click(getToggle());

    expect(getToggle()).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    rerender(
      <ParseErrors errors={[]} />
    );

    rerender(
      <ParseErrors errors={["Nouvelle erreur"]} />
    );

    expect(getToggle()).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    expect(getToggle()).toHaveTextContent(
      "Afficher les erreurs"
    );
  });
});