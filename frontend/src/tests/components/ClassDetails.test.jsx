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

import ClassDetails from
  "../../components/analysis/ClassDetails";

import {
  createAnalysisResult,
  createClassInfo,
  createDependency,
} from "../fixtures/analysisFixtures";

function renderDetails(overrides = {}) {
  const analysis = createAnalysisResult();

  const props = {
    classInfo: analysis.classes.find(
      (item) => item.type === "SERVICE"
    ),
    dependencies: analysis.dependencies,
    onClose: vi.fn(),
    ...overrides,
  };

  const user = userEvent.setup();

  const view = render(
    <ClassDetails {...props} />
  );

  return {
    ...view,
    user,
    props,
    onClose: props.onClose,
  };
}

function getPanel() {
  return screen.getByRole("region", {
    name: "Détails de la classe sélectionnée",
  });
}

function getStat(label) {
  const article = screen
    .getByText(label, {
      exact: true,
      selector: "span",
    })
    .closest("article");

  expect(article).not.toBeNull();

  return article.querySelector("strong");
}

function expectStat(label, value) {
  expect(getStat(label).textContent).toBe(
    new Intl.NumberFormat("fr-FR").format(value)
  );
}

function getMetadata(label) {
  const term = screen.getByText(label, {
    exact: true,
    selector: "dt",
  });

  return term.parentElement.querySelector("dd");
}

function getDependencySection(direction) {
  const title =
    direction === "incoming"
      ? "Dépendances entrantes"
      : "Dépendances sortantes";

  const heading = screen.getByRole("heading", {
    level: 3,
    name: new RegExp(`^${title}`),
  });

  return heading.closest(
    ".analysis-detail-dependencies"
  );
}

function getDependencyItems(direction) {
  return within(
    getDependencySection(direction)
  ).queryAllByRole("listitem");
}

function getDependencyNames(direction) {
  return getDependencyItems(direction).map(
    (item) => item.querySelector("span").textContent
  );
}

function getDependencyWeights(direction) {
  return getDependencyItems(direction).map(
    (item) => item.querySelector("strong").textContent
  );
}

function getCloseButton() {
  return screen.getByRole("button", {
    name: "Fermer les détails",
  });
}

describe("ClassDetails - structure générale", () => {
  it("affiche une région accessible", () => {
    renderDetails();

    expect(getPanel()).toBeInTheDocument();
  });

  it("affiche le nom de la classe sélectionnée", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "UtilisateurService",
      })
    ).toBeInTheDocument();
  });

  it("affiche la description du panneau", () => {
    renderDetails();

    expect(
      screen.getByText(
        "Détails de la classe sélectionnée"
      )
    ).toBeInTheDocument();
  });

  it("affiche le bouton de fermeture", () => {
    renderDetails();

    expect(getCloseButton()).toBeEnabled();
  });

  it("affiche exactement quatre cartes statistiques", () => {
    renderDetails();

    expect(
      within(getPanel()).getAllByRole("article")
    ).toHaveLength(4);
  });

  it("affiche la note explicative sur les poids", () => {
    renderDetails();

    expect(
      screen.getByText(
        /Le poids d'une dépendance correspond au nombre de références statiques détectées entre les deux classes/
      )
    ).toBeInTheDocument();
  });
});

describe("ClassDetails - absence de sélection", () => {
  it("ne rend rien lorsque classInfo est null", () => {
    const { container } = renderDetails({
      classInfo: null,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("ne rend rien lorsque classInfo est undefined", () => {
    const { container } = renderDetails({
      classInfo: undefined,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("n'affiche pas le bouton de fermeture sans classe", () => {
    renderDetails({
      classInfo: null,
    });

    expect(
      screen.queryByRole("button")
    ).not.toBeInTheDocument();
  });
});

describe("ClassDetails - métadonnées", () => {
  it("affiche le FQN exact", () => {
    const { props } = renderDetails();

    expect(
      getMetadata("Nom pleinement qualifié")
        .textContent
    ).toBe(props.classInfo.fqn);
  });

  it("affiche le package exact", () => {
    const { props } = renderDetails();

    expect(
      getMetadata("Package").textContent
    ).toBe(props.classInfo.packageName);
  });

  it("affiche le chemin exact du fichier source", () => {
    const { props } = renderDetails();

    expect(
      getMetadata("Fichier source").textContent
    ).toBe(props.classInfo.filePath);
  });

  it("affiche le package par défaut si le package est vide", () => {
    renderDetails({
      classInfo: createClassInfo({
        simpleName: "Main",
        packageName: "",
        fqn: "Main",
      }),
    });

    expect(
      getMetadata("Package")
    ).toHaveTextContent("Package par défaut");
  });

  it("affiche le package par défaut si le package est absent", () => {
    renderDetails({
      classInfo: {
        ...createClassInfo(),
        packageName: undefined,
      },
    });

    expect(
      getMetadata("Package")
    ).toHaveTextContent("Package par défaut");
  });

  it("affiche la nature class", () => {
    renderDetails();

    expect(
      screen.getByText("class", {
        selector: ".analysis-kind-badge",
      })
    ).toBeInTheDocument();
  });

  it("affiche la nature interface", () => {
    const analysis = createAnalysisResult();

    renderDetails({
      classInfo: analysis.classes.find(
        (item) => item.type === "REPOSITORY"
      ),
    });

    expect(
      screen.getByText("interface", {
        selector: ".analysis-kind-badge",
      })
    ).toBeInTheDocument();
  });

  it("affiche la nature enum", () => {
    renderDetails({
      classInfo: createClassInfo({
        simpleName: "Statut",
        kind: "enum",
      }),
    });

    expect(
      screen.getByText("enum", {
        selector: ".analysis-kind-badge",
      })
    ).toBeInTheDocument();
  });
});

describe("ClassDetails - types architecturaux", () => {
  it.each([
    ["CONTROLLER", "Controller", "#2563eb", "#dbeafe"],
    ["SERVICE", "Service", "#b45309", "#fef3c7"],
    ["REPOSITORY", "Repository", "#7c3aed", "#ede9fe"],
    ["ENTITY", "Entity", "#15803d", "#dcfce7"],
    ["DTO", "DTO", "#0e7490", "#cffafe"],
    ["CONFIGURATION", "Configuration", "#9333ea", "#f3e8ff"],
    ["SECURITY", "Security", "#dc2626", "#fee2e2"],
    ["EXCEPTION", "Exception", "#475569", "#e2e8f0"],
    ["OTHER", "Autre", "#64748b", "#f1f5f9"],
    ["CUSTOM_TYPE", "CUSTOM_TYPE", "#64748b", "#f1f5f9"],
  ])(
    "affiche le libellé et les couleurs de %s",
    (type, label, color, background) => {
      renderDetails({
        classInfo: createClassInfo({ type }),
      });

      const badge = screen.getByText(label, {
        exact: true,
        selector: ".analysis-type-badge",
      });

      const reference = document.createElement("span");

      reference.style.color = color;
      reference.style.backgroundColor = background;

      expect(badge.style.color)
        .toBe(reference.style.color);

      expect(badge.style.backgroundColor)
        .toBe(reference.style.backgroundColor);
    }
  );
});

describe("ClassDetails - statistiques", () => {
  it.each([
    ["Méthodes", 8],
    ["Lignes", 150],
    ["Dépendances entrantes", 1],
    ["Dépendances sortantes", 3],
  ])(
    "affiche %s avec la valeur %s",
    (label, value) => {
      renderDetails();

      expectStat(label, value);
    }
  );

  it("affiche zéro méthode", () => {
    renderDetails({
      classInfo: createClassInfo({
        methodCount: 0,
      }),
    });

    expectStat("Méthodes", 0);
  });

  it("affiche zéro ligne", () => {
    renderDetails({
      classInfo: createClassInfo({
        lineCount: 0,
      }),
    });

    expectStat("Lignes", 0);
  });

  it("formate les grands nombres en français", () => {
    renderDetails({
      classInfo: createClassInfo({
        methodCount: 1234,
        lineCount: 12345,
      }),
    });

    expectStat("Méthodes", 1234);
    expectStat("Lignes", 12345);
  });

  it("gère les métriques numériques absentes", () => {
    renderDetails({
      classInfo: {
        ...createClassInfo(),
        methodCount: undefined,
        lineCount: null,
      },
    });

    expectStat("Méthodes", 0);
    expectStat("Lignes", 0);
  });

  it("compte les relations et non la somme des poids", () => {
    renderDetails();

    expectStat("Dépendances entrantes", 1);
    expectStat("Dépendances sortantes", 3);

    expect(getDependencyWeights("incoming"))
      .toEqual(["4 réf."]);

    expect(getDependencyWeights("outgoing"))
      .toEqual([
        "5 réf.",
        "3 réf.",
        "1 réf.",
      ]);
  });
});

describe("ClassDetails - annotations Java", () => {
  it("affiche le titre de la section", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", {
        name: "Annotations Java",
      })
    ).toBeInTheDocument();
  });

  it("affiche l'annotation Service", () => {
    renderDetails();

    expect(
      screen.getByText("@Service")
    ).toBeInTheDocument();
  });

  it("affiche plusieurs annotations", () => {
    renderDetails({
      classInfo: createClassInfo({
        annotations: [
          "RestController",
          "RequestMapping",
          "RequiredArgsConstructor",
        ],
      }),
    });

    expect(
      screen.getByText("@RestController")
    ).toBeInTheDocument();

    expect(
      screen.getByText("@RequestMapping")
    ).toBeInTheDocument();

    expect(
      screen.getByText("@RequiredArgsConstructor")
    ).toBeInTheDocument();
  });

  it("respecte l'ordre des annotations reçues", () => {
    const { container } = renderDetails({
      classInfo: createClassInfo({
        annotations: [
          "Service",
          "Transactional",
          "RequiredArgsConstructor",
        ],
      }),
    });

    const annotations = Array.from(
      container.querySelectorAll(
        ".analysis-annotation"
      )
    ).map((item) => item.textContent);

    expect(annotations).toEqual([
      "@Service",
      "@Transactional",
      "@RequiredArgsConstructor",
    ]);
  });

  it("affiche un état vide sans annotation", () => {
    renderDetails({
      classInfo: createClassInfo({
        annotations: [],
      }),
    });

    expect(
      screen.getByText(
        "Aucune annotation détectée."
      )
    ).toBeInTheDocument();
  });

  it("gère les annotations null", () => {
    renderDetails({
      classInfo: {
        ...createClassInfo(),
        annotations: null,
      },
    });

    expect(
      screen.getByText(
        "Aucune annotation détectée."
      )
    ).toBeInTheDocument();
  });

  it("gère les annotations absentes", () => {
    renderDetails({
      classInfo: {
        ...createClassInfo(),
        annotations: undefined,
      },
    });

    expect(
      screen.getByText(
        "Aucune annotation détectée."
      )
    ).toBeInTheDocument();
  });

  it("n'affiche pas le message vide si une annotation existe", () => {
    renderDetails();

    expect(
      screen.queryByText(
        "Aucune annotation détectée."
      )
    ).not.toBeInTheDocument();
  });

  it("affiche les annotations répétées sans les fusionner", () => {
    renderDetails({
      classInfo: createClassInfo({
        annotations: [
          "Tag",
          "Tag",
        ],
      }),
    });

    expect(
      screen.getAllByText("@Tag")
    ).toHaveLength(2);
  });
});

describe("ClassDetails - dépendances entrantes", () => {
  it("affiche le titre avec le nombre de relations", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", {
        name: "Dépendances entrantes (1)",
      })
    ).toBeInTheDocument();
  });

  it("affiche la classe source de la relation", () => {
    renderDetails();

    expect(
      getDependencyNames("incoming")
    ).toEqual([
      "UtilisateurController",
    ]);
  });

  it("affiche le poids de la relation entrante", () => {
    renderDetails();

    expect(
      getDependencyWeights("incoming")
    ).toEqual(["4 réf."]);
  });

  it("conserve le FQN source dans l'attribut title", () => {
    const { props } = renderDetails();

    const incoming = props.dependencies.find(
      (item) => item.to === props.classInfo.fqn
    );

    expect(
      getDependencyItems("incoming")[0]
        .querySelector("span")
    ).toHaveAttribute(
      "title",
      incoming.from
    );
  });

  it("trie les dépendances entrantes par poids décroissant", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          "com.example.First",
          classInfo.fqn,
          { FIELD: 1 }
        ),
        createDependency(
          "com.example.Second",
          classInfo.fqn,
          { FIELD: 5 }
        ),
        createDependency(
          "com.example.Third",
          classInfo.fqn,
          { FIELD: 3 }
        ),
      ],
    });

    expect(
      getDependencyNames("incoming")
    ).toEqual([
      "Second",
      "Third",
      "First",
    ]);
  });

  it("départage les poids entrants égaux par FQN", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          "com.z.Demo",
          classInfo.fqn,
          { FIELD: 2 }
        ),
        createDependency(
          "com.a.Demo",
          classInfo.fqn,
          { FIELD: 2 }
        ),
      ],
    });

    const fqns = getDependencyItems("incoming")
      .map((item) =>
        item.querySelector("span").title
      );

    expect(fqns).toEqual([
      "com.a.Demo",
      "com.z.Demo",
    ]);
  });

  it("affiche un état vide sans dépendance entrante", () => {
    const analysis = createAnalysisResult();

    renderDetails({
      classInfo: analysis.classes.find(
        (item) => item.type === "CONTROLLER"
      ),
    });

    expectStat("Dépendances entrantes", 0);

    expect(
      within(getDependencySection("incoming"))
        .getByText("Aucune dépendance détectée.")
    ).toBeInTheDocument();
  });

  it("exclut les relations qui ne ciblent pas la classe", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          "com.example.A",
          "com.example.B"
        ),
        createDependency(
          "com.example.C",
          classInfo.fqn
        ),
      ],
    });

    expect(
      getDependencyNames("incoming")
    ).toEqual(["C"]);
  });
});

describe("ClassDetails - dépendances sortantes", () => {
  it("affiche le titre avec le nombre de relations", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", {
        name: "Dépendances sortantes (3)",
      })
    ).toBeInTheDocument();
  });

  it("affiche les classes cibles", () => {
    renderDetails();

    expect(
      getDependencyNames("outgoing")
    ).toEqual([
      "Utilisateur",
      "UtilisateurRepository",
      "UtilisateurDTO",
    ]);
  });

  it("affiche les poids dans l'ordre décroissant", () => {
    renderDetails();

    expect(
      getDependencyWeights("outgoing")
    ).toEqual([
      "5 réf.",
      "3 réf.",
      "1 réf.",
    ]);
  });

  it("conserve les FQN cibles dans les attributs title", () => {
    const { props } = renderDetails();

    const expected = props.dependencies
      .filter(
        (item) => item.from === props.classInfo.fqn
      )
      .map((item) => item.to)
      .sort();

    const actual = getDependencyItems("outgoing")
      .map((item) =>
        item.querySelector("span").title
      )
      .sort();

    expect(actual).toEqual(expected);
  });

  it("départage les poids sortants égaux par FQN", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          classInfo.fqn,
          "com.z.Demo",
          { FIELD: 3 }
        ),
        createDependency(
          classInfo.fqn,
          "com.a.Demo",
          { FIELD: 3 }
        ),
      ],
    });

    const fqns = getDependencyItems("outgoing")
      .map((item) =>
        item.querySelector("span").title
      );

    expect(fqns).toEqual([
      "com.a.Demo",
      "com.z.Demo",
    ]);
  });

  it("affiche un état vide sans dépendance sortante", () => {
    const analysis = createAnalysisResult();

    renderDetails({
      classInfo: analysis.classes.find(
        (item) => item.type === "DTO"
      ),
    });

    expectStat("Dépendances sortantes", 0);

    expect(
      within(getDependencySection("outgoing"))
        .getByText("Aucune dépendance détectée.")
    ).toBeInTheDocument();
  });

  it("exclut les relations provenant d'autres classes", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          "com.example.A",
          "com.example.B"
        ),
        createDependency(
          classInfo.fqn,
          "com.example.C"
        ),
      ],
    });

    expect(
      getDependencyNames("outgoing")
    ).toEqual(["C"]);
  });

  it("formate les grands poids en français", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          classInfo.fqn,
          "com.example.Target",
          { USAGE: 12345 }
        ),
      ],
    });

    const formatted =
      new Intl.NumberFormat("fr-FR")
        .format(12345);

    expect(
      getDependencyWeights("outgoing")
    ).toEqual([`${formatted} réf.`]);
  });
});

describe("ClassDetails - cohérence des dépendances", () => {
  it("gère un tableau de dépendances vide", () => {
    renderDetails({
      dependencies: [],
    });

    expectStat("Dépendances entrantes", 0);
    expectStat("Dépendances sortantes", 0);

    expect(
      screen.getAllByText(
        "Aucune dépendance détectée."
      )
    ).toHaveLength(2);
  });

  it("gère la propriété dependencies absente", () => {
    render(
      <ClassDetails
        classInfo={createClassInfo()}
        onClose={vi.fn()}
      />
    );

    expectStat("Dépendances entrantes", 0);
    expectStat("Dépendances sortantes", 0);
  });

  it("gère une classe isolée dans un graphe non vide", () => {
    renderDetails({
      classInfo: createClassInfo({
        simpleName: "IsolatedClass",
        packageName: "com.example",
      }),
    });

    expectStat("Dépendances entrantes", 0);
    expectStat("Dépendances sortantes", 0);
  });

  it("distingue les deux directions d'une relation réciproque", () => {
    const classInfo = createClassInfo();

    const other = "com.example.Other";

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          other,
          classInfo.fqn,
          { FIELD: 2 }
        ),
        createDependency(
          classInfo.fqn,
          other,
          { USAGE: 5 }
        ),
      ],
    });

    expectStat("Dépendances entrantes", 1);
    expectStat("Dépendances sortantes", 1);

    expect(
      getDependencyWeights("incoming")
    ).toEqual(["2 réf."]);

    expect(
      getDependencyWeights("outgoing")
    ).toEqual(["5 réf."]);
  });

  it("ne modifie pas l'ordre des dépendances reçues", () => {
    const dependencies =
      createAnalysisResult().dependencies;

    const before = dependencies.map(
      (item) => `${item.from}->${item.to}`
    );

    renderDetails({ dependencies });

    expect(
      dependencies.map(
        (item) => `${item.from}->${item.to}`
      )
    ).toEqual(before);
  });

  it("distingue les classes portant le même nom simple", () => {
    const classInfo = createClassInfo();

    renderDetails({
      classInfo,
      dependencies: [
        createDependency(
          classInfo.fqn,
          "com.a.Demo"
        ),
        createDependency(
          classInfo.fqn,
          "com.b.Demo"
        ),
      ],
    });

    expectStat("Dépendances sortantes", 2);

    expect(
      getDependencyNames("outgoing")
    ).toEqual(["Demo", "Demo"]);

    expect(
      getDependencyItems("outgoing")
        .map((item) =>
          item.querySelector("span").title
        )
    ).toEqual([
      "com.a.Demo",
      "com.b.Demo",
    ]);
  });
});

describe("ClassDetails - fermeture", () => {
  it("appelle le callback onClose au clic", async () => {
    const { user, onClose } = renderDetails();

    await user.click(getCloseButton());

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ne déclenche pas onClose au montage", () => {
    const { onClose } = renderDetails();

    expect(onClose).not.toHaveBeenCalled();
  });

  it("conserve le panneau tant que le parent ne change pas la sélection", async () => {
    const { user } = renderDetails();

    await user.click(getCloseButton());

    expect(getPanel()).toBeInTheDocument();
  });

  it("permet la fermeture avec la touche Entrée", async () => {
    const { user, onClose } = renderDetails();

    const button = getCloseButton();

    button.focus();

    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("permet la fermeture avec la touche Espace", async () => {
    const { user, onClose } = renderDetails();

    getCloseButton().focus();

    await user.keyboard(" ");

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ClassDetails - mise à jour des données", () => {
  it("actualise le nom et les métadonnées", () => {
    const { rerender, props } = renderDetails();

    const target = createAnalysisResult()
      .classes.find(
        (item) => item.type === "CONTROLLER"
      );

    rerender(
      <ClassDetails
        {...props}
        classInfo={target}
      />
    );

    expect(
      screen.getByRole("heading", {
        name: "UtilisateurController",
      })
    ).toBeInTheDocument();

    expect(
      getMetadata("Nom pleinement qualifié")
        .textContent
    ).toBe(target.fqn);
  });

  it("recalcule les statistiques après changement de classe", () => {
    const { rerender, props } = renderDetails();

    const target = createAnalysisResult()
      .classes.find(
        (item) => item.type === "CONTROLLER"
      );

    rerender(
      <ClassDetails
        {...props}
        classInfo={target}
      />
    );

    expectStat("Méthodes", 5);
    expectStat("Lignes", 108);
    expectStat("Dépendances entrantes", 0);
    expectStat("Dépendances sortantes", 2);
  });

  it("actualise les annotations", () => {
    const { rerender, props } = renderDetails();

    rerender(
      <ClassDetails
        {...props}
        classInfo={createClassInfo({
          annotations: ["Transactional"],
        })}
      />
    );

    expect(
      screen.getByText("@Transactional")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("@Service")
    ).not.toBeInTheDocument();
  });

  it("recalcule les dépendances si le graphe change", () => {
    const { rerender, props } = renderDetails();

    rerender(
      <ClassDetails
        {...props}
        dependencies={[
          createDependency(
            props.classInfo.fqn,
            "com.example.NewTarget",
            { FIELD: 7 }
          ),
        ]}
      />
    );

    expectStat("Dépendances entrantes", 0);
    expectStat("Dépendances sortantes", 1);

    expect(
      getDependencyNames("outgoing")
    ).toEqual(["NewTarget"]);

    expect(
      getDependencyWeights("outgoing")
    ).toEqual(["7 réf."]);
  });

  it("masque le panneau lorsque la sélection devient null", () => {
    const { rerender, props, container } =
      renderDetails();

    rerender(
      <ClassDetails
        {...props}
        classInfo={null}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("affiche le panneau lorsqu'une classe est sélectionnée", () => {
    const { rerender, props } = renderDetails({
      classInfo: null,
    });

    rerender(
      <ClassDetails
        {...props}
        classInfo={createClassInfo()}
      />
    );

    expect(getPanel()).toBeInTheDocument();
  });
});

describe("ClassDetails - accessibilité", () => {
  it("possède un nom accessible pour le panneau", () => {
    renderDetails();

    expect(getPanel()).toHaveAccessibleName(
      "Détails de la classe sélectionnée"
    );
  });

  it("possède un nom accessible pour le bouton de fermeture", () => {
    renderDetails();

    expect(getCloseButton()).toHaveAccessibleName(
      "Fermer les détails"
    );
  });

  it("utilise un bouton de type button", () => {
    renderDetails();

    expect(getCloseButton()).toHaveAttribute(
      "type",
      "button"
    );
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

  it("utilise une liste descriptive pour les métadonnées", () => {
    const { container } = renderDetails();

    const metadata = container.querySelector("dl");

    expect(metadata).toBeInTheDocument();

    expect(
      metadata.querySelectorAll("dt")
    ).toHaveLength(3);

    expect(
      metadata.querySelectorAll("dd")
    ).toHaveLength(3);
  });

  it("utilise des listes pour les dépendances", () => {
    renderDetails();

    expect(
      within(getPanel()).getAllByRole("list")
    ).toHaveLength(2);
  });

  it("présente les poids sous forme de texte visible", () => {
    renderDetails();

    expect(
      within(getDependencySection("incoming"))
        .getByText("4 réf.")
    ).toBeVisible();

    expect(
      within(getDependencySection("outgoing"))
        .getByText("5 réf.")
    ).toBeVisible();
  });
});