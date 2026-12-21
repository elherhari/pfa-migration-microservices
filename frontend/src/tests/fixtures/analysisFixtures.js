export const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

export const SECOND_PROJECT_ID =
  "87654321-4321-4def-8abc-987654321abc";

export const INVALID_PROJECT_ID = "invalid-project";

export function createClassInfo(overrides = {}) {
  const {
    simpleName = "UtilisateurService",
    packageName = "com.gestionrdv.backend.service",
    type = "SERVICE",
    ...rest
  } = overrides;

  const fqn = `${packageName}.${simpleName}`;

  return {
    fqn,
    simpleName,
    packageName,
    filePath:
      `src/main/java/${fqn.replace(/\./g, "/")}.java`,
    type,
    kind: "class",
    annotations: [],
    methodCount: 3,
    lineCount: 50,
    ...rest,
  };
}

export function createDependency(
  from,
  to,
  kinds = { FIELD: 1 }
) {
  return {
    from,
    to,
    weight: Object.values(kinds).reduce(
      (sum, count) => sum + count,
      0
    ),
    kinds: { ...kinds },
  };
}

export function createAnalysisResult(overrides = {}) {
  const classes = [
    createClassInfo({
      simpleName: "UtilisateurController",
      packageName:
        "com.gestionrdv.backend.controller",
      type: "CONTROLLER",
      annotations: [
        "RestController",
        "RequestMapping",
      ],
      methodCount: 5,
      lineCount: 108,
    }),

    createClassInfo({
      simpleName: "UtilisateurService",
      type: "SERVICE",
      annotations: ["Service"],
      methodCount: 8,
      lineCount: 150,
    }),

    createClassInfo({
      simpleName: "UtilisateurRepository",
      packageName:
        "com.gestionrdv.backend.repository",
      type: "REPOSITORY",
      kind: "interface",
      annotations: ["Repository"],
      methodCount: 4,
      lineCount: 30,
    }),

    createClassInfo({
      simpleName: "Utilisateur",
      packageName:
        "com.gestionrdv.backend.entity",
      type: "ENTITY",
      annotations: ["Entity", "Table"],
      methodCount: 6,
      lineCount: 90,
    }),

    createClassInfo({
      simpleName: "UtilisateurDTO",
      packageName:
        "com.gestionrdv.backend.dto",
      type: "DTO",
      annotations: ["Data"],
    }),
  ];

  const [
    controller,
    service,
    repository,
    entity,
    dto,
  ] = classes;

  const dependencies = [
    createDependency(
      controller.fqn,
      service.fqn,
      { FIELD: 1, USAGE: 3 }
    ),

    createDependency(
      service.fqn,
      repository.fqn,
      { FIELD: 1, USAGE: 2 }
    ),

    createDependency(
      repository.fqn,
      entity.fqn,
      { EXTENDS: 1 }
    ),

    createDependency(
      controller.fqn,
      dto.fqn,
      { PARAMETER: 2, RETURN_TYPE: 1 }
    ),

    createDependency(
      service.fqn,
      entity.fqn,
      { INSTANTIATION: 2, USAGE: 3 }
    ),

    createDependency(
      service.fqn,
      dto.fqn,
      { RETURN_TYPE: 1 }
    ),
  ];

  return buildAnalysisResult({
    classes,
    dependencies,
    ...overrides,
  });
}

export function buildAnalysisResult({
  projectId = PROJECT_ID,
  classes = [],
  dependencies = [],
  parseErrors = [],
} = {}) {
  const countByType = {};

  for (const classInfo of classes) {
    countByType[classInfo.type] =
      (countByType[classInfo.type] ?? 0) + 1;
  }

  return {
    projectId,
    classCount: classes.length,
    dependencyCount: dependencies.length,
    countByType,
    classes,
    dependencies,
    parseErrors,
  };
}

export function createEmptyAnalysis(overrides = {}) {
  return buildAnalysisResult(overrides);
}

export function createPartialAnalysis(overrides = {}) {
  return createAnalysisResult({
    parseErrors: [
      "src/main/java/BrokenService.java: Parse error at line 12",
      "src/main/java/BrokenEntity.java: Unexpected token",
    ],
    ...overrides,
  });
}

export function createLargeAnalysis(overrides = {}) {
  const distribution = {
    CONTROLLER: 8,
    SERVICE: 5,
    REPOSITORY: 8,
    ENTITY: 8,
    DTO: 6,
    CONFIGURATION: 1,
    SECURITY: 2,
    EXCEPTION: 2,
    OTHER: 1,
  };

  const classes = Object.entries(distribution)
    .flatMap(([type, count]) =>
      Array.from({ length: count }, (_, index) =>
        createClassInfo({
          simpleName: `${type}_${index + 1}`,
          packageName:
            `com.example.${type.toLowerCase()}`,
          type,
          kind:
            type === "REPOSITORY"
              ? "interface"
              : "class",
          methodCount: index + 1,
          lineCount: (index + 1) * 10,
        })
      )
    );

  const dependencies = [];

  for (let offset = 1; offset <= 3; offset++) {
    for (let index = 0; index < classes.length; index++) {
      if (dependencies.length === 98) {
        break;
      }

      const source = classes[index];

      const target =
        classes[(index + offset) % classes.length];

      dependencies.push(
        createDependency(
          source.fqn,
          target.fqn,
          {
            FIELD: 1,
            USAGE: (index % 5) + 1,
          }
        )
      );
    }
  }

  return buildAnalysisResult({
    classes,
    dependencies,
    ...overrides,
  });
}

export function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return {
    promise,
    resolve,
    reject,
  };
}