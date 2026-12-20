import { describe, it, expect } from "vitest";

import {
  CLASS_TYPES,
  DEPENDENCY_KINDS,
  getClassTypeInfo,
  getDependencyKindLabel,
  getSimpleName,
  formatNumber,
  getTypeDistribution,
  calculatePercentage,
  normalizeSearch,
  filterClasses,
  filterDependencies,
} from "../../utils/analysisUtils.js";

const CLASSES = [
  {
    fqn: "com.example.controller.AdminController",
    simpleName: "AdminController",
    packageName: "com.example.controller",
    filePath: "src/controller/AdminController.java",
    type: "CONTROLLER",
    kind: "class",
    annotations: ["RestController", "RequestMapping"],
    methodCount: 5,
    lineCount: 108,
  },
  {
    fqn: "com.example.service.RendezVousService",
    simpleName: "RendezVousService",
    packageName: "com.example.service",
    filePath: "src/service/RendezVousService.java",
    type: "SERVICE",
    kind: "class",
    annotations: ["Service"],
    methodCount: 8,
    lineCount: 150,
  },
  {
    fqn: "com.example.repository.RendezVousRepository",
    simpleName: "RendezVousRepository",
    packageName: "com.example.repository",
    filePath: "src/repository/RendezVousRepository.java",
    type: "REPOSITORY",
    kind: "interface",
    annotations: ["Repository"],
    methodCount: 3,
    lineCount: 25,
  },
  {
    fqn: "com.example.entity.RendezVous",
    simpleName: "RendezVous",
    packageName: "com.example.entity",
    filePath: "src/entity/RendezVous.java",
    type: "ENTITY",
    kind: "class",
    annotations: ["Entity"],
    methodCount: 2,
    lineCount: 60,
  },
  {
    fqn: "com.example.dto.EmployeDTO",
    simpleName: "EmployeDTO",
    packageName: "com.example.dto",
    filePath: "src/dto/EmployeDTO.java",
    type: "DTO",
    kind: "class",
    methodCount: 0,
    lineCount: 20,
  },
];

const DEPENDENCIES = [
  {
    from: CLASSES[0].fqn,
    to: CLASSES[1].fqn,
    weight: 3,
    kinds: {
      FIELD: 1,
      USAGE: 2,
    },
  },
  {
    from: CLASSES[1].fqn,
    to: CLASSES[2].fqn,
    weight: 2,
    kinds: {
      FIELD: 1,
      PARAMETER: 1,
    },
  },
  {
    from: CLASSES[2].fqn,
    to: CLASSES[3].fqn,
    weight: 1,
    kinds: {
      EXTENDS: 1,
    },
  },
  {
    from: CLASSES[1].fqn,
    to: CLASSES[3].fqn,
    weight: 4,
    kinds: {
      RETURN_TYPE: 1,
      USAGE: 3,
    },
  },
];

describe("CLASS_TYPES", () => {
  it("contient les neuf types de classes Java", () => {
    expect(Object.keys(CLASS_TYPES)).toEqual([
      "CONTROLLER",
      "SERVICE",
      "REPOSITORY",
      "ENTITY",
      "DTO",
      "CONFIGURATION",
      "SECURITY",
      "EXCEPTION",
      "OTHER",
    ]);
  });

  it("fournit un libellé et des couleurs pour chaque type", () => {
    for (const info of Object.values(CLASS_TYPES)) {
      expect(info.label).toBeTruthy();
      expect(info.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(info.background).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("DEPENDENCY_KINDS", () => {
  it("contient les neuf types de dépendances", () => {
    expect(Object.keys(DEPENDENCY_KINDS)).toEqual([
      "EXTENDS",
      "IMPLEMENTS",
      "FIELD",
      "PARAMETER",
      "RETURN_TYPE",
      "INSTANTIATION",
      "STATIC_REFERENCE",
      "LOCAL_VARIABLE",
      "USAGE",
    ]);
  });
});

describe("getClassTypeInfo", () => {
  it.each([
    ["CONTROLLER", "Controller"],
    ["SERVICE", "Service"],
    ["REPOSITORY", "Repository"],
    ["ENTITY", "Entity"],
    ["DTO", "DTO"],
    ["CONFIGURATION", "Configuration"],
    ["SECURITY", "Security"],
    ["EXCEPTION", "Exception"],
    ["OTHER", "Autre"],
  ])("retourne les informations du type %s", (type, label) => {
    expect(getClassTypeInfo(type)).toEqual({
      label,
      color: CLASS_TYPES[type].color,
      background: CLASS_TYPES[type].background,
    });
  });

  it("utilise une présentation neutre pour un type inconnu", () => {
    expect(getClassTypeInfo("CUSTOM")).toEqual({
      label: "CUSTOM",
      color: "#64748b",
      background: "#f1f5f9",
    });
  });

  it.each([null, undefined, ""])(
    "utilise le libellé Inconnu pour %j",
    (type) => {
      expect(getClassTypeInfo(type).label).toBe("Inconnu");
    }
  );
});

describe("getDependencyKindLabel", () => {
  it.each([
    ["EXTENDS", "Héritage"],
    ["IMPLEMENTS", "Implémentation"],
    ["FIELD", "Attribut"],
    ["PARAMETER", "Paramètre"],
    ["RETURN_TYPE", "Type de retour"],
    ["INSTANTIATION", "Instanciation"],
    ["STATIC_REFERENCE", "Référence statique"],
    ["LOCAL_VARIABLE", "Variable locale"],
    ["USAGE", "Utilisation"],
  ])("retourne le libellé de %s", (kind, label) => {
    expect(getDependencyKindLabel(kind)).toBe(label);
  });

  it("conserve un type inconnu", () => {
    expect(
      getDependencyKindLabel("CUSTOM")
    ).toBe("CUSTOM");
  });

  it("conserve une valeur nulle", () => {
    expect(getDependencyKindLabel(null)).toBeNull();
  });

  it("conserve une valeur undefined", () => {
    expect(
      getDependencyKindLabel(undefined)
    ).toBeUndefined();
  });
});

describe("getSimpleName", () => {
  it("extrait le nom simple d'une classe", () => {
    expect(
      getSimpleName("com.example.AdminController")
    ).toBe("AdminController");
  });

  it("conserve un nom sans package", () => {
    expect(getSimpleName("AdminController")).toBe(
      "AdminController"
    );
  });

  it("conserve le nom d'une classe interne", () => {
    expect(
      getSimpleName("com.example.Outer$Inner")
    ).toBe("Outer$Inner");
  });

  it.each(["", null, undefined, 123, {}])(
    "retourne une chaîne vide pour %j",
    (value) => {
      expect(getSimpleName(value)).toBe("");
    }
  );
});

describe("formatNumber", () => {
  it("formate un entier simple", () => {
    expect(formatNumber(41)).toBe("41");
  });

  it("formate un nombre décimal en français", () => {
    expect(formatNumber(43.78)).toBe("43,78");
  });

  it("formate les milliers", () => {
    const formatted = formatNumber(1234);

    expect(
      formatted.replace(/\s/g, " ")
    ).toBe("1 234");
  });

  it("formate un nombre négatif", () => {
    expect(formatNumber(-10)).toBe("-10");
  });

  it.each([0, null, undefined])(
    "retourne zéro pour %j",
    (value) => {
      expect(formatNumber(value)).toBe("0");
    }
  );
});

describe("getTypeDistribution", () => {
  it("trie les types par effectif décroissant", () => {
    const result = getTypeDistribution({
      DTO: 2,
      SERVICE: 5,
      CONTROLLER: 8,
    });

    expect(result.map((item) => item.type)).toEqual([
      "CONTROLLER",
      "SERVICE",
      "DTO",
    ]);

    expect(result.map((item) => item.count)).toEqual([
      8, 5, 2,
    ]);
  });

  it("trie les effectifs égaux par libellé", () => {
    const result = getTypeDistribution({
      REPOSITORY: 8,
      ENTITY: 8,
      CONTROLLER: 8,
    });

    expect(result.map((item) => item.type)).toEqual([
      "CONTROLLER",
      "ENTITY",
      "REPOSITORY",
    ]);
  });

  it("exclut les effectifs nuls et négatifs", () => {
    const result = getTypeDistribution({
      CONTROLLER: 5,
      SERVICE: 0,
      ENTITY: -2,
    });

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("CONTROLLER");
  });

  it("enrichit les résultats avec les informations visuelles", () => {
    expect(
      getTypeDistribution({ SERVICE: 3 })
    ).toEqual([
      {
        type: "SERVICE",
        count: 3,
        ...CLASS_TYPES.SERVICE,
      },
    ]);
  });

  it("prend en charge un type inconnu", () => {
    const result = getTypeDistribution({
      CUSTOM: 2,
    });

    expect(result[0]).toMatchObject({
      type: "CUSTOM",
      count: 2,
      label: "CUSTOM",
    });
  });

  it.each([{}, null, undefined])(
    "retourne une distribution vide pour %j",
    (value) => {
      expect(getTypeDistribution(value)).toEqual([]);
    }
  );

  it("ne modifie pas les données originales", () => {
    const counts = Object.freeze({
      DTO: 2,
      CONTROLLER: 8,
    });

    getTypeDistribution(counts);

    expect(counts).toEqual({
      DTO: 2,
      CONTROLLER: 8,
    });
  });
});

describe("calculatePercentage", () => {
  it("calcule un pourcentage simple", () => {
    expect(calculatePercentage(25, 100)).toBe(25);
  });

  it("calcule une proportion de Gestion RDV", () => {
    expect(
      calculatePercentage(8, 41)
    ).toBeCloseTo(19.512195, 5);
  });

  it("retourne 100 lorsque les valeurs sont égales", () => {
    expect(calculatePercentage(41, 41)).toBe(100);
  });

  it("retourne zéro pour un effectif nul", () => {
    expect(calculatePercentage(0, 41)).toBe(0);
  });

  it("évite une division par zéro", () => {
    expect(calculatePercentage(5, 0)).toBe(0);
  });

  it("retourne zéro pour un total négatif", () => {
    expect(calculatePercentage(5, -10)).toBe(0);
  });

  it("ne plafonne pas les pourcentages à 100", () => {
    expect(calculatePercentage(15, 10)).toBe(150);
  });
});

describe("normalizeSearch", () => {
  it("supprime les espaces aux extrémités", () => {
    expect(
      normalizeSearch("  AdminController  ")
    ).toBe("admincontroller");
  });

  it("convertit les majuscules en minuscules", () => {
    expect(normalizeSearch("SERVICE")).toBe("service");
  });

  it("supprime les accents", () => {
    expect(
      normalizeSearch("Évaluation")
    ).toBe("evaluation");
  });

  it("normalise plusieurs accents", () => {
    expect(
      normalizeSearch("  DéPENDANCES ÉTUDIÉES  ")
    ).toBe("dependances etudiees");
  });

  it.each(["", null, undefined])(
    "normalise une valeur absente : %j",
    (value) => {
      expect(normalizeSearch(value)).toBe("");
    }
  );

  it("convertit une valeur numérique en chaîne", () => {
    expect(normalizeSearch(123)).toBe("123");
  });
});

describe("filterClasses", () => {
  it("retourne toutes les classes sans filtre", () => {
    expect(filterClasses(CLASSES)).toEqual(CLASSES);
  });

  it("recherche une classe par son nom simple", () => {
    expect(
      filterClasses(CLASSES, "AdminController")
    ).toEqual([CLASSES[0]]);
  });

  it("ignore la casse et les espaces", () => {
    expect(
      filterClasses(CLASSES, "  ADMINCONTROLLER  ")
    ).toEqual([CLASSES[0]]);
  });

  it("recherche par nom pleinement qualifié", () => {
    expect(
      filterClasses(CLASSES, CLASSES[1].fqn)
    ).toEqual([CLASSES[1]]);
  });

  it("recherche par package", () => {
    expect(
      filterClasses(CLASSES, "com.example.repository")
    ).toEqual([CLASSES[2]]);
  });

  it("recherche par chemin de fichier", () => {
    expect(
      filterClasses(CLASSES, "src/entity/")
    ).toEqual([CLASSES[3]]);
  });

  it("recherche par annotation", () => {
    expect(
      filterClasses(CLASSES, "RestController")
    ).toEqual([CLASSES[0]]);
  });

  it("recherche par nature de classe", () => {
    expect(
      filterClasses(CLASSES, "interface")
    ).toEqual([CLASSES[2]]);
  });

  it("filtre les classes par type", () => {
    expect(
      filterClasses(CLASSES, "", "SERVICE")
    ).toEqual([CLASSES[1]]);
  });

  it("combine la recherche et le filtre de type", () => {
    expect(
      filterClasses(CLASSES, "RendezVous", "ENTITY")
    ).toEqual([CLASSES[3]]);
  });

  it("retourne plusieurs résultats correspondants", () => {
    expect(
      filterClasses(CLASSES, "rendezvous")
    ).toEqual([
      CLASSES[1],
      CLASSES[2],
      CLASSES[3],
    ]);
  });

  it("ignore les accents de la recherche", () => {
    expect(
      filterClasses(CLASSES, "EmployéDTO")
    ).toEqual([CLASSES[4]]);
  });

  it("gère une classe sans annotations", () => {
    expect(
      filterClasses(CLASSES, "EmployeDTO")
    ).toEqual([CLASSES[4]]);
  });

  it("retourne un tableau vide sans correspondance", () => {
    expect(
      filterClasses(CLASSES, "inexistante")
    ).toEqual([]);
  });

  it("retourne un tableau vide pour un type incompatible", () => {
    expect(
      filterClasses(CLASSES, "AdminController", "ENTITY")
    ).toEqual([]);
  });

  it("gère une liste vide", () => {
    expect(filterClasses([])).toEqual([]);
  });

  it("ne modifie pas la liste originale", () => {
    const original = structuredClone(CLASSES);

    filterClasses(CLASSES, "RendezVous", "SERVICE");

    expect(CLASSES).toEqual(original);
  });
});

describe("filterDependencies", () => {
  it("retourne toutes les dépendances sans filtre", () => {
    expect(
      filterDependencies(DEPENDENCIES)
    ).toEqual(DEPENDENCIES);
  });

  it("recherche une dépendance par sa source", () => {
    expect(
      filterDependencies(DEPENDENCIES, "AdminController")
    ).toEqual([DEPENDENCIES[0]]);
  });

  it("recherche également par la destination", () => {
    expect(
      filterDependencies(
        DEPENDENCIES,
        "RendezVousRepository"
      )
    ).toEqual([
      DEPENDENCIES[1],
      DEPENDENCIES[2],
    ]);
  });

  it("ignore la casse et les espaces", () => {
    expect(
      filterDependencies(
        DEPENDENCIES,
        "  ADMINCONTROLLER  "
      )
    ).toEqual([DEPENDENCIES[0]]);
  });

  it("filtre par type FIELD", () => {
    expect(
      filterDependencies(DEPENDENCIES, "", "FIELD")
    ).toEqual([
      DEPENDENCIES[0],
      DEPENDENCIES[1],
    ]);
  });

  it("filtre par type EXTENDS", () => {
    expect(
      filterDependencies(DEPENDENCIES, "", "EXTENDS")
    ).toEqual([DEPENDENCIES[2]]);
  });

  it("combine recherche et type de dépendance", () => {
    expect(
      filterDependencies(
        DEPENDENCIES,
        "AdminController",
        "USAGE"
      )
    ).toEqual([DEPENDENCIES[0]]);
  });

  it("retourne un tableau vide pour un filtre incompatible", () => {
    expect(
      filterDependencies(
        DEPENDENCIES,
        "AdminController",
        "EXTENDS"
      )
    ).toEqual([]);
  });

  it("retourne un tableau vide sans correspondance", () => {
    expect(
      filterDependencies(DEPENDENCIES, "inexistante")
    ).toEqual([]);
  });

  it("gère une dépendance sans propriété kinds", () => {
    const dependency = {
      from: CLASSES[0].fqn,
      to: CLASSES[1].fqn,
      weight: 1,
    };

    expect(
      filterDependencies([dependency])
    ).toEqual([dependency]);

    expect(
      filterDependencies([dependency], "", "FIELD")
    ).toEqual([]);
  });

  it("gère une propriété kinds nulle", () => {
    const dependency = {
      from: CLASSES[0].fqn,
      to: CLASSES[1].fqn,
      weight: 1,
      kinds: null,
    };

    expect(
      filterDependencies([dependency], "", "FIELD")
    ).toEqual([]);
  });

  it("ignore les propriétés héritées de kinds", () => {
    const dependency = {
      from: CLASSES[0].fqn,
      to: CLASSES[1].fqn,
      weight: 1,
      kinds: Object.create({ FIELD: 1 }),
    };

    expect(
      filterDependencies([dependency], "", "FIELD")
    ).toEqual([]);
  });

  it("gère une liste vide", () => {
    expect(filterDependencies([])).toEqual([]);
  });

  it("ne modifie pas les dépendances originales", () => {
    const original = structuredClone(DEPENDENCIES);

    filterDependencies(DEPENDENCIES, "", "FIELD");

    expect(DEPENDENCIES).toEqual(original);
  });
});