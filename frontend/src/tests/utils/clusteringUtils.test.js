
import { describe, expect, it } from "vitest";

import {
  DEFAULT_RESOLUTION,
  CLUSTER_CATEGORIES,
  CATEGORY_ORDER,
  CLUSTER_COLORS,
  getCategoryInfo,
  getClusterColor,
  formatModularity,
  formatWeight,
  getClusterById,
  getPlacementById,
  getClusterDisplayName,
  getCategoryDistribution,
  getPlacementsByCategory,
  getClusterStatistics,
  getClusteringSummary,
  getClusterPlacements,
  getSharedPlacementsForCluster,
  filterPlacements,
  getIncomingClusterDependencies,
  getOutgoingClusterDependencies,
  getClusterDependencyStatistics,
  getWeightDistribution,
} from "../../utils/clusteringUtils";

import {
  CLASS_IDS,
  createPlacement,
  createCluster,
  createClusterDependency,
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createRefinedClustering,
  createLargeClustering,
} from "../fixtures/clusteringFixtures";

// ==================================================
// 1. CONFIGURATION
// ==================================================

describe("Clustering configuration", () => {
  it("uses the default resolution 1.0", () => {
    expect(DEFAULT_RESOLUTION).toBe(1);
  });

  it("defines exactly six categories", () => {
    expect(Object.keys(CLUSTER_CATEGORIES)).toHaveLength(6);
  });

  it("defines all backend categories", () => {
    expect(CATEGORY_ORDER).toEqual([
      "CLUSTER_CORE",
      "CLUSTER_SATELLITE",
      "SHARED",
      "TRANSVERSAL",
      "ORPHAN",
      "ENTRY_POINT",
    ]);
  });

  it("keeps category identifiers unique", () => {
    expect(new Set(CATEGORY_ORDER).size).toBe(6);
  });

  it("defines ten cluster colors", () => {
    expect(CLUSTER_COLORS).toHaveLength(10);
  });

  it("keeps cluster colors unique", () => {
    const colors = CLUSTER_COLORS.map(
      (item) => item.color
    );

    expect(new Set(colors).size).toBe(colors.length);
  });

  it.each(CATEGORY_ORDER)(
    "provides complete metadata for %s",
    (category) => {
      const info = CLUSTER_CATEGORIES[category];

      expect(info.label).toBeTruthy();
      expect(info.pluralLabel).toBeTruthy();
      expect(info.description).toBeTruthy();

      expect(info.color).toMatch(
        /^#[0-9a-f]{6}$/i
      );

      expect(info.background).toMatch(
        /^#[0-9a-f]{6}$/i
      );
    }
  );
});

// ==================================================
// 2. CATEGORY INFORMATION
// ==================================================

describe("getCategoryInfo", () => {
  it.each(CATEGORY_ORDER)(
    "returns metadata for %s",
    (category) => {
      expect(getCategoryInfo(category)).toEqual(
        CLUSTER_CATEGORIES[category]
      );
    }
  );

  it("handles an unknown category", () => {
    expect(getCategoryInfo("UNKNOWN")).toMatchObject({
      label: "UNKNOWN",
      pluralLabel: "UNKNOWN",
      color: "#64748b",
    });
  });

  it.each([null, undefined, ""])(
    "handles a missing category: %s",
    (category) => {
      expect(getCategoryInfo(category)).toMatchObject({
        label: "Inconnue",
        pluralLabel: "Catégories inconnues",
      });
    }
  );

  it.each(["constructor", "toString", "__proto__"])(
    "does not use inherited properties: %s",
    (category) => {
      expect(getCategoryInfo(category).label).toBe(
        category
      );
    }
  );
});

// ==================================================
// 3. CLUSTER COLORS
// ==================================================

describe("getClusterColor", () => {
  it.each(
    Array.from(
      { length: 10 },
      (_, index) => [index + 1, index]
    )
  )(
    "assigns C%s to palette index %s",
    (number, index) => {
      expect(getClusterColor(`C${number}`)).toEqual(
        CLUSTER_COLORS[index]
      );
    }
  );

  it("reuses the palette after ten clusters", () => {
    expect(getClusterColor("C11")).toEqual(
      CLUSTER_COLORS[0]
    );

    expect(getClusterColor("C12")).toEqual(
      CLUSTER_COLORS[1]
    );
  });

  it.each([null, undefined, "", 42, {}])(
    "returns a default color for invalid ID %s",
    (id) => {
      expect(getClusterColor(id)).toEqual(
        CLUSTER_COLORS[0]
      );
    }
  );

  it.each([
    "CUSTOM",
    "cluster-user",
    "C0",
    "C01",
    "C-1",
    "C9007199254740992",
    "Cluster-é",
    "Cluster-🚀",
  ])(
    "assigns a deterministic fallback color to %s",
    (id) => {
      const first = getClusterColor(id);
      const second = getClusterColor(id);

      expect(first).toEqual(second);
      expect(CLUSTER_COLORS).toContainEqual(first);
    }
  );
});

// ==================================================
// 4. NUMERIC FORMATTING
// ==================================================

describe("formatModularity", () => {
  it.each([
    [0, "0,0000"],
    [1, "1,0000"],
    [0.42, "0,4200"],
    [0.440555936781797, "0,4406"],
    [-0.25, "-0,2500"],
    [0.123456, "0,1235"],
  ])(
    "formats %s as %s",
    (value, expected) => {
      expect(formatModularity(value)).toBe(expected);
    }
  );

  it.each([
    null,
    undefined,
    NaN,
    Infinity,
    -Infinity,
    "0.42",
  ])(
    "handles invalid modularity %s",
    (value) => {
      expect(formatModularity(value)).toBe("—");
    }
  );
});

describe("formatWeight", () => {
  it.each([
    [0, "0"],
    [83, "83"],
    [408, "408"],
    [12.5, "12,5"],
    [12.345, "12,35"],
    [-2.5, "-2,5"],
  ])(
    "formats %s as %s",
    (value, expected) => {
      expect(formatWeight(value)).toBe(expected);
    }
  );

  it("uses French thousands grouping", () => {
    const result = formatWeight(12345.67);

    expect(
      result.replace(/\s/gu, " ")
    ).toBe("12 345,67");
  });

  it.each([
    null,
    undefined,
    NaN,
    Infinity,
    -Infinity,
    "408",
  ])(
    "handles invalid weight %s",
    (value) => {
      expect(formatWeight(value)).toBe("—");
    }
  );
});

// ==================================================
// 5. LOOKUP FUNCTIONS
// ==================================================

describe("getClusterById", () => {
  it("finds an existing cluster", () => {
    const result = createClusteringResult();

    expect(
      getClusterById(result.clusters, "C2")
    ).toBe(result.clusters[1]);
  });

  it("returns null for an unknown cluster", () => {
    const result = createClusteringResult();

    expect(
      getClusterById(result.clusters, "C99")
    ).toBeNull();
  });

  it("handles an empty cluster list", () => {
    expect(getClusterById([], "C1")).toBeNull();
  });
});

describe("getPlacementById", () => {
  it("finds an existing placement", () => {
    const result = createClusteringResult();

    expect(
      getPlacementById(
        result.placements,
        CLASS_IDS.USER_SERVICE
      )
    ).toMatchObject({
      label: "UserService",
      category: "CLUSTER_CORE",
      clusterId: "C1",
    });
  });

  it("returns null for an unknown class", () => {
    const result = createClusteringResult();

    expect(
      getPlacementById(
        result.placements,
        "unknown.Class"
      )
    ).toBeNull();
  });

  it("handles an empty placement list", () => {
    expect(
      getPlacementById([], CLASS_IDS.USER_SERVICE)
    ).toBeNull();
  });
});

describe("getClusterDisplayName", () => {
  it("returns the suggested cluster name", () => {
    const result = createClusteringResult();

    expect(
      getClusterDisplayName(result.clusters, "C1")
    ).toBe("Utilisateur");
  });

  it("returns the ID for an unknown cluster", () => {
    expect(
      getClusterDisplayName([], "C99")
    ).toBe("C99");
  });

  it("returns the ID when the name is empty", () => {
    const cluster = createCluster({
      suggestedName: "",
    });

    expect(
      getClusterDisplayName([cluster], "C1")
    ).toBe("C1");
  });

  it.each([null, undefined, ""])(
    "handles a missing cluster ID %s",
    (id) => {
      expect(
        getClusterDisplayName([], id)
      ).toBe("Cluster inconnu");
    }
  );
});

// ==================================================
// 6. CATEGORY DISTRIBUTION
// ==================================================

describe("getCategoryDistribution", () => {
  it("returns all categories in the expected order", () => {
    const result = createClusteringResult();

    const distribution = getCategoryDistribution(
      result.placements
    );

    expect(
      distribution.map((item) => item.category)
    ).toEqual(CATEGORY_ORDER);
  });

  it("counts the standard fixture correctly", () => {
    const result = createClusteringResult();

    const distribution = getCategoryDistribution(
      result.placements
    );

    expect(
      distribution.map((item) => item.count)
    ).toEqual([5, 1, 1, 1, 1, 1]);

    expect(
      distribution.map((item) => item.percentage)
    ).toEqual([50, 10, 10, 10, 10, 10]);
  });

  it("includes category metadata", () => {
    const result = createClusteringResult();

    const distribution = getCategoryDistribution(
      result.placements
    );

    expect(distribution[0]).toMatchObject({
      category: "CLUSTER_CORE",
      count: 5,
      label: "Classe métier",
      color: "#2563eb",
    });
  });

  it("handles an empty project", () => {
    const distribution = getCategoryDistribution([]);

    expect(distribution).toHaveLength(6);

    expect(
      distribution.every(
        (item) =>
          item.count === 0 &&
          item.percentage === 0
      )
    ).toBe(true);
  });

  it("handles omitted placements", () => {
    expect(
      getCategoryDistribution()
    ).toEqual(
      getCategoryDistribution([])
    );
  });

  it("counts the large fixture correctly", () => {
    const result = createLargeClustering();

    const distribution = getCategoryDistribution(
      result.placements
    );

    expect(
      distribution.map((item) => item.count)
    ).toEqual([29, 4, 3, 4, 0, 1]);

    expect(
      distribution.reduce(
        (sum, item) => sum + item.count,
        0
      )
    ).toBe(41);
  });
});

describe("getPlacementsByCategory", () => {
  it.each([
    ["CLUSTER_CORE", 5],
    ["CLUSTER_SATELLITE", 1],
    ["SHARED", 1],
    ["TRANSVERSAL", 1],
    ["ORPHAN", 1],
    ["ENTRY_POINT", 1],
  ])(
    "finds %s placements",
    (category, count) => {
      const result = createClusteringResult();

      const placements = getPlacementsByCategory(
        result.placements,
        category
      );

      expect(placements).toHaveLength(count);

      expect(
        placements.every(
          (placement) =>
            placement.category === category
        )
      ).toBe(true);
    }
  );

  it("returns an empty array for unknown categories", () => {
    const result = createClusteringResult();

    expect(
      getPlacementsByCategory(
        result.placements,
        "UNKNOWN"
      )
    ).toEqual([]);
  });

  it("handles empty placements", () => {
    expect(
      getPlacementsByCategory([], "SHARED")
    ).toEqual([]);
  });
});

// ==================================================
// 7. CLUSTER STATISTICS
// ==================================================

describe("getClusterStatistics", () => {
  it("calculates statistics for C1", () => {
    const result = createClusteringResult();

    expect(
      getClusterStatistics(result.clusters[0])
    ).toEqual({
      coreCount: 3,
      satelliteCount: 1,
      totalCount: 4,
      cyclicGroupCount: 0,
      corePercentage: 75,
      satellitePercentage: 25,
    });
  });

  it("calculates statistics for C2", () => {
    const result = createClusteringResult();

    expect(
      getClusterStatistics(result.clusters[1])
    ).toEqual({
      coreCount: 2,
      satelliteCount: 0,
      totalCount: 2,
      cyclicGroupCount: 1,
      corePercentage: 100,
      satellitePercentage: 0,
    });
  });

  it("handles an empty cluster defensively", () => {
    const cluster = createCluster({
      coreClasses: [],
      satellites: [],
      cyclicGroups: [],
    });

    expect(getClusterStatistics(cluster)).toEqual({
      coreCount: 0,
      satelliteCount: 0,
      totalCount: 0,
      cyclicGroupCount: 0,
      corePercentage: 0,
      satellitePercentage: 0,
    });
  });

  it("counts multiple cyclic groups", () => {
    const cluster = createCluster({
      cyclicGroups: [
        [CLASS_IDS.USER_CONTROLLER],
        [
          CLASS_IDS.USER_SERVICE,
          CLASS_IDS.USER_ENTITY,
        ],
      ],
    });

    expect(
      getClusterStatistics(cluster).cyclicGroupCount
    ).toBe(2);
  });

  it.each([
    ["C1", 10, 0, 10, 0],
    ["C2", 7, 1, 8, 1],
    ["C3", 8, 2, 10, 1],
    ["C4", 4, 1, 5, 0],
  ])(
    "calculates large fixture statistics for %s",
    (id, core, satellite, total, cycles) => {
      const result = createLargeClustering();

      const cluster = getClusterById(
        result.clusters,
        id
      );

      expect(
        getClusterStatistics(cluster)
      ).toMatchObject({
        coreCount: core,
        satelliteCount: satellite,
        totalCount: total,
        cyclicGroupCount: cycles,
      });
    }
  );
});

// ==================================================
// 8. GLOBAL SUMMARY
// ==================================================

describe("getClusteringSummary", () => {
  it("summarizes the standard fixture", () => {
    const summary = getClusteringSummary(
      createClusteringResult()
    );

    expect(summary).toMatchObject({
      nodeCount: 10,
      clusterCount: 2,
      coreCount: 5,
      satelliteCount: 1,
      assignedCount: 6,
      sharedCount: 1,
      transversalCount: 1,
      orphanCount: 1,
      entryPointCount: 1,
      cyclicGroupCount: 1,
      dependencyCount: 2,
      warningCount: 0,
      refinementCount: 0,
      resolution: 1,
      modularityLouvain: 0.42,
      modularityFinal: 0.45,
    });

    expect(summary.modularityDelta).toBeCloseTo(
      0.03,
      10
    );
  });

  it("summarizes an empty project", () => {
    const summary = getClusteringSummary(
      createEmptyClustering()
    );

    expect(summary).toMatchObject({
      nodeCount: 0,
      clusterCount: 0,
      coreCount: 0,
      satelliteCount: 0,
      assignedCount: 0,
      sharedCount: 0,
      transversalCount: 0,
      orphanCount: 0,
      entryPointCount: 0,
      cyclicGroupCount: 0,
      dependencyCount: 0,
      modularityDelta: 0,
    });
  });

  it("summarizes a project without CORE classes", () => {
    const summary = getClusteringSummary(
      createNoCoreClustering()
    );

    expect(summary).toMatchObject({
      nodeCount: 3,
      clusterCount: 0,
      coreCount: 0,
      assignedCount: 0,
      orphanCount: 1,
      transversalCount: 1,
      entryPointCount: 1,
      warningCount: 1,
    });
  });

  it("summarizes a single cluster", () => {
    const summary = getClusteringSummary(
      createSingleClusterClustering()
    );

    expect(summary).toMatchObject({
      nodeCount: 3,
      clusterCount: 1,
      coreCount: 2,
      satelliteCount: 1,
      assignedCount: 3,
      dependencyCount: 0,
    });
  });

  it("counts refinement decisions and warnings", () => {
    const summary = getClusteringSummary(
      createRefinedClustering()
    );

    expect(summary.refinementCount).toBe(1);
    expect(summary.warningCount).toBe(1);
  });

  it("preserves a negative modularity delta", () => {
    const result = createClusteringResult({
      modularityLouvain: 0.5,
      modularityFinal: 0.4,
    });

    expect(
      getClusteringSummary(result).modularityDelta
    ).toBeCloseTo(-0.1, 10);
  });

  it("preserves a custom resolution", () => {
    const result = createClusteringResult({
      resolution: 1.5,
    });

    expect(
      getClusteringSummary(result).resolution
    ).toBe(1.5);
  });

  it("summarizes the synthetic Gestion RDV fixture", () => {
    const summary = getClusteringSummary(
      createLargeClustering()
    );

    expect(summary).toMatchObject({
      nodeCount: 41,
      clusterCount: 4,
      coreCount: 29,
      satelliteCount: 4,
      assignedCount: 33,
      sharedCount: 3,
      transversalCount: 4,
      orphanCount: 0,
      entryPointCount: 1,
      cyclicGroupCount: 2,
      dependencyCount: 9,
      warningCount: 0,
      modularityDelta: 0,
    });

    expect(summary.modularityFinal).toBeCloseTo(
      0.440555936781797,
      12
    );
  });
});

// ==================================================
// 9. CLUSTER MEMBERSHIP
// ==================================================

describe("getClusterPlacements", () => {
  it("returns CORE and satellite classes of C1", () => {
    const result = createClusteringResult();

    const placements = getClusterPlacements(
      result.placements,
      "C1"
    );

    expect(placements).toHaveLength(4);

    expect(
      placements.map((placement) => placement.id)
    ).toEqual([
      CLASS_IDS.USER_CONTROLLER,
      CLASS_IDS.USER_SERVICE,
      CLASS_IDS.USER_ENTITY,
      CLASS_IDS.USER_DTO,
    ]);
  });

  it("returns classes of C2", () => {
    const result = createClusteringResult();

    expect(
      getClusterPlacements(
        result.placements,
        "C2"
      )
    ).toHaveLength(2);
  });

  it("excludes shared and technical classes", () => {
    const result = createClusteringResult();

    const placements = getClusterPlacements(
      result.placements,
      "C1"
    );

    expect(
      placements.some(
        (placement) =>
          placement.category === "SHARED" ||
          placement.category === "TRANSVERSAL"
      )
    ).toBe(false);
  });

  it("returns no placements for unknown clusters", () => {
    const result = createClusteringResult();

    expect(
      getClusterPlacements(
        result.placements,
        "C99"
      )
    ).toEqual([]);
  });

  it("handles empty placements", () => {
    expect(
      getClusterPlacements([], "C1")
    ).toEqual([]);
  });

  it("excludes external categories for null ID", () => {
    const result = createClusteringResult();

    expect(
      getClusterPlacements(
        result.placements,
        null
      )
    ).toEqual([]);
  });
});

describe("getSharedPlacementsForCluster", () => {
  it.each(["C1", "C2"])(
    "finds shared classes used by %s",
    (id) => {
      const result = createClusteringResult();

      const placements =
        getSharedPlacementsForCluster(
          result.placements,
          id
        );

      expect(placements).toHaveLength(1);

      expect(placements[0].id).toBe(
        CLASS_IDS.SHARED_DTO
      );
    }
  );

  it("returns no shared classes for an unknown cluster", () => {
    const result = createClusteringResult();

    expect(
      getSharedPlacementsForCluster(
        result.placements,
        "C99"
      )
    ).toEqual([]);
  });

  it("handles empty placements", () => {
    expect(
      getSharedPlacementsForCluster([], "C1")
    ).toEqual([]);
  });

  it.each([
    ["C1", 2],
    ["C2", 2],
    ["C3", 2],
    ["C4", 1],
  ])(
    "counts shared classes of %s in the large fixture",
    (id, count) => {
      const result = createLargeClustering();

      expect(
        getSharedPlacementsForCluster(
          result.placements,
          id
        )
      ).toHaveLength(count);
    }
  );
});

// ==================================================
// 10. SEARCH AND FILTERING
// ==================================================

describe("filterPlacements", () => {
  it("returns all placements without filters", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(result.placements)
    ).toEqual(result.placements);
  });

  it("searches by simple class name", () => {
    const result = createClusteringResult();

    const filtered = filterPlacements(
      result.placements,
      "UserService"
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(
      CLASS_IDS.USER_SERVICE
    );
  });

 it("searches by fully qualified name", () => {
  const result = createClusteringResult();

  const filtered = filterPlacements(
    result.placements,
    CLASS_IDS.ORDER_ENTITY
  );

  expect(filtered).toHaveLength(2);

  expect(
    filtered.map((placement) => placement.id)
  ).toEqual([
    CLASS_IDS.ORDER_SERVICE,
    CLASS_IDS.ORDER_ENTITY,
  ]);
});

  it("ignores case", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "USERSERVICE"
      )
    ).toHaveLength(1);
  });

  it("ignores accents", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "metier",
        "CLUSTER_CORE"
      )
    ).toHaveLength(5);
  });

  it("searches category labels", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "classe orpheline"
      )
    ).toHaveLength(1);
  });

 it("searches placement reasons", () => {
  const result = createClusteringResult();

  const filtered = filterPlacements(
    result.placements,
    "significative"
  );

  expect(filtered).toHaveLength(1);

  expect(filtered[0].id).toBe(
    CLASS_IDS.SHARED_DTO
  );
});

  it("searches cluster identifiers", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "C2",
        "CLUSTER_CORE"
      )
    ).toHaveLength(2);
  });

  it("searches shared cluster identifiers", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "C2",
        "SHARED"
      )
    ).toHaveLength(1);
  });

  it("filters by category", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "",
        "CLUSTER_CORE"
      )
    ).toHaveLength(5);
  });

  it("filters by class type", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "",
        "ALL",
        "DTO"
      )
    ).toHaveLength(3);
  });

  it("combines category and type filters", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "",
        "CLUSTER_CORE",
        "SERVICE"
      )
    ).toHaveLength(2);
  });

  it("combines all filters", () => {
    const result = createClusteringResult();

    const filtered = filterPlacements(
      result.placements,
      "order",
      "CLUSTER_CORE",
      "SERVICE"
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(
      CLASS_IDS.ORDER_SERVICE
    );
  });

  it("returns no results for incompatible filters", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "",
        "TRANSVERSAL",
        "ENTITY"
      )
    ).toEqual([]);
  });

  it("returns no results for unknown search terms", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "nonexistent-class"
      )
    ).toEqual([]);
  });

  it("handles whitespace-only searches", () => {
    const result = createClusteringResult();

    expect(
      filterPlacements(
        result.placements,
        "   "
      )
    ).toEqual(result.placements);
  });

  it("handles empty placements", () => {
    expect(
      filterPlacements([], "test")
    ).toEqual([]);
  });

  it("handles an unknown class type", () => {
    const placement = createPlacement({
      type: "CUSTOM_TYPE",
    });

    expect(
      filterPlacements(
        [placement],
        "CUSTOM_TYPE"
      )
    ).toEqual([placement]);
  });
});

// ==================================================
// 11. INCOMING DEPENDENCIES
// ==================================================

describe("getIncomingClusterDependencies", () => {
  it("finds incoming dependencies for C1", () => {
    const result = createClusteringResult();

    const dependencies =
      getIncomingClusterDependencies(
        result.clusterDependencies,
        "C1"
      );

    expect(dependencies).toHaveLength(1);

    expect(dependencies[0]).toMatchObject({
      from: "C2",
      to: "C1",
      weight: 4,
    });
  });

  it("returns no dependencies for unknown clusters", () => {
    const result = createClusteringResult();

    expect(
      getIncomingClusterDependencies(
        result.clusterDependencies,
        "C99"
      )
    ).toEqual([]);
  });

  it("handles empty dependencies", () => {
    expect(
      getIncomingClusterDependencies([], "C1")
    ).toEqual([]);
  });

  it("sorts incoming dependencies by descending weight", () => {
    const result = createLargeClustering();

    const dependencies =
      getIncomingClusterDependencies(
        result.clusterDependencies,
        "C1"
      );

    expect(
      dependencies.map((item) => item.weight)
    ).toEqual([12, 7]);
  });
});

// ==================================================
// 12. OUTGOING DEPENDENCIES
// ==================================================

describe("getOutgoingClusterDependencies", () => {
  it("finds outgoing dependencies for C1", () => {
    const result = createClusteringResult();

    const dependencies =
      getOutgoingClusterDependencies(
        result.clusterDependencies,
        "C1"
      );

    expect(dependencies).toHaveLength(1);

    expect(dependencies[0]).toMatchObject({
      from: "C1",
      to: "C2",
      weight: 6,
    });
  });

  it("returns no dependencies for unknown clusters", () => {
    const result = createClusteringResult();

    expect(
      getOutgoingClusterDependencies(
        result.clusterDependencies,
        "C99"
      )
    ).toEqual([]);
  });

  it("handles empty dependencies", () => {
    expect(
      getOutgoingClusterDependencies([], "C1")
    ).toEqual([]);
  });

  it("sorts outgoing dependencies by descending weight", () => {
    const result = createLargeClustering();

    const dependencies =
      getOutgoingClusterDependencies(
        result.clusterDependencies,
        "C1"
      );

    expect(
      dependencies.map((item) => item.weight)
    ).toEqual([18, 7, 3]);
  });

  it("sorts equal weights by edge count", () => {
    const dependencies = [
      createClusterDependency({
        to: "C2",
        weight: 6,
        edgeCount: 2,
      }),
      createClusterDependency({
        to: "C3",
        weight: 6,
        edgeCount: 3,
      }),
    ];

    expect(
      getOutgoingClusterDependencies(
        dependencies,
        "C1"
      ).map((item) => item.to)
    ).toEqual(["C3", "C2"]);
  });

  it("sorts equal weights and edge counts by target", () => {
    const dependencies = [
      createClusterDependency({
        to: "C3",
      }),
      createClusterDependency({
        to: "C2",
      }),
    ];

    expect(
      getOutgoingClusterDependencies(
        dependencies,
        "C1"
      ).map((item) => item.to)
    ).toEqual(["C2", "C3"]);
  });

  it("sorts incoming ties by source", () => {
    const dependencies = [
      createClusterDependency({
        from: "C3",
        to: "C1",
      }),
      createClusterDependency({
        from: "C2",
        to: "C1",
      }),
    ];

    expect(
      getIncomingClusterDependencies(
        dependencies,
        "C1"
      ).map((item) => item.from)
    ).toEqual(["C2", "C3"]);
  });
});

// ==================================================
// 13. DEPENDENCY STATISTICS
// ==================================================

describe("getClusterDependencyStatistics", () => {
  it("calculates dependency statistics for C1", () => {
    const result = createClusteringResult();

    expect(
      getClusterDependencyStatistics(
        result.clusterDependencies,
        "C1"
      )
    ).toEqual({
      incomingCount: 1,
      outgoingCount: 1,
      incomingWeight: 4,
      outgoingWeight: 6,
      incomingEdgeCount: 1,
      outgoingEdgeCount: 2,
    });
  });

  it("calculates dependency statistics for C2", () => {
    const result = createClusteringResult();

    expect(
      getClusterDependencyStatistics(
        result.clusterDependencies,
        "C2"
      )
    ).toEqual({
      incomingCount: 1,
      outgoingCount: 1,
      incomingWeight: 6,
      outgoingWeight: 4,
      incomingEdgeCount: 2,
      outgoingEdgeCount: 1,
    });
  });

  it("handles a cluster without dependencies", () => {
    expect(
      getClusterDependencyStatistics([], "C1")
    ).toEqual({
      incomingCount: 0,
      outgoingCount: 0,
      incomingWeight: 0,
      outgoingWeight: 0,
      incomingEdgeCount: 0,
      outgoingEdgeCount: 0,
    });
  });

  it("aggregates multiple dependencies", () => {
    const result = createLargeClustering();

    expect(
      getClusterDependencyStatistics(
        result.clusterDependencies,
        "C1"
      )
    ).toMatchObject({
      incomingCount: 2,
      outgoingCount: 3,
      incomingWeight: 19,
      outgoingWeight: 28,
      incomingEdgeCount: 7,
      outgoingEdgeCount: 10,
    });
  });
});

// ==================================================
// 14. WEIGHT DISTRIBUTION
// ==================================================

describe("getWeightDistribution", () => {
  it("calculates standard weight percentages", () => {
    const result = createClusteringResult();

    const distribution = getWeightDistribution(
      result.weights
    );

    expect(
      distribution.map((item) => item.key)
    ).toEqual(["intra", "inter", "outside"]);

    expect(
      distribution.map((item) => item.weight)
    ).toEqual([24, 10, 6]);

    expect(
      distribution.map((item) => item.percentage)
    ).toEqual([60, 25, 15]);
  });

  it("handles zero total weight", () => {
    const result = createEmptyClustering();

    const distribution = getWeightDistribution(
      result.weights
    );

    expect(distribution).toHaveLength(3);

    expect(
      distribution.every(
        (item) =>
          item.weight === 0 &&
          item.percentage === 0
      )
    ).toBe(true);
  });

  it("handles a single cluster", () => {
    const result = createSingleClusterClustering();

    expect(
      getWeightDistribution(
        result.weights
      ).map((item) => item.percentage)
    ).toEqual([100, 0, 0]);
  });

  it("handles weights outside all clusters", () => {
    const result = createNoCoreClustering();

    expect(
      getWeightDistribution(
        result.weights
      ).map((item) => item.percentage)
    ).toEqual([0, 0, 100]);
  });

  it("calculates the large fixture distribution", () => {
    const result = createLargeClustering();

    const distribution = getWeightDistribution(
      result.weights
    );

    expect(
      distribution.map((item) => item.weight)
    ).toEqual([254, 83, 71]);

    expect(
      distribution[0].percentage
    ).toBeCloseTo(62.25, 0);

    expect(
      distribution[1].percentage
    ).toBeCloseTo(20.34, 0);

    expect(
      distribution[2].percentage
    ).toBeCloseTo(17.40, 0);
  });

  it("includes presentation metadata", () => {
    const result = createClusteringResult();

    const distribution = getWeightDistribution(
      result.weights
    );

    for (const item of distribution) {
      expect(item.label).toBeTruthy();

      expect(item.color).toMatch(
        /^#[0-9a-f]{6}$/i
      );
    }
  });
});

// ==================================================
// 15. IMMUTABILITY
// ==================================================

describe("Clustering utilities immutability", () => {
  it("does not mutate placements during filtering", () => {
    const result = createClusteringResult();

    const original = structuredClone(
      result.placements
    );

    filterPlacements(
      result.placements,
      "user"
    );

    getCategoryDistribution(
      result.placements
    );

    getClusterPlacements(
      result.placements,
      "C1"
    );

    getSharedPlacementsForCluster(
      result.placements,
      "C1"
    );

    getPlacementsByCategory(
      result.placements,
      "CLUSTER_CORE"
    );

    expect(result.placements).toEqual(original);
  });

  it("does not reorder the original dependencies", () => {
    const result = createLargeClustering();

    const original = structuredClone(
      result.clusterDependencies
    );

    getIncomingClusterDependencies(
      result.clusterDependencies,
      "C1"
    );

    getOutgoingClusterDependencies(
      result.clusterDependencies,
      "C1"
    );

    getClusterDependencyStatistics(
      result.clusterDependencies,
      "C1"
    );

    expect(
      result.clusterDependencies
    ).toEqual(original);
  });

  it("does not mutate the complete clustering response", () => {
    const result = createLargeClustering();

    const original = structuredClone(result);

    getClusteringSummary(result);

    getWeightDistribution(result.weights);

    result.clusters.forEach(
      getClusterStatistics
    );

    expect(result).toEqual(original);
  });

  it("does not reuse mutable fixture state", () => {
    const first = createClusteringResult();
    const second = createClusteringResult();

    first.clusters[0].coreClasses.push(
      "new.Class"
    );

    expect(
      second.clusters[0].coreClasses
    ).toHaveLength(3);
  });
});
