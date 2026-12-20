import { describe, it, expect } from "vitest";

import {
  isValidAnalysisResponse,
  INVALID_ANALYSIS_RESPONSE_MESSAGE,
} from "../../utils/analysisValidator";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  INVALID_PROJECT_ID,
  createAnalysisResult,
  createEmptyAnalysis,
  createPartialAnalysis,
  createLargeAnalysis,
} from "../fixtures/analysisFixtures";

function validate(response, projectId = PROJECT_ID) {
  return isValidAnalysisResponse(response, projectId);
}

function modifyResponse(changes) {
  return {
    ...createAnalysisResult(),
    ...changes,
  };
}

function modifyClass(changes) {
  const response = createAnalysisResult();

  response.classes[0] = {
    ...response.classes[0],
    ...changes,
  };

  return response;
}

function modifyDependency(changes) {
  const response = createAnalysisResult();

  response.dependencies[0] = {
    ...response.dependencies[0],
    ...changes,
  };

  return response;
}

describe("analysisValidator - réponses valides", () => {
  it.each([
    ["standard", createAnalysisResult],
    ["vide", createEmptyAnalysis],
    ["partielle", createPartialAnalysis],
    ["volumineuse", createLargeAnalysis],
  ])("accepte une analyse %s", (_label, factory) => {
    expect(validate(factory())).toBe(true);
  });

  it("accepte un UUID en majuscules dans la réponse", () => {
    expect(
      validate(
        modifyResponse({
          projectId: PROJECT_ID.toUpperCase(),
        })
      )
    ).toBe(true);
  });

  it("accepte un UUID demandé en majuscules", () => {
    expect(
      validate(
        createAnalysisResult(),
        PROJECT_ID.toUpperCase()
      )
    ).toBe(true);
  });

  it("accepte des propriétés supplémentaires", () => {
    expect(
      validate(
        modifyResponse({
          apiVersion: "2.0",
        })
      )
    ).toBe(true);
  });

  it("accepte un package Java par défaut", () => {
    expect(
      validate(
        modifyClass({
          packageName: "",
        })
      )
    ).toBe(true);
  });

  it("accepte une classe sans annotation", () => {
    expect(
      validate(
        modifyClass({
          annotations: [],
        })
      )
    ).toBe(true);
  });

  it("accepte une classe sans méthode", () => {
    expect(
      validate(
        modifyClass({
          methodCount: 0,
        })
      )
    ).toBe(true);
  });

  it("accepte un nombre de lignes nul", () => {
    expect(
      validate(
        modifyClass({
          lineCount: 0,
        })
      )
    ).toBe(true);
  });

  it("accepte des catégories de classes à zéro", () => {
    const response = createAnalysisResult();

    response.countByType.SECURITY = 0;

    expect(validate(response)).toBe(true);
  });

  it("accepte une analyse sans dépendance", () => {
    expect(
      validate(
        modifyResponse({
          dependencies: [],
          dependencyCount: 0,
        })
      )
    ).toBe(true);
  });

  it("accepte une analyse vide avec des erreurs de parsing", () => {
    const response = createEmptyAnalysis();

    response.parseErrors = ["Erreur syntaxique"];

    expect(validate(response)).toBe(true);
  });

  it("accepte des dépendances réciproques", () => {
    const response = createAnalysisResult();
    const dependency = response.dependencies[0];

    response.dependencies.push({
      from: dependency.to,
      to: dependency.from,
      weight: 1,
      kinds: { FIELD: 1 },
    });

    response.dependencyCount =
      response.dependencies.length;

    expect(validate(response)).toBe(true);
  });

  it("accepte un nouveau type de classe cohérent", () => {
    const response = createAnalysisResult();
    const classInfo = response.classes[0];

    response.countByType[classInfo.type] -= 1;
    classInfo.type = "FUTURE_TYPE";
    response.countByType.FUTURE_TYPE = 1;

    expect(validate(response)).toBe(true);
  });

  it("accepte une nouvelle nature de dépendance", () => {
    expect(
      validate(
        modifyDependency({
          weight: 2,
          kinds: { FUTURE_KIND: 2 },
        })
      )
    ).toBe(true);
  });

  it("accepte un objet sans prototype", () => {
    const response = Object.assign(
      Object.create(null),
      createAnalysisResult()
    );

    expect(validate(response)).toBe(true);
  });
});

describe("analysisValidator - structure globale", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet vide", {}],
    ["tableau vide", []],
    ["chaîne", "invalid"],
    ["nombre", 123],
    ["booléen", true],
    ["date", new Date()],
    ["map", new Map()],
    ["set", new Set()],
    ["fonction", () => ({})],
  ])("refuse une réponse de type %s", (_label, value) => {
    expect(validate(value)).toBe(false);
  });

  it.each([
    "projectId",
    "classCount",
    "dependencyCount",
    "countByType",
    "classes",
    "dependencies",
    "parseErrors",
  ])("refuse une réponse sans %s", (property) => {
    const response = createAnalysisResult();

    delete response[property];

    expect(validate(response)).toBe(false);
  });
});

describe("analysisValidator - identification du projet", () => {
  it.each([
    ["UUID différent", SECOND_PROJECT_ID],
    ["UUID invalide", INVALID_PROJECT_ID],
    ["chaîne vide", ""],
    ["null", null],
    ["undefined", undefined],
    ["nombre", 123],
    ["objet", {}],
    ["tableau", []],
  ])("refuse un UUID reçu : %s", (_label, value) => {
    expect(
      validate(
        modifyResponse({
          projectId: value,
        })
      )
    ).toBe(false);
  });

  it.each([
    ["UUID différent", SECOND_PROJECT_ID],
    ["UUID invalide", INVALID_PROJECT_ID],
    ["chaîne vide", ""],
    ["null", null],
    ["undefined", undefined],
    ["nombre", 123],
    ["objet", {}],
    ["tableau", []],
  ])("refuse un UUID demandé : %s", (_label, value) => {
    expect(
      isValidAnalysisResponse(
        createAnalysisResult(),
        value
      )
    ).toBe(false);
  });
});

describe("analysisValidator - compteurs", () => {
  const invalidValues = [
    ["négatif", -1],
    ["décimal", 1.5],
    ["chaîne", "5"],
    ["null", null],
    ["undefined", undefined],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["entier non sûr", Number.MAX_SAFE_INTEGER + 1],
    ["booléen", true],
    ["objet", {}],
  ];

  it.each(invalidValues)(
    "refuse classCount : %s",
    (_label, value) => {
      expect(
        validate(
          modifyResponse({
            classCount: value,
          })
        )
      ).toBe(false);
    }
  );

  it.each(invalidValues)(
    "refuse dependencyCount : %s",
    (_label, value) => {
      expect(
        validate(
          modifyResponse({
            dependencyCount: value,
          })
        )
      ).toBe(false);
    }
  );

  it("refuse un nombre de classes supérieur au tableau", () => {
    expect(
      validate(
        modifyResponse({ classCount: 100 })
      )
    ).toBe(false);
  });

  it("refuse un nombre de classes inférieur au tableau", () => {
    expect(
      validate(
        modifyResponse({ classCount: 1 })
      )
    ).toBe(false);
  });

  it("refuse un nombre de dépendances supérieur au tableau", () => {
    expect(
      validate(
        modifyResponse({ dependencyCount: 100 })
      )
    ).toBe(false);
  });

  it("refuse un nombre de dépendances inférieur au tableau", () => {
    expect(
      validate(
        modifyResponse({ dependencyCount: 1 })
      )
    ).toBe(false);
  });
});

describe("analysisValidator - classes Java", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet", {}],
    ["chaîne", "class"],
    ["nombre", 123],
  ])("refuse un tableau classes de type %s", (_label, value) => {
    expect(
      validate(
        modifyResponse({ classes: value })
      )
    ).toBe(false);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet vide", {}],
    ["tableau", []],
    ["chaîne", "class"],
    ["nombre", 123],
  ])("refuse une classe de type %s", (_label, value) => {
    const response = createAnalysisResult();

    response.classes[0] = value;

    expect(validate(response)).toBe(false);
  });

  it.each([
    "fqn",
    "simpleName",
    "packageName",
    "filePath",
    "type",
    "kind",
    "annotations",
    "methodCount",
    "lineCount",
  ])("refuse une classe sans %s", (property) => {
    const response = createAnalysisResult();

    delete response.classes[0][property];

    expect(validate(response)).toBe(false);
  });

  it.each([
    ["fqn vide", { fqn: "" }],
    ["fqn blanc", { fqn: "   " }],
    ["fqn numérique", { fqn: 123 }],
    ["nom vide", { simpleName: "" }],
    ["nom null", { simpleName: null }],
    ["package null", { packageName: null }],
    ["package numérique", { packageName: 123 }],
    ["chemin vide", { filePath: "" }],
    ["chemin null", { filePath: null }],
    ["type vide", { type: "" }],
    ["type numérique", { type: 123 }],
    ["nature vide", { kind: "" }],
    ["nature null", { kind: null }],
    ["annotations null", { annotations: null }],
    ["annotations objet", { annotations: {} }],
    ["annotations chaîne", { annotations: "Service" }],
    ["annotation numérique", { annotations: [123] }],
    ["annotation null", { annotations: [null] }],
    ["méthodes négatives", { methodCount: -1 }],
    ["méthodes décimales", { methodCount: 1.5 }],
    ["méthodes chaîne", { methodCount: "3" }],
    ["méthodes infinies", { methodCount: Infinity }],
    ["lignes négatives", { lineCount: -1 }],
    ["lignes décimales", { lineCount: 1.5 }],
    ["lignes chaîne", { lineCount: "50" }],
    ["lignes NaN", { lineCount: NaN }],
  ])("refuse une classe contenant : %s", (_label, changes) => {
    expect(
      validate(modifyClass(changes))
    ).toBe(false);
  });

  it("refuse deux classes ayant le même FQN", () => {
    const response = createAnalysisResult();

    response.classes[1].fqn =
      response.classes[0].fqn;

    expect(validate(response)).toBe(false);
  });
});

describe("analysisValidator - distribution des types", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["tableau", []],
    ["chaîne", "SERVICE"],
    ["nombre", 123],
    ["map", new Map()],
  ])("refuse une distribution de type %s", (_label, value) => {
    expect(
      validate(
        modifyResponse({
          countByType: value,
        })
      )
    ).toBe(false);
  });

  it.each([
    ["négatif", -1],
    ["décimal", 1.5],
    ["chaîne", "1"],
    ["null", null],
    ["undefined", undefined],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["booléen", true],
  ])("refuse un effectif de type %s", (_label, value) => {
    const response = createAnalysisResult();

    response.countByType.CONTROLLER = value;

    expect(validate(response)).toBe(false);
  });

  it("refuse une distribution vide avec des classes", () => {
    expect(
      validate(
        modifyResponse({ countByType: {} })
      )
    ).toBe(false);
  });

  it("refuse une catégorie manquante", () => {
    const response = createAnalysisResult();

    delete response.countByType.CONTROLLER;

    expect(validate(response)).toBe(false);
  });

  it("refuse un effectif incorrect", () => {
    const response = createAnalysisResult();

    response.countByType.CONTROLLER = 100;

    expect(validate(response)).toBe(false);
  });

  it("refuse une catégorie inexistante avec effectif positif", () => {
    const response = createAnalysisResult();

    response.countByType.UNKNOWN = 1;

    expect(validate(response)).toBe(false);
  });

  it("refuse une catégorie sans nom", () => {
    const response = createAnalysisResult();

    response.countByType[""] = 0;

    expect(validate(response)).toBe(false);
  });

  it("refuse une catégorie composée uniquement d'espaces", () => {
    const response = createAnalysisResult();

    response.countByType["   "] = 0;

    expect(validate(response)).toBe(false);
  });

  it("refuse une distribution positive sans classe", () => {
    const response = createEmptyAnalysis();

    response.countByType.SERVICE = 1;

    expect(validate(response)).toBe(false);
  });

  it("refuse une distribution incorrecte malgré un total correct", () => {
    const response = createAnalysisResult();

    response.countByType.CONTROLLER = 0;
    response.countByType.SERVICE = 2;

    expect(validate(response)).toBe(false);
  });
});

describe("analysisValidator - dépendances", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet", {}],
    ["chaîne", "dependency"],
    ["nombre", 123],
  ])("refuse un tableau dependencies de type %s", (_label, value) => {
    expect(
      validate(
        modifyResponse({ dependencies: value })
      )
    ).toBe(false);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet vide", {}],
    ["tableau", []],
    ["chaîne", "dependency"],
    ["nombre", 123],
  ])("refuse une dépendance de type %s", (_label, value) => {
    const response = createAnalysisResult();

    response.dependencies[0] = value;

    expect(validate(response)).toBe(false);
  });

  it.each([
    "from",
    "to",
    "weight",
    "kinds",
  ])("refuse une dépendance sans %s", (property) => {
    const response = createAnalysisResult();

    delete response.dependencies[0][property];

    expect(validate(response)).toBe(false);
  });

  it.each([
    ["source vide", { from: "" }],
    ["source blanche", { from: "   " }],
    ["source null", { from: null }],
    ["source numérique", { from: 123 }],
    ["cible vide", { to: "" }],
    ["cible blanche", { to: "   " }],
    ["cible null", { to: null }],
    ["cible numérique", { to: 123 }],
    ["poids nul", { weight: 0 }],
    ["poids négatif", { weight: -1 }],
    ["poids décimal", { weight: 1.5 }],
    ["poids chaîne", { weight: "4" }],
    ["poids null", { weight: null }],
    ["poids NaN", { weight: NaN }],
    ["poids infini", { weight: Infinity }],
    ["poids non sûr", { weight: Number.MAX_SAFE_INTEGER + 1 }],
    ["natures null", { kinds: null }],
    ["natures tableau", { kinds: [] }],
    ["natures chaîne", { kinds: "FIELD" }],
    ["natures vides", { kinds: {} }],
    ["nature sans nom", { kinds: { "": 4 } }],
    ["nature blanche", { kinds: { "   ": 4 } }],
    ["occurrence nulle", { kinds: { FIELD: 0 } }],
    ["occurrence négative", { kinds: { FIELD: -1 } }],
    ["occurrence décimale", { kinds: { FIELD: 1.5 } }],
    ["occurrence chaîne", { kinds: { FIELD: "4" } }],
    ["occurrence null", { kinds: { FIELD: null } }],
    ["occurrence NaN", { kinds: { FIELD: NaN } }],
    ["occurrence infinie", { kinds: { FIELD: Infinity } }],
    ["poids incohérent", { weight: 100 }],
  ])("refuse une dépendance contenant : %s", (_label, changes) => {
    expect(
      validate(modifyDependency(changes))
    ).toBe(false);
  });

  it("refuse une source absente des classes", () => {
    expect(
      validate(
        modifyDependency({
          from: "com.example.UnknownSource",
        })
      )
    ).toBe(false);
  });

  it("refuse une cible absente des classes", () => {
    expect(
      validate(
        modifyDependency({
          to: "com.example.UnknownTarget",
        })
      )
    ).toBe(false);
  });

  it("refuse une auto-dépendance", () => {
    const response = createAnalysisResult();

    response.dependencies[0].to =
      response.dependencies[0].from;

    expect(validate(response)).toBe(false);
  });

  it("refuse deux dépendances identiques", () => {
    const response = createAnalysisResult();

    response.dependencies.push({
      ...response.dependencies[0],
    });

    response.dependencyCount =
      response.dependencies.length;

    expect(validate(response)).toBe(false);
  });

  it("refuse deux relations identiques avec des poids différents", () => {
    const response = createAnalysisResult();

    response.dependencies.push({
      ...response.dependencies[0],
      weight: 1,
      kinds: { FIELD: 1 },
    });

    response.dependencyCount =
      response.dependencies.length;

    expect(validate(response)).toBe(false);
  });
});

describe("analysisValidator - erreurs de parsing", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objet", {}],
    ["chaîne", "Parsing error"],
    ["nombre", 123],
    ["booléen", true],
    ["élément numérique", [123]],
    ["élément null", [null]],
    ["élément objet", [{}]],
    ["tableau imbriqué", [["error"]]],
  ])("refuse parseErrors : %s", (_label, value) => {
    expect(
      validate(
        modifyResponse({
          parseErrors: value,
        })
      )
    ).toBe(false);
  });

  it("accepte plusieurs messages textuels", () => {
    expect(
      validate(
        modifyResponse({
          parseErrors: [
            "Erreur ligne 10",
            "Erreur ligne 20",
          ],
        })
      )
    ).toBe(true);
  });

  it("accepte un message vide", () => {
    expect(
      validate(
        modifyResponse({
          parseErrors: [""],
        })
      )
    ).toBe(true);
  });

  it("accepte les caractères spéciaux", () => {
    expect(
      validate(
        modifyResponse({
          parseErrors: [
            "Erreur : caractère < inattendu.",
            "Échec de l'analyse syntaxique.",
          ],
        })
      )
    ).toBe(true);
  });
});

describe("analysisValidator - intégrité et stabilité", () => {
  it("ne modifie pas une réponse valide", () => {
    const response = createAnalysisResult();
    const original = structuredClone(response);

    expect(validate(response)).toBe(true);
    expect(response).toEqual(original);
  });

  it("ne modifie pas une réponse invalide", () => {
    const response = modifyResponse({
      classCount: -1,
    });

    const original = structuredClone(response);

    expect(validate(response)).toBe(false);
    expect(response).toEqual(original);
  });

  it("retourne un résultat déterministe", () => {
    const response = createLargeAnalysis();

    expect(validate(response)).toBe(true);
    expect(validate(response)).toBe(true);
    expect(validate(response)).toBe(true);
  });

  it("ne conserve pas l'état d'une validation précédente", () => {
    expect(validate(null)).toBe(false);
    expect(validate(createAnalysisResult())).toBe(true);
    expect(validate({})).toBe(false);
    expect(validate(createEmptyAnalysis())).toBe(true);
  });

  it("expose le message d'erreur attendu", () => {
    expect(
      INVALID_ANALYSIS_RESPONSE_MESSAGE
    ).toBe(
      "La réponse d'analyse du serveur est invalide. Veuillez réessayer."
    );
  });
});