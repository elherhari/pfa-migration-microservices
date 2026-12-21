
export const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

export const SECOND_PROJECT_ID =
  "87654321-4321-4def-8abc-987654321abc";

export const DEFAULT_RESOLUTION = 1.0;

export const CLASS_IDS = {
  USER_CONTROLLER: "com.example.user.UserController",
  USER_SERVICE: "com.example.user.UserService",
  USER_ENTITY: "com.example.user.User",
  ORDER_SERVICE: "com.example.order.OrderService",
  ORDER_ENTITY: "com.example.order.Order",
  USER_DTO: "com.example.user.UserDTO",
  SHARED_DTO: "com.example.shared.SharedDTO",
  ORPHAN_DTO: "com.example.dto.UnusedDTO",
  JWT_FILTER: "com.example.security.JwtFilter",
  APPLICATION: "com.example.Application",
};

const CATEGORY_REASONS = {
  CLUSTER_CORE: "Classe métier du cluster",
  CLUSTER_SATELLITE:
    "Rattachée au cluster qui l'utilise le plus",
  SHARED:
    "Utilisée de façon significative par plusieurs clusters : partagée",
  ORPHAN:
    "Classe auxiliaire sans rattachement retenu",
  TRANSVERSAL:
    "Classe technique : exclue des clusters métier",
  ENTRY_POINT:
    "Point d'entrée de l'application : ignoré",
};

export function createPlacement(overrides = {}) {
  const placement = {
    id: CLASS_IDS.USER_SERVICE,
    label: "UserService",
    type: "SERVICE",
    category: "CLUSTER_CORE",
    clusterId: "C1",
    sharedWith: [],
    ...overrides,
  };

  return {
    ...placement,
    reason:
      CATEGORY_REASONS[placement.category] ??
      "Catégorie inconnue",
    ...overrides,
  };
}

export function createCluster(overrides = {}) {
  return {
    id: "C1",
    suggestedName: "Utilisateur",
    coreClasses: [
      CLASS_IDS.USER_CONTROLLER,
      CLASS_IDS.USER_SERVICE,
      CLASS_IDS.USER_ENTITY,
    ],
    satellites: [CLASS_IDS.USER_DTO],
    cyclicGroups: [],
    ...overrides,
  };
}

export function createClusterDependency(
  overrides = {}
) {
  return {
    from: "C1",
    to: "C2",
    weight: 6,
    edgeCount: 2,
    examples: [
      `${CLASS_IDS.USER_SERVICE} -> ${CLASS_IDS.ORDER_SERVICE}`,
      `${CLASS_IDS.USER_ENTITY} -> ${CLASS_IDS.ORDER_ENTITY}`,
    ],
    ...overrides,
  };
}

export function createWeightTotals(overrides = {}) {
  return {
    intra: 24,
    inter: 10,
    outside: 6,
    total: 40,
    ...overrides,
  };
}

export function createRefinementDecision(
  overrides = {}
) {
  return {
    cluster: "L3",
    action: "MERGE",
    target: "L1",
    cohesion: 0.3,
    dominance: 0.8,
    reason: "Fusion d'un petit cluster",
    ...overrides,
  };
}

// Les listes spécialisées contiennent des copies
// indépendantes des placements principaux.
function createExternalLists(placements) {
  const select = (category) =>
    placements
      .filter(
        (placement) =>
          placement.category === category
      )
      .map((placement) => ({
        ...placement,
        sharedWith: [...placement.sharedWith],
      }));

  return {
    sharedClasses: select("SHARED"),
    orphanClasses: select("ORPHAN"),
    transversalClasses: select("TRANSVERSAL"),
    entryPoints: select("ENTRY_POINT"),
  };
}

export function createClusteringResult(
  overrides = {}
) {
  const clusters = [
    createCluster(),
    createCluster({
      id: "C2",
      suggestedName: "Commande",
      coreClasses: [
        CLASS_IDS.ORDER_SERVICE,
        CLASS_IDS.ORDER_ENTITY,
      ],
      satellites: [],
      cyclicGroups: [
        [
          CLASS_IDS.ORDER_SERVICE,
          CLASS_IDS.ORDER_ENTITY,
        ],
      ],
    }),
  ];

  const placements = [
    createPlacement({
      id: CLASS_IDS.USER_CONTROLLER,
      label: "UserController",
      type: "CONTROLLER",
    }),
    createPlacement(),
    createPlacement({
      id: CLASS_IDS.USER_ENTITY,
      label: "User",
      type: "ENTITY",
    }),
    createPlacement({
      id: CLASS_IDS.ORDER_SERVICE,
      label: "OrderService",
      clusterId: "C2",
    }),
    createPlacement({
      id: CLASS_IDS.ORDER_ENTITY,
      label: "Order",
      type: "ENTITY",
      clusterId: "C2",
    }),
    createPlacement({
      id: CLASS_IDS.USER_DTO,
      label: "UserDTO",
      type: "DTO",
      category: "CLUSTER_SATELLITE",
    }),
    createPlacement({
      id: CLASS_IDS.SHARED_DTO,
      label: "SharedDTO",
      type: "DTO",
      category: "SHARED",
      clusterId: null,
      sharedWith: ["C1", "C2"],
    }),
    createPlacement({
      id: CLASS_IDS.ORPHAN_DTO,
      label: "UnusedDTO",
      type: "DTO",
      category: "ORPHAN",
      clusterId: null,
    }),
    createPlacement({
      id: CLASS_IDS.JWT_FILTER,
      label: "JwtFilter",
      type: "SECURITY",
      category: "TRANSVERSAL",
      clusterId: null,
    }),
    createPlacement({
      id: CLASS_IDS.APPLICATION,
      label: "Application",
      type: "OTHER",
      category: "ENTRY_POINT",
      clusterId: null,
    }),
  ];

  return {
    projectId: PROJECT_ID,
    resolution: DEFAULT_RESOLUTION,
    nodeCount: placements.length,
    clusters,
    placements,
    ...createExternalLists(placements),
    clusterDependencies: [
      createClusterDependency(),
      createClusterDependency({
        from: "C2",
        to: "C1",
        weight: 4,
        edgeCount: 1,
        examples: [
          `${CLASS_IDS.ORDER_SERVICE} -> ${CLASS_IDS.USER_ENTITY}`,
        ],
      }),
    ],
    weights: createWeightTotals(),
    refinementDecisions: [],
    modularityLouvain: 0.42,
    modularityFinal: 0.45,
    warnings: [],
    ...overrides,
  };
}

export function createEmptyClustering(
  overrides = {}
) {
  return {
    projectId: PROJECT_ID,
    resolution: DEFAULT_RESOLUTION,
    nodeCount: 0,
    clusters: [],
    placements: [],
    sharedClasses: [],
    orphanClasses: [],
    transversalClasses: [],
    entryPoints: [],
    clusterDependencies: [],
    weights: createWeightTotals({
      intra: 0,
      inter: 0,
      outside: 0,
      total: 0,
    }),
    refinementDecisions: [],
    modularityLouvain: 0,
    modularityFinal: 0,
    warnings: [],
    ...overrides,
  };
}

export function createNoCoreClustering(
  overrides = {}
) {
  const placements = [
    createPlacement({
      id: CLASS_IDS.ORPHAN_DTO,
      label: "UnusedDTO",
      type: "DTO",
      category: "ORPHAN",
      clusterId: null,
    }),
    createPlacement({
      id: CLASS_IDS.JWT_FILTER,
      label: "JwtFilter",
      type: "SECURITY",
      category: "TRANSVERSAL",
      clusterId: null,
    }),
    createPlacement({
      id: CLASS_IDS.APPLICATION,
      label: "Application",
      type: "OTHER",
      category: "ENTRY_POINT",
      clusterId: null,
    }),
  ];

  return createEmptyClustering({
    nodeCount: placements.length,
    placements,
    ...createExternalLists(placements),
    weights: createWeightTotals({
      intra: 0,
      inter: 0,
      outside: 2,
      total: 2,
    }),
    warnings: [
      "Aucune classe métier détectée.",
    ],
    ...overrides,
  });
}

export function createSingleClusterClustering(
  overrides = {}
) {
  const placements = [
    createPlacement(),
    createPlacement({
      id: CLASS_IDS.USER_ENTITY,
      label: "User",
      type: "ENTITY",
    }),
    createPlacement({
      id: CLASS_IDS.USER_DTO,
      label: "UserDTO",
      type: "DTO",
      category: "CLUSTER_SATELLITE",
    }),
  ];

  return createEmptyClustering({
    nodeCount: placements.length,
    clusters: [
      createCluster({
        coreClasses: [
          CLASS_IDS.USER_SERVICE,
          CLASS_IDS.USER_ENTITY,
        ],
        satellites: [CLASS_IDS.USER_DTO],
      }),
    ],
    placements,
    weights: createWeightTotals({
      intra: 8,
      inter: 0,
      outside: 0,
      total: 8,
    }),
    ...overrides,
  });
}

export function createRefinedClustering(
  overrides = {}
) {
  return createClusteringResult({
    refinementDecisions: [
      createRefinementDecision(),
    ],
    warnings: [
      "Un petit cluster a été fusionné.",
    ],
    ...overrides,
  });
}

// Simulation synthétique reproduisant les principaux
// indicateurs du projet de référence Gestion RDV.
// Ce n'est pas une copie de la réponse HTTP réelle.
export function createLargeClustering(
  overrides = {}
) {
  const definitions = [
    {
      id: "C1",
      name: "Utilisateur",
      core: 10,
      satellites: 0,
      cyclic: false,
    },
    {
      id: "C2",
      name: "Disponibilite",
      core: 7,
      satellites: 1,
      cyclic: true,
    },
    {
      id: "C3",
      name: "RendezVous",
      core: 8,
      satellites: 2,
      cyclic: true,
    },
    {
      id: "C4",
      name: "Service",
      core: 4,
      satellites: 1,
      cyclic: false,
    },
  ];

  const placements = [];
  const clusters = [];

  const coreTypes = [
    "CONTROLLER",
    "SERVICE",
    "REPOSITORY",
    "ENTITY",
  ];

  for (const definition of definitions) {
    const coreClasses = [];
    const satellites = [];

    for (
      let index = 0;
      index < definition.core;
      index++
    ) {
      const label =
        `${definition.name}Core${index + 1}`;

      const id =
        `com.example.${definition.name}.${label}`;

      coreClasses.push(id);

      placements.push(
        createPlacement({
          id,
          label,
          type:
            coreTypes[index % coreTypes.length],
          clusterId: definition.id,
        })
      );
    }

    for (
      let index = 0;
      index < definition.satellites;
      index++
    ) {
      const label =
        `${definition.name}DTO${index + 1}`;

      const id =
        `com.example.${definition.name}.${label}`;

      satellites.push(id);

      placements.push(
        createPlacement({
          id,
          label,
          type: "DTO",
          category: "CLUSTER_SATELLITE",
          clusterId: definition.id,
        })
      );
    }

    clusters.push(
      createCluster({
        id: definition.id,
        suggestedName: definition.name,
        coreClasses,
        satellites,
        cyclicGroups: definition.cyclic
          ? [coreClasses.slice(0, 2)]
          : [],
      })
    );
  }

  const sharedGroups = [
    ["C1", "C2"],
    ["C2", "C3"],
    ["C1", "C3", "C4"],
  ];

  sharedGroups.forEach((sharedWith, index) => {
    const label = `SharedDTO${index + 1}`;

    placements.push(
      createPlacement({
        id: `com.example.shared.${label}`,
        label,
        type: "DTO",
        category: "SHARED",
        clusterId: null,
        sharedWith,
      })
    );
  });

  const transversalDefinitions = [
    ["JwtFilter", "SECURITY"],
    ["JwtUtil", "SECURITY"],
    ["SecurityConfig", "CONFIGURATION"],
    ["GlobalExceptionHandler", "EXCEPTION"],
  ];

  for (const [label, type] of transversalDefinitions) {
    placements.push(
      createPlacement({
        id: `com.example.technical.${label}`,
        label,
        type,
        category: "TRANSVERSAL",
        clusterId: null,
      })
    );
  }

  placements.push(
    createPlacement({
      id: CLASS_IDS.APPLICATION,
      label: "Application",
      type: "OTHER",
      category: "ENTRY_POINT",
      clusterId: null,
    })
  );

  const dependencyDefinitions = [
    ["C1", "C2", 7],
    ["C1", "C3", 18],
    ["C1", "C4", 3],
    ["C2", "C1", 7],
    ["C2", "C3", 11],
    ["C2", "C4", 3],
    ["C3", "C1", 12],
    ["C3", "C2", 15],
    ["C3", "C4", 7],
  ];

  const clusterDependencies =
    dependencyDefinitions.map(
      ([from, to, weight]) => {
        const source = clusters.find(
          (cluster) => cluster.id === from
        );

        const target = clusters.find(
          (cluster) => cluster.id === to
        );

        return createClusterDependency({
          from,
          to,
          weight,
          edgeCount: Math.ceil(weight / 3),
          examples: [
            `${source.coreClasses[0]} -> ${target.coreClasses[0]}`,
          ],
        });
      }
    );

  return createEmptyClustering({
    nodeCount: placements.length,
    clusters,
    placements,
    ...createExternalLists(placements),
    clusterDependencies,
    weights: createWeightTotals({
      intra: 254,
      inter: 83,
      outside: 71,
      total: 408,
    }),
    modularityLouvain: 0.440555936781797,
    modularityFinal: 0.440555936781797,
    ...overrides,
  });
}

// Permet de modifier une réponse pour tester
// le rejet d'une incohérence précise.
export function createInvalidClustering(
  mutate = () => {}
) {
  const result = createClusteringResult();

  mutate(result);

  return result;
}

// Utilisé plus tard pour tester les requêtes
// asynchrones, annulations et réponses tardives.
export function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise(
    (resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    }
  );

  return {
    promise,
    resolve,
    reject,
  };
}
