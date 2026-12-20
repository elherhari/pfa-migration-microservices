
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";

import ClusteringSummary from "../../../components/clustering/ClusteringSummary";

import {
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createLargeClustering,
  createRefinedClustering,
} from "../../fixtures/clusteringFixtures";

import {
  getClusteringSummary,
} from "../../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../../utils/analysisUtils";

const INDICATORS = [
  ["Clusters proposés", "clusterCount"],
  ["Classes analysées", "nodeCount"],
  ["Classes métier", "coreCount"],
  ["Classes satellites", "satelliteCount"],
  ["Classes affectées", "assignedCount"],
  ["Groupes cycliques", "cyclicGroupCount"],
];

const SCENARIOS = [
  ["standard", createClusteringResult],
  ["empty", createEmptyClustering],
  ["without CORE", createNoCoreClustering],
  ["single cluster", createSingleClusterClustering],
  ["large", createLargeClustering],
  ["refined", createRefinedClustering],
];

describe("ClusteringSummary", () => {
  it("renders an accessible summary section", () => {
    render(
      <ClusteringSummary
        clustering={createClusteringResult()}
      />
    );

    expect(
      screen.getByRole("region", {
        name: "Résumé de la décomposition",
      })
    ).toBeInTheDocument();
  });

  it("renders exactly six indicator cards", () => {
    render(
      <ClusteringSummary
        clustering={createClusteringResult()}
      />
    );

    expect(screen.getAllByRole("article")).toHaveLength(6);
  });

  describe.each(SCENARIOS)(
    "%s decomposition",
    (_name, factory) => {
      it.each(INDICATORS)(
        "displays the correct value for %s",
        (label, property) => {
          const clustering = factory();
          const summary = getClusteringSummary(clustering);

          render(
            <ClusteringSummary clustering={clustering} />
          );

          const card = screen.getByRole("article", {
            name: label,
          });

          expect(
            within(card).getByText(
              formatNumber(summary[property]),
              { exact: true }
            )
          ).toBeInTheDocument();
        }
      );
    }
  );

  it.each([
    ["Clusters proposés", "Microservices candidats"],
    ["Classes analysées", "Classes du graphe de dépendances"],
    ["Classes métier", "Noyaux métier des clusters"],
    ["Classes satellites", "Classes auxiliaires rattachées"],
    ["Classes affectées", "Classes métier et satellites"],
    ["Groupes cycliques", "Groupes conservés dans les clusters"],
  ])(
    "renders the description for %s",
    (label, description) => {
      render(
        <ClusteringSummary
          clustering={createClusteringResult()}
        />
      );

      const card = screen.getByRole("article", {
        name: label,
      });

      expect(
        within(card).getByText(description)
      ).toBeInTheDocument();
    }
  );

  it("displays the reference cluster count", () => {
    render(
      <ClusteringSummary
        clustering={createLargeClustering()}
      />
    );

    expect(
      within(
        screen.getByRole("article", {
          name: "Clusters proposés",
        })
      ).getByText("4")
    ).toBeInTheDocument();
  });

  it("displays the reference class count", () => {
    render(
      <ClusteringSummary
        clustering={createLargeClustering()}
      />
    );

    expect(
      within(
        screen.getByRole("article", {
          name: "Classes analysées",
        })
      ).getByText("41")
    ).toBeInTheDocument();
  });

  it("displays the reference assigned class count", () => {
    render(
      <ClusteringSummary
        clustering={createLargeClustering()}
      />
    );

    expect(
      within(
        screen.getByRole("article", {
          name: "Classes affectées",
        })
      ).getByText("33")
    ).toBeInTheDocument();
  });

  it("updates indicators when clustering changes", () => {
    const { rerender } = render(
      <ClusteringSummary
        clustering={createClusteringResult()}
      />
    );

    rerender(
      <ClusteringSummary
        clustering={createLargeClustering()}
      />
    );

    expect(
      within(
        screen.getByRole("article", {
          name: "Classes analysées",
        })
      ).getByText("41")
    ).toBeInTheDocument();
  });

  it("hides decorative icons from assistive technology", () => {
    const { container } = render(
      <ClusteringSummary
        clustering={createClusteringResult()}
      />
    );

    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(6);

    icons.forEach((icon) => {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("does not mutate the clustering response", () => {
    const clustering = createClusteringResult();
    const original = structuredClone(clustering);

    render(
      <ClusteringSummary clustering={clustering} />
    );

    expect(clustering).toEqual(original);
  });
});
