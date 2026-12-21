
import { isValidProjectId } from "./projectRoutes";

import {
  CLUSTER_CATEGORIES,
  DEFAULT_RESOLUTION,
} from "./clusteringUtils";

export const INVALID_CLUSTERING_RESPONSE_MESSAGE =
  "La réponse de décomposition du serveur est invalide. Veuillez réessayer.";

const EXTERNAL_CATEGORIES = {
  SHARED: "sharedClasses",
  ORPHAN: "orphanClasses",
  TRANSVERSAL: "transversalClasses",
  ENTRY_POINT: "entryPoints",
};

function isRecord(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return (
    prototype === Object.prototype ||
    prototype === null
  );
}

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isNonNegativeInteger(value) {
  return (
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isPositiveInteger(value) {
  return (
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isNonNegativeNumber(value) {
  return (
    Number.isFinite(value) &&
    value >= 0
  );
}

function isPositiveNumber(value) {
  return (
    Number.isFinite(value) &&
    value > 0
  );
}

function isStringArray(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "string"
    )
  );
}

function isUniqueIdArray(value) {
  return (
    Array.isArray(value) &&
    value.every(isNonEmptyString) &&
    new Set(value).size === value.length
  );
}

function isRatio(value) {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function approximatelyEqual(a, b, scale) {
  const tolerance =
    1e-9 * Math.max(1, Math.abs(scale));

  return Math.abs(a - b) <= tolerance;
}

function isValidCluster(cluster) {
  if (!isRecord(cluster)) {
    return false;
  }

  if (
    !isNonEmptyString(cluster.id) ||
    !isNonEmptyString(cluster.suggestedName) ||
    !isUniqueIdArray(cluster.coreClasses) ||
    cluster.coreClasses.length === 0 ||
    !isUniqueIdArray(cluster.satellites) ||
    !Array.isArray(cluster.cyclicGroups)
  ) {
    return false;
  }

  const coreIds = new Set(cluster.coreClasses);

  // Une classe CORE ne peut pas être satellite.
  if (
    cluster.satellites.some(
      (id) => coreIds.has(id)
    )
  ) {
    return false;
  }

  const cyclicIds = new Set();

  for (const group of cluster.cyclicGroups) {
    if (
      !isUniqueIdArray(group) ||
      group.length === 0
    ) {
      return false;
    }

    for (const id of group) {
      if (
        !coreIds.has(id) ||
        cyclicIds.has(id)
      ) {
        return false;
      }

      cyclicIds.add(id);
    }
  }

  return true;
}

function isValidPlacement(placement, clusterIds) {
  if (!isRecord(placement)) {
    return false;
  }

  if (
    !isNonEmptyString(placement.id) ||
    !isNonEmptyString(placement.label) ||
    !isNonEmptyString(placement.type) ||
    !Object.hasOwn(
      CLUSTER_CATEGORIES,
      placement.category
    ) ||
    !isUniqueIdArray(placement.sharedWith) ||
    typeof placement.reason !== "string"
  ) {
    return false;
  }

  const isAssigned =
    placement.category === "CLUSTER_CORE" ||
    placement.category === "CLUSTER_SATELLITE";

  if (isAssigned) {
    return (
      clusterIds.has(placement.clusterId) &&
      placement.sharedWith.length === 0
    );
  }

  // Les catégories externes n'appartiennent
  // directement à aucun cluster.
  if (placement.clusterId !== null) {
    return false;
  }

  if (placement.category === "SHARED") {
    return (
      placement.sharedWith.length >= 2 &&
      placement.sharedWith.every(
        (id) => clusterIds.has(id)
      )
    );
  }

  return placement.sharedWith.length === 0;
}

function hasConsistentClusterMembership(
  clusters,
  placementsById
) {
  const assignedIds = new Set();

  for (const cluster of clusters) {
    const membershipGroups = [
      {
        category: "CLUSTER_CORE",
        ids: cluster.coreClasses,
      },
      {
        category: "CLUSTER_SATELLITE",
        ids: cluster.satellites,
      },
    ];

    for (const group of membershipGroups) {
      for (const id of group.ids) {
        const placement = placementsById.get(id);

        if (
          !placement ||
          placement.category !== group.category ||
          placement.clusterId !== cluster.id ||
          assignedIds.has(id)
        ) {
          return false;
        }

        assignedIds.add(id);
      }
    }
  }

  // Vérification inverse :
  // tout placement affecté figure dans un cluster.
  for (const placement of placementsById.values()) {
    const isAssigned =
      placement.category === "CLUSTER_CORE" ||
      placement.category === "CLUSTER_SATELLITE";

    if (
      isAssigned !== assignedIds.has(placement.id)
    ) {
      return false;
    }
  }

  return true;
}

function areEquivalentPlacements(a, b) {
  if (
    a.id !== b.id ||
    a.label !== b.label ||
    a.type !== b.type ||
    a.category !== b.category ||
    a.clusterId !== b.clusterId ||
    a.reason !== b.reason ||
    a.sharedWith.length !== b.sharedWith.length
  ) {
    return false;
  }

  const sharedIds = new Set(b.sharedWith);

  return a.sharedWith.every(
    (id) => sharedIds.has(id)
  );
}

function hasConsistentExternalCategories(
  response,
  placementsById,
  clusterIds
) {
  const externalIds = new Set();

  for (const [category, property] of Object.entries(
    EXTERNAL_CATEGORIES
  )) {
    const list = response[property];

    if (!Array.isArray(list)) {
      return false;
    }

    for (const placement of list) {
      if (
        !isValidPlacement(placement, clusterIds) ||
        placement.category !== category ||
        externalIds.has(placement.id)
      ) {
        return false;
      }

      const original = placementsById.get(
        placement.id
      );

      if (
        !original ||
        !areEquivalentPlacements(
          placement,
          original
        )
      ) {
        return false;
      }

      externalIds.add(placement.id);
    }
  }

  // Chaque placement externe doit apparaître
  // exactement une fois dans sa liste spécialisée.
  for (const placement of placementsById.values()) {
    const isExternal = Object.hasOwn(
      EXTERNAL_CATEGORIES,
      placement.category
    );

    if (
      isExternal !== externalIds.has(placement.id)
    ) {
      return false;
    }
  }

  return true;
}

function isValidClusterDependency(
  dependency,
  clusterIds
) {
  return (
    isRecord(dependency) &&
    clusterIds.has(dependency.from) &&
    clusterIds.has(dependency.to) &&
    dependency.from !== dependency.to &&
    isPositiveNumber(dependency.weight) &&
    isPositiveInteger(dependency.edgeCount) &&
    isStringArray(dependency.examples) &&
    dependency.examples.length <=
      dependency.edgeCount
  );
}

function hasConsistentClusterDependencies(
  dependencies,
  clusterIds
) {
  if (!Array.isArray(dependencies)) {
    return false;
  }

  const targetsBySource = new Map();

  for (const dependency of dependencies) {
    if (
      !isValidClusterDependency(
        dependency,
        clusterIds
      )
    ) {
      return false;
    }

    if (!targetsBySource.has(dependency.from)) {
      targetsBySource.set(
        dependency.from,
        new Set()
      );
    }

    const targets = targetsBySource.get(
      dependency.from
    );

    if (targets.has(dependency.to)) {
      return false;
    }

    targets.add(dependency.to);
  }

  return true;
}

function hasConsistentWeights(
  weights,
  dependencies
) {
  if (!isRecord(weights)) {
    return false;
  }

  if (
    !isNonNegativeNumber(weights.intra) ||
    !isNonNegativeNumber(weights.inter) ||
    !isNonNegativeNumber(weights.outside) ||
    !isNonNegativeNumber(weights.total)
  ) {
    return false;
  }

  const computedTotal =
    weights.intra +
    weights.inter +
    weights.outside;

  if (
    !approximatelyEqual(
      computedTotal,
      weights.total,
      weights.total
    )
  ) {
    return false;
  }

  const computedInter = dependencies.reduce(
    (sum, dependency) =>
      sum + dependency.weight,
    0
  );

  return approximatelyEqual(
    computedInter,
    weights.inter,
    weights.total
  );
}

function isValidRefinementDecision(decision) {
  return (
    isRecord(decision) &&
    isNonEmptyString(decision.cluster) &&
    isNonEmptyString(decision.action) &&
    (
      decision.target === null ||
      typeof decision.target === "string"
    ) &&
    isRatio(decision.cohesion) &&
    isRatio(decision.dominance) &&
    typeof decision.reason === "string"
  );
}

export function isValidClusteringResponse(
  response,
  expectedProjectId,
  expectedResolution = DEFAULT_RESOLUTION
) {
  if (!isRecord(response)) {
    return false;
  }

  // 1. Identité du projet.
  if (
    !isValidProjectId(expectedProjectId) ||
    !isValidProjectId(response.projectId)
  ) {
    return false;
  }

  if (
    response.projectId.toLowerCase() !==
    expectedProjectId.toLowerCase()
  ) {
    return false;
  }

  // 2. Résolution demandée.
  if (
    !isPositiveNumber(expectedResolution) ||
    !isPositiveNumber(response.resolution) ||
    response.resolution !== expectedResolution
  ) {
    return false;
  }

  // 3. Structure principale.
  if (
    !isNonNegativeInteger(response.nodeCount) ||
    !Array.isArray(response.clusters) ||
    !Array.isArray(response.placements) ||
    !Array.isArray(response.refinementDecisions) ||
    !isStringArray(response.warnings) ||
    !Number.isFinite(response.modularityLouvain) ||
    !Number.isFinite(response.modularityFinal)
  ) {
    return false;
  }

  if (
    response.nodeCount !== response.placements.length
  ) {
    return false;
  }

  // 4. Clusters uniques et valides.
  const clusterIds = new Set();

  for (const cluster of response.clusters) {
    if (
      !isValidCluster(cluster) ||
      clusterIds.has(cluster.id)
    ) {
      return false;
    }

    clusterIds.add(cluster.id);
  }

  // 5. Placements uniques et valides.
  const placementsById = new Map();

  for (const placement of response.placements) {
    if (
      !isValidPlacement(placement, clusterIds) ||
      placementsById.has(placement.id)
    ) {
      return false;
    }

    placementsById.set(
      placement.id,
      placement
    );
  }

  // 6. Cohérence de la partition.
  if (
    !hasConsistentClusterMembership(
      response.clusters,
      placementsById
    )
  ) {
    return false;
  }

  // 7. Cohérence des catégories externes.
  if (
    !hasConsistentExternalCategories(
      response,
      placementsById,
      clusterIds
    )
  ) {
    return false;
  }

  // 8. Dépendances inter-clusters.
  if (
    !hasConsistentClusterDependencies(
      response.clusterDependencies,
      clusterIds
    )
  ) {
    return false;
  }

  // 9. Conservation des poids.
  if (
    !hasConsistentWeights(
      response.weights,
      response.clusterDependencies
    )
  ) {
    return false;
  }

  // 10. Décisions de raffinement.
  if (
    !response.refinementDecisions.every(
      isValidRefinementDecision
    )
  ) {
    return false;
  }

  return true;
}
