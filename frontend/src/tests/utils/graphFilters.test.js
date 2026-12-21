import { describe, expect, it } from "vitest";

import {
  getVisibleGraphIds,
} from "../../utils/graphFilters";

const elements = [
  {
    group: "nodes",
    classes: "cluster",
    data: { id: "cluster:C1" },
  },
  {
    group: "nodes",
    classes: "cluster",
    data: { id: "cluster:C2" },
  },
  {
    group: "nodes",
    classes: "java-class",
    data: {
      id: "A",
      label: "UserService",
      classId: "app.service.UserService",
      packageName: "app.service",
      type: "SERVICE",
      category: "CLUSTER_CORE",
      clusterId: "C1",
      parent: "cluster:C1",
    },
  },
  {
    group: "nodes",
    classes: "java-class",
    data: {
      id: "B",
      label: "UserRepository",
      classId: "app.repository.UserRepository",
      packageName: "app.repository",
      type: "REPOSITORY",
      category: "CLUSTER_CORE",
      clusterId: "C1",
      parent: "cluster:C1",
    },
  },
  {
    group: "nodes",
    classes: "java-class",
    data: {
      id: "C",
      label: "Appointment",
      classId: "app.entity.Appointment",
      packageName: "app.entity",
      type: "ENTITY",
      category: "CLUSTER_CORE",
      clusterId: "C2",
      parent: "cluster:C2",
    },
  },
  {
    group: "nodes",
    classes: "java-class isolated-node",
    data: {
      id: "D",
      label: "SecurityConfig",
      classId: "app.SecurityConfig",
      packageName: "app",
      type: "SECURITY",
      category: "TRANSVERSAL",
      clusterId: null,
    },
  },
  {
    group: "edges",
    classes: "internal-edge",
    data: {
      id: "AB",
      source: "A",
      target: "B",
      edgeType: "internal-edge",
    },
  },
  {
    group: "edges",
    classes: "external-edge",
    data: {
      id: "AC",
      source: "A",
      target: "C",
      edgeType: "external-edge",
    },
  },
  {
    group: "edges",
    classes: "outside-edge",
    data: {
      id: "AD",
      source: "A",
      target: "D",
      edgeType: "outside-edge",
    },
  },
];

describe("graphFilters", () => {
  it("affiche tous les éléments sans filtre", () => {
    expect(getVisibleGraphIds(elements).size).toBe(9);
  });

  it("gère un graphe vide", () => {
    expect(getVisibleGraphIds([]).size).toBe(0);
  });

  it.each([
    "UserService",
    "userservice",
    " USERSERVICE ",
    "app.service.UserService",
    "app.service",
  ])("recherche une classe : %s", (query) => {
    const visible = getVisibleGraphIds(elements, { query });

    expect(visible).toEqual(
      new Set(["A", "cluster:C1"])
    );
  });

  it("recherche plusieurs classes", () => {
    const visible = getVisibleGraphIds(elements, {
      query: "User",
    });

    expect(visible).toEqual(
      new Set(["A", "B", "AB", "cluster:C1"])
    );
  });

  it("recherche selon le type", () => {
    expect(
      getVisibleGraphIds(elements, { query: "ENTITY" })
    ).toEqual(new Set(["C", "cluster:C2"]));
  });

  it("gère une recherche sans résultat", () => {
    expect(
      getVisibleGraphIds(elements, { query: "inconnu" }).size
    ).toBe(0);
  });

  it("filtre par cluster", () => {
    expect(
      getVisibleGraphIds(elements, { clusterId: "C1" })
    ).toEqual(new Set(["A", "B", "AB", "cluster:C1"]));
  });

  it("filtre les classes transversales", () => {
    expect(
      getVisibleGraphIds(elements, {
        category: "TRANSVERSAL",
      })
    ).toEqual(new Set(["D"]));
  });

  it.each([
    ["internal-edge", "AB"],
    ["external-edge", "AC"],
    ["outside-edge", "AD"],
  ])("filtre les dépendances %s", (edgeType, expected) => {
    const visible = getVisibleGraphIds(elements, {
      edgeType,
    });

    const visibleEdges = elements
      .filter(e => e.group === "edges")
      .filter(e => visible.has(e.data.id))
      .map(e => e.data.id);

    expect(visibleEdges).toEqual([expected]);
  });

  it("combine plusieurs filtres", () => {
    const visible = getVisibleGraphIds(elements, {
      query: "User",
      category: "CLUSTER_CORE",
      clusterId: "C1",
      edgeType: "internal-edge",
    });

    expect(visible).toEqual(
      new Set(["A", "B", "AB", "cluster:C1"])
    );
  });

  it("ne modifie pas les éléments d'origine", () => {
    const original = JSON.stringify(elements);

    getVisibleGraphIds(elements, { query: "User" });

    expect(JSON.stringify(elements)).toBe(original);
  });
});