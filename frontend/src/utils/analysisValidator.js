import { isValidProjectId } from "./projectRoutes";

export const INVALID_ANALYSIS_RESPONSE_MESSAGE =
  "La réponse d'analyse du serveur est invalide. Veuillez réessayer.";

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

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isStringArray(value) {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
}

function isValidClassInfo(classInfo) {
  if (!isRecord(classInfo)) {
    return false;
  }

  return (
    isNonEmptyString(classInfo.fqn) &&
    isNonEmptyString(classInfo.simpleName) &&
    typeof classInfo.packageName === "string" &&
    isNonEmptyString(classInfo.filePath) &&
    isNonEmptyString(classInfo.type) &&
    isNonEmptyString(classInfo.kind) &&
    isStringArray(classInfo.annotations) &&
    isNonNegativeInteger(classInfo.methodCount) &&
    isNonNegativeInteger(classInfo.lineCount)
  );
}

function isValidDependency(dependency) {
  if (!isRecord(dependency)) {
    return false;
  }

  if (
    !isNonEmptyString(dependency.from) ||
    !isNonEmptyString(dependency.to) ||
    !isPositiveInteger(dependency.weight) ||
    !isRecord(dependency.kinds)
  ) {
    return false;
  }

  const kinds = Object.entries(dependency.kinds);

  if (kinds.length === 0) {
    return false;
  }

  if (
    !kinds.every(
      ([kind, count]) =>
        isNonEmptyString(kind) &&
        isPositiveInteger(count)
    )
  ) {
    return false;
  }

  const totalWeight = kinds.reduce(
    (sum, [, count]) => sum + count,
    0
  );

  return totalWeight === dependency.weight;
}

function hasConsistentTypeDistribution(
  classes,
  countByType
) {
  if (!isRecord(countByType)) {
    return false;
  }

  const actualCounts = new Map();

  for (const classInfo of classes) {
    actualCounts.set(
      classInfo.type,
      (actualCounts.get(classInfo.type) ?? 0) + 1
    );
  }

  for (const [type, count] of Object.entries(countByType)) {
    if (
      !isNonEmptyString(type) ||
      !isNonNegativeInteger(count)
    ) {
      return false;
    }

    if (count !== (actualCounts.get(type) ?? 0)) {
      return false;
    }
  }

  for (const [type, count] of actualCounts) {
    if (
      !Object.hasOwn(countByType, type) ||
      countByType[type] !== count
    ) {
      return false;
    }
  }

  return true;
}

function hasConsistentDependencies(
  dependencies,
  classIds
) {
  const targetsBySource = new Map();

  for (const dependency of dependencies) {
    if (!isValidDependency(dependency)) {
      return false;
    }

    if (
      !classIds.has(dependency.from) ||
      !classIds.has(dependency.to)
    ) {
      return false;
    }

    if (dependency.from === dependency.to) {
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

export function isValidAnalysisResponse(
  response,
  expectedProjectId
) {
  if (!isRecord(response)) {
    return false;
  }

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

  if (
    !isNonNegativeInteger(response.classCount) ||
    !isNonNegativeInteger(response.dependencyCount) ||
    !Array.isArray(response.classes) ||
    !Array.isArray(response.dependencies) ||
    !isStringArray(response.parseErrors)
  ) {
    return false;
  }

  if (
    response.classCount !== response.classes.length ||
    response.dependencyCount !== response.dependencies.length
  ) {
    return false;
  }

  const classIds = new Set();

  for (const classInfo of response.classes) {
    if (!isValidClassInfo(classInfo)) {
      return false;
    }

    if (classIds.has(classInfo.fqn)) {
      return false;
    }

    classIds.add(classInfo.fqn);
  }

  if (
    !hasConsistentTypeDistribution(
      response.classes,
      response.countByType
    )
  ) {
    return false;
  }

  if (
    !hasConsistentDependencies(
      response.dependencies,
      classIds
    )
  ) {
    return false;
  }

  return true;
}