
import { describe, expect, it } from "vitest";

import {
  INVALID_CLUSTERING_RESPONSE_MESSAGE,
  isValidClusteringResponse,
} from "../../utils/clusteringValidator";

import {
  PROJECT_ID,
  SECOND_PROJECT_ID,
  CLASS_IDS,
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createRefinedClustering,
  createLargeClustering,
  createInvalidClustering,
} from "../fixtures/clusteringFixtures";

function validate(
  result,
  projectId = PROJECT_ID,
  resolution = 1.0
) {
  return isValidClusteringResponse(
    result,
    projectId,
    resolution
  );
}

// ==================================================
// 1. VALID RESPONSES
// ==================================================

describe("Valid clustering responses", () => {
  it.each([
    ["standard", createClusteringResult],
    ["empty", createEmptyClustering],
    ["without CORE", createNoCoreClustering],
    ["single cluster", createSingleClusterClustering],
    ["refined", createRefinedClustering],
    ["large", createLargeClustering],
  ])("accepts the %s fixture", (_, factory) => {
    expect(validate(factory())).toBe(true);
  });

  it("exports a readable error message", () => {
    expect(
      INVALID_CLUSTERING_RESPONSE_MESSAGE
    ).toBeTypeOf("string");

    expect(
      INVALID_CLUSTERING_RESPONSE_MESSAGE.length
    ).toBeGreaterThan(0);
  });

  it("accepts a custom positive resolution", () => {
    const result = createClusteringResult({
      resolution: 1.5,
    });

    expect(
      validate(result, PROJECT_ID, 1.5)
    ).toBe(true);
  });

  it("accepts negative modularity", () => {
    const result = createClusteringResult({
      modularityLouvain: -0.2,
      modularityFinal: -0.1,
    });

    expect(validate(result)).toBe(true);
  });

  it("accepts decreasing modularity after refinement", () => {
    const result = createRefinedClustering({
      modularityLouvain: 0.5,
      modularityFinal: 0.4,
    });

    expect(validate(result)).toBe(true);
  });

  it("accepts reciprocal cluster dependencies", () => {
    const result = createClusteringResult();

    expect(result.clusterDependencies).toHaveLength(2);

    expect(validate(result)).toBe(true);
  });
});

// ==================================================
// 2. INVALID RESPONSE STRUCTURE
// ==================================================

describe("Invalid response structure", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["boolean", true],
    ["number", 42],
    ["string", "invalid"],
    ["array", []],
    ["empty object", {}],
  ])("rejects %s", (_, value) => {
    expect(validate(value)).toBe(false);
  });

  const requiredFields = [
    "projectId",
    "resolution",
    "nodeCount",
    "clusters",
    "placements",
    "sharedClasses",
    "orphanClasses",
    "transversalClasses",
    "entryPoints",
    "clusterDependencies",
    "weights",
    "refinementDecisions",
    "modularityLouvain",
    "modularityFinal",
    "warnings",
  ];

  it.each(requiredFields)(
    "rejects a missing %s field",
    (field) => {
      const result = createClusteringResult();

      delete result[field];

      expect(validate(result)).toBe(false);
    }
  );

  const arrayFields = [
    "clusters",
    "placements",
    "sharedClasses",
    "orphanClasses",
    "transversalClasses",
    "entryPoints",
    "clusterDependencies",
    "refinementDecisions",
    "warnings",
  ];

  it.each(arrayFields)(
    "rejects a non-array %s field",
    (field) => {
      const result = createClusteringResult({
        [field]: {},
      });

      expect(validate(result)).toBe(false);
    }
  );
});

// ==================================================
// 3. PROJECT ID AND RESOLUTION
// ==================================================

describe("Project identity and resolution", () => {
  it("rejects a different project ID", () => {
    expect(
      validate(
        createClusteringResult(),
        SECOND_PROJECT_ID
      )
    ).toBe(false);
  });

  it.each([
    null,
    undefined,
    "",
    "invalid-project",
    123,
  ])("rejects invalid project ID %s", (id) => {
    const result = createClusteringResult({
      projectId: id,
    });

    expect(validate(result)).toBe(false);
  });

  it.each([
    0,
    -1,
    NaN,
    Infinity,
    -Infinity,
    null,
    "1.0",
  ])("rejects invalid resolution %s", (resolution) => {
    const result = createClusteringResult({
      resolution,
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects a response for a different resolution", () => {
    const result = createClusteringResult({
      resolution: 2,
    });

    expect(
      validate(result, PROJECT_ID, 1)
    ).toBe(false);
  });
});

// ==================================================
// 4. NODE COUNT
// ==================================================

describe("Node count validation", () => {
  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    null,
    "10",
    9,
    11,
  ])("rejects invalid node count %s", (nodeCount) => {
    const result = createClusteringResult({
      nodeCount,
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 5. PLACEMENT VALIDATION
// ==================================================

describe("Placement validation", () => {
  it.each([
    ["missing ID", (p) => delete p.id],
    ["empty ID", (p) => { p.id = ""; }],
    ["invalid label", (p) => { p.label = null; }],
    ["invalid type", (p) => { p.type = 42; }],
    ["unknown category", (p) => {
      p.category = "UNKNOWN";
    }],
    ["invalid reason", (p) => { p.reason = 42; }],
    ["invalid sharedWith", (p) => {
      p.sharedWith = null;
    }],
    ["missing cluster", (p) => {
      p.clusterId = null;
    }],
    ["unknown cluster", (p) => {
      p.clusterId = "C99";
    }],
    ["unexpected sharedWith", (p) => {
      p.sharedWith = ["C2"];
    }],
  ])("rejects %s", (_, mutate) => {
    const result = createInvalidClustering((data) => {
      mutate(data.placements[0]);
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects duplicate placement identifiers", () => {
    const result = createInvalidClustering((data) => {
      data.placements[1].id =
        data.placements[0].id;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects null placements", () => {
    const result = createInvalidClustering((data) => {
      data.placements[0] = null;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects an inconsistent cluster assignment", () => {
    const result = createInvalidClustering((data) => {
      data.placements[0].clusterId = "C2";
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects an inconsistent CORE category", () => {
    const result = createInvalidClustering((data) => {
      data.placements[0].category =
        "CLUSTER_SATELLITE";
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 6. CLUSTER VALIDATION
// ==================================================

describe("Cluster validation", () => {
  it.each([
    ["missing ID", (c) => delete c.id],
    ["empty ID", (c) => { c.id = ""; }],
    ["invalid name", (c) => {
      c.suggestedName = null;
    }],
    ["invalid CORE list", (c) => {
      c.coreClasses = null;
    }],
    ["invalid satellites", (c) => {
      c.satellites = {};
    }],
    ["invalid cycles", (c) => {
      c.cyclicGroups = "invalid";
    }],
    ["unknown CORE member", (c) => {
      c.coreClasses[0] = "unknown.Class";
    }],
    ["unknown satellite", (c) => {
      c.satellites[0] = "unknown.DTO";
    }],
    ["duplicate CORE member", (c) => {
      c.coreClasses.push(c.coreClasses[0]);
    }],
    ["duplicate satellite", (c) => {
      c.satellites.push(c.satellites[0]);
    }],
    ["overlapping CORE and satellite", (c) => {
      c.satellites.push(c.coreClasses[0]);
    }],
  ])("rejects %s", (_, mutate) => {
    const result = createInvalidClustering((data) => {
      mutate(data.clusters[0]);
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects duplicate cluster IDs", () => {
    const result = createInvalidClustering((data) => {
      data.clusters[1].id = data.clusters[0].id;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects a class assigned to multiple clusters", () => {
    const result = createInvalidClustering((data) => {
      data.clusters[1].coreClasses.push(
        CLASS_IDS.USER_SERVICE
      );
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects an unlisted CORE placement", () => {
    const result = createInvalidClustering((data) => {
      data.clusters[0].coreClasses.pop();
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects an unlisted satellite placement", () => {
    const result = createInvalidClustering((data) => {
      data.clusters[0].satellites = [];
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects null cluster entries", () => {
    const result = createInvalidClustering((data) => {
      data.clusters[0] = null;
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 7. CYCLIC GROUPS
// ==================================================

describe("Cyclic group validation", () => {
  it("accepts a cycle contained in one cluster", () => {
    expect(
      validate(createClusteringResult())
    ).toBe(true);
  });

  it.each([
    ["invalid group", null],
    ["unknown class", [
      CLASS_IDS.ORDER_SERVICE,
      "unknown.Class",
    ]],
    ["class from another cluster", [
      CLASS_IDS.ORDER_SERVICE,
      CLASS_IDS.USER_SERVICE,
    ]],
    ["duplicate member", [
      CLASS_IDS.ORDER_SERVICE,
      CLASS_IDS.ORDER_SERVICE,
    ]],
  ])("rejects %s", (_, group) => {
    const result = createInvalidClustering((data) => {
      data.clusters[1].cyclicGroups = [group];
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 8. EXTERNAL CATEGORIES
// ==================================================

describe("External category consistency", () => {
  const externalLists = [
    "sharedClasses",
    "orphanClasses",
    "transversalClasses",
    "entryPoints",
  ];

  it.each(externalLists)(
    "rejects a missing member of %s",
    (field) => {
      const result = createInvalidClustering((data) => {
        data[field] = [];
      });

      expect(validate(result)).toBe(false);
    }
  );

  it.each(externalLists)(
    "rejects duplicate members in %s",
    (field) => {
      const result = createInvalidClustering((data) => {
        data[field].push(
          structuredClone(data[field][0])
        );
      });

      expect(validate(result)).toBe(false);
    }
  );

  it.each(externalLists)(
    "rejects unknown members in %s",
    (field) => {
      const result = createInvalidClustering((data) => {
        data[field][0].id = "unknown.Class";
      });

      expect(validate(result)).toBe(false);
    }
  );

  it("rejects an external class assigned to a cluster", () => {
    const result = createInvalidClustering((data) => {
      const placement = data.placements.find(
        (p) => p.category === "TRANSVERSAL"
      );

      placement.clusterId = "C1";
      data.transversalClasses[0].clusterId = "C1";
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects a class listed in the wrong external category", () => {
    const result = createInvalidClustering((data) => {
      data.orphanClasses[0] =
        structuredClone(data.sharedClasses[0]);
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 9. SHARED CLASSES
// ==================================================

describe("Shared class validation", () => {
  it.each([
    ["empty cluster list", []],
    ["single cluster", ["C1"]],
    ["duplicate cluster", ["C1", "C1"]],
    ["unknown cluster", ["C1", "C99"]],
    ["invalid cluster ID", ["C1", null]],
  ])("rejects %s", (_, sharedWith) => {
    const result = createInvalidClustering((data) => {
      const placement = data.placements.find(
        (p) => p.category === "SHARED"
      );

      placement.sharedWith = sharedWith;

      data.sharedClasses[0].sharedWith =
        [...sharedWith];
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 10. CLUSTER DEPENDENCIES
// ==================================================

describe("Cluster dependency validation", () => {
  it.each([
    ["unknown source", (d) => {
      d.from = "C99";
    }],
    ["unknown target", (d) => {
      d.to = "C99";
    }],
    ["self dependency", (d) => {
      d.to = d.from;
    }],
    ["negative weight", (d) => {
      d.weight = -1;
    }],
    ["zero weight", (d) => {
      d.weight = 0;
    }],
    ["infinite weight", (d) => {
      d.weight = Infinity;
    }],
    ["NaN weight", (d) => {
      d.weight = NaN;
    }],
    ["invalid edge count", (d) => {
      d.edgeCount = 1.5;
    }],
    ["zero edge count", (d) => {
      d.edgeCount = 0;
    }],
    ["negative edge count", (d) => {
      d.edgeCount = -1;
    }],
    ["invalid examples", (d) => {
      d.examples = null;
    }],
    ["non-string example", (d) => {
      d.examples = [123];
    }],
  ])("rejects %s", (_, mutate) => {
    const result = createInvalidClustering((data) => {
      mutate(data.clusterDependencies[0]);
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects duplicate directed dependencies", () => {
    const result = createInvalidClustering((data) => {
      const duplicate = structuredClone(
        data.clusterDependencies[0]
      );

      data.clusterDependencies.push(duplicate);

      // Keep weights consistent to isolate duplication.
      data.weights.inter += duplicate.weight;
      data.weights.total += duplicate.weight;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects null dependency entries", () => {
    const result = createInvalidClustering((data) => {
      data.clusterDependencies[0] = null;
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 11. WEIGHT CONSISTENCY
// ==================================================

describe("Weight validation", () => {
  it.each([
    "intra",
    "inter",
    "outside",
    "total",
  ])("rejects a missing %s weight", (field) => {
    const result = createInvalidClustering((data) => {
      delete data.weights[field];
    });

    expect(validate(result)).toBe(false);
  });

  it.each([
    -1,
    NaN,
    Infinity,
    -Infinity,
    null,
    "24",
  ])("rejects invalid intra weight %s", (weight) => {
    const result = createInvalidClustering((data) => {
      data.weights.intra = weight;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects inconsistent total weight", () => {
    const result = createInvalidClustering((data) => {
      data.weights.total = 999;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects inconsistent inter-cluster weight", () => {
    const result = createInvalidClustering((data) => {
      data.weights.inter = 12;
      data.weights.total = 42;
    });

    expect(validate(result)).toBe(false);
  });

  it("rejects a null weights object", () => {
    const result = createClusteringResult({
      weights: null,
    });

    expect(validate(result)).toBe(false);
  });

  it("accepts zero weights for an empty project", () => {
    expect(
      validate(createEmptyClustering())
    ).toBe(true);
  });
});

// ==================================================
// 12. MODULARITY
// ==================================================

describe("Modularity validation", () => {
  it.each([
    "modularityLouvain",
    "modularityFinal",
  ])("rejects invalid values of %s", (field) => {
    const invalidValues = [
      NaN,
      Infinity,
      -Infinity,
      null,
      "0.42",
    ];

    for (const value of invalidValues) {
      const result = createClusteringResult({
        [field]: value,
      });

      expect(validate(result)).toBe(false);
    }
  });
});

// ==================================================
// 13. WARNINGS AND REFINEMENT
// ==================================================

describe("Warnings and refinement validation", () => {
  it("accepts textual warnings", () => {
    const result = createClusteringResult({
      warnings: ["Avertissement de test"],
    });

    expect(validate(result)).toBe(true);
  });

  it.each([
    ["number", [123]],
    ["null", [null]],
    ["object", [{}]],
  ])("rejects a %s warning", (_, warnings) => {
    const result = createClusteringResult({
      warnings,
    });

    expect(validate(result)).toBe(false);
  });

  it.each([
    ["invalid cluster", (d) => {
      d.cluster = null;
    }],
    ["invalid action", (d) => {
      d.action = 42;
    }],
    ["invalid target", (d) => {
      d.target = {};
    }],
    ["invalid cohesion", (d) => {
      d.cohesion = NaN;
    }],
    ["invalid dominance", (d) => {
      d.dominance = Infinity;
    }],
    ["invalid reason", (d) => {
      d.reason = 42;
    }],
  ])("rejects %s", (_, mutate) => {
    const result = createRefinedClustering();

    mutate(result.refinementDecisions[0]);

    expect(validate(result)).toBe(false);
  });

  it("rejects null refinement entries", () => {
    const result = createClusteringResult({
      refinementDecisions: [null],
    });

    expect(validate(result)).toBe(false);
  });
});

// ==================================================
// 14. IMMUTABILITY
// ==================================================

describe("Validator immutability", () => {
  it("does not modify a valid response", () => {
    const result = createLargeClustering();

    const original = structuredClone(result);

    expect(validate(result)).toBe(true);

    expect(result).toEqual(original);
  });

  it("does not modify an invalid response", () => {
    const result = createClusteringResult({
      nodeCount: 999,
    });

    const original = structuredClone(result);

    expect(validate(result)).toBe(false);

    expect(result).toEqual(original);
  });

  it("produces deterministic results", () => {
    const result = createClusteringResult();

    for (let index = 0; index < 5; index++) {
      expect(validate(result)).toBe(true);
    }
  });
});
