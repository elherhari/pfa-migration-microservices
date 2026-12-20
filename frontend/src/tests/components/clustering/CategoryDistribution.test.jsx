
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";

import CategoryDistribution from "../../../components/clustering/CategoryDistribution";

import {
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createLargeClustering,
  createRefinedClustering,
} from "../../fixtures/clusteringFixtures";

import {
  CATEGORY_ORDER,
  getCategoryDistribution,
  getCategoryInfo,
  getClusteringSummary,
} from "../../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../../utils/analysisUtils";

const SCENARIOS = [
  ["standard", createClusteringResult],
  ["empty", createEmptyClustering],
  ["without CORE", createNoCoreClustering],
  ["single cluster", createSingleClusterClustering],
  ["large", createLargeClustering],
  ["refined", createRefinedClustering],
];

const CIRCUMFERENCE = 2 * Math.PI * 77;

function getCategoryRow(category) {
  const info = getCategoryInfo(category);

  const label = screen.getByText(
    info.pluralLabel,
    { exact: true }
  );

  return label.closest("li");
}

function formatPercentage(value) {
  return (
    new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value) + " %"
  );
}

describe("CategoryDistribution", () => {
  it("renders an accessible section", () => {
    render(
      <CategoryDistribution
        clustering={createClusteringResult()}
      />
    );

    expect(
      screen.getByRole("region", {
        name: "Répartition des classes",
      })
    ).toBeInTheDocument();
  });

  it("renders an accessible category list", () => {
    render(
      <CategoryDistribution
        clustering={createClusteringResult()}
      />
    );

    expect(
      screen.getByRole("list", {
        name: "Détail des catégories de placement",
      })
    ).toBeInTheDocument();
  });

  describe.each(SCENARIOS)(
    "%s decomposition",
    (_name, factory) => {
      it("renders all six categories", () => {
        render(
          <CategoryDistribution clustering={factory()} />
        );

        expect(
          screen.getAllByRole("listitem")
        ).toHaveLength(6);
      });

      it.each(CATEGORY_ORDER)(
        "displays the correct count for %s",
        (category) => {
          const clustering = factory();

          const expected = clustering.placements.filter(
            (placement) => placement.category === category
          ).length;

          render(
            <CategoryDistribution clustering={clustering} />
          );

          expect(
            within(getCategoryRow(category)).getByText(
              formatNumber(expected),
              { exact: true }
            )
          ).toBeInTheDocument();
        }
      );

      it.each(CATEGORY_ORDER)(
        "displays the correct percentage for %s",
        (category) => {
          const clustering = factory();

          const distribution = getCategoryDistribution(
            clustering.placements
          );

          const item = distribution.find(
            (entry) => entry.category === category
          );

          render(
            <CategoryDistribution clustering={clustering} />
          );

          expect(
            within(getCategoryRow(category)).getByText(
              formatPercentage(item.percentage),
              { exact: true }
            )
          ).toBeInTheDocument();
        }
      );

      it("displays the correct total", () => {
        const clustering = factory();

        render(
          <CategoryDistribution clustering={clustering} />
        );

        const total = screen.getByText(
          "Total des classes"
        ).parentElement;

        expect(
          within(total).getByText(
            formatNumber(clustering.nodeCount)
          )
        ).toBeInTheDocument();
      });

      it("renders segments only for nonempty categories", () => {
        const clustering = factory();

        const expected = getCategoryDistribution(
          clustering.placements
        ).filter((item) => item.count > 0).length;

        const { container } = render(
          <CategoryDistribution clustering={clustering} />
        );

        expect(
          container.querySelectorAll(
            ".category-chart circle[stroke-dasharray]"
          )
        ).toHaveLength(expected);
      });
    }
  );

  describe("category presentation", () => {
    it.each(CATEGORY_ORDER)(
      "displays the description for %s",
      (category) => {
        render(
          <CategoryDistribution
            clustering={createClusteringResult()}
          />
        );

        expect(
          within(getCategoryRow(category)).getByText(
            getCategoryInfo(category).description
          )
        ).toBeInTheDocument();
      }
    );

    it.each(CATEGORY_ORDER)(
      "uses the configured color for %s",
      (category) => {
        render(
          <CategoryDistribution
            clustering={createClusteringResult()}
          />
        );

        const dot = getCategoryRow(category).querySelector(
          ".category-distribution-dot"
        );

        expect(dot).toHaveStyle({
          backgroundColor: getCategoryInfo(category).color,
        });
      }
    );

    it.each(CATEGORY_ORDER)(
      "uses the correct progress width for %s",
      (category) => {
        const clustering = createClusteringResult();

        const item = getCategoryDistribution(
          clustering.placements
        ).find((entry) => entry.category === category);

        render(
          <CategoryDistribution clustering={clustering} />
        );

        const fill = getCategoryRow(category).querySelector(
          ".category-distribution-fill"
        );

        expect(fill).toHaveStyle({
          width: `${item.percentage}%`,
        });
      }
    );
  });

  describe("SVG chart", () => {
    it("renders the neutral chart track", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createClusteringResult()}
        />
      );

      expect(
        container.querySelector(".category-chart-track")
      ).toBeInTheDocument();
    });

    it("renders the class count inside the chart", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createLargeClustering()}
        />
      );

      expect(
        container.querySelector(".category-chart-total")
      ).toHaveTextContent("41");
    });

    it("uses the correct segment lengths", () => {
      const clustering = createClusteringResult();

      const distribution = getCategoryDistribution(
        clustering.placements
      ).filter((item) => item.count > 0);

      const { container } = render(
        <CategoryDistribution clustering={clustering} />
      );

      const segments = container.querySelectorAll(
        ".category-chart circle[stroke-dasharray]"
      );

      distribution.forEach((item, index) => {
        const [length, remainder] = segments[index]
          .getAttribute("stroke-dasharray")
          .split(" ")
          .map(Number);

        expect(length).toBeCloseTo(
          (item.count / clustering.nodeCount) * CIRCUMFERENCE,
          8
        );

        expect(length + remainder).toBeCloseTo(
          CIRCUMFERENCE,
          8
        );
      });
    });

    it("positions the segments consecutively", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createClusteringResult()}
        />
      );

      const segments = container.querySelectorAll(
        ".category-chart circle[stroke-dasharray]"
      );

      let offset = 0;

      segments.forEach((segment) => {
        expect(
          Number(segment.getAttribute("stroke-dashoffset"))
        ).toBeCloseTo(-offset, 8);

        offset += Number(
          segment.getAttribute("stroke-dasharray").split(" ")[0]
        );
      });

      expect(offset).toBeCloseTo(CIRCUMFERENCE, 8);
    });

    it("uses the category colors for chart segments", () => {
      const clustering = createClusteringResult();

      const distribution = getCategoryDistribution(
        clustering.placements
      ).filter((item) => item.count > 0);

      const { container } = render(
        <CategoryDistribution clustering={clustering} />
      );

      const segments = container.querySelectorAll(
        ".category-chart circle[stroke-dasharray]"
      );

      distribution.forEach((item, index) => {
        expect(segments[index]).toHaveAttribute(
          "stroke",
          item.color
        );
      });
    });

    it("hides the decorative chart from assistive technology", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createClusteringResult()}
        />
      );

      const chart = container.querySelector(".category-chart");

      expect(chart).toHaveAttribute("aria-hidden", "true");
      expect(chart).toHaveAttribute("focusable", "false");
    });

    it("renders no segments for an empty project", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createEmptyClustering()}
        />
      );

      expect(
        container.querySelectorAll(".category-chart circle")
      ).toHaveLength(1);
    });

    it("renders a complete ring for one category", () => {
      const clustering = createClusteringResult();

      const placements = clustering.placements.filter(
        (placement) => placement.category === "CLUSTER_CORE"
      );

      const singleCategory = {
        ...clustering,
        placements,
        nodeCount: placements.length,
        clusters: clustering.clusters.map((cluster) => ({
          ...cluster,
          satellites: [],
        })),
        sharedClasses: [],
        orphanClasses: [],
        transversalClasses: [],
        entryPoints: [],
      };

      const { container } = render(
        <CategoryDistribution clustering={singleCategory} />
      );

      const segments = container.querySelectorAll(
        ".category-chart circle[stroke-dasharray]"
      );

      expect(segments).toHaveLength(1);

      const [length, remainder] = segments[0]
        .getAttribute("stroke-dasharray")
        .split(" ")
        .map(Number);

      expect(length).toBeCloseTo(CIRCUMFERENCE, 8);
      expect(remainder).toBeCloseTo(0, 8);
    });
  });

  describe("assignment notice", () => {
    it("displays the empty project notice", () => {
      render(
        <CategoryDistribution
          clustering={createEmptyClustering()}
        />
      );

      expect(screen.getByRole("status")).toHaveTextContent(
        "Aucune classe à répartir dans ce projet."
      );
    });

    it("displays the reference assignment percentage", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createLargeClustering()}
        />
      );

      expect(
        container.querySelector(".category-distribution-notice")
      ).toHaveTextContent(
        "33 sur 41 classes sont directement affectées aux clusters métier, soit 80,5 %."
      );
    });

    it("displays zero assignment without CORE classes", () => {
      const { container } = render(
        <CategoryDistribution
          clustering={createNoCoreClustering()}
        />
      );

      expect(
        container.querySelector(".category-distribution-notice")
      ).toHaveTextContent("0,0 %");
    });

    it("displays the actual assignment count", () => {
      const clustering = createClusteringResult();
      const summary = getClusteringSummary(clustering);

      const { container } = render(
        <CategoryDistribution clustering={clustering} />
      );

      expect(
        container.querySelector(".category-distribution-notice")
      ).toHaveTextContent(
        `${summary.assignedCount} sur ${summary.nodeCount}`
      );
    });

    it("does not display an empty notice for a normal project", () => {
      render(
        <CategoryDistribution
          clustering={createClusteringResult()}
        />
      );

      expect(
        screen.queryByText(
          "Aucune classe à répartir dans ce projet."
        )
      ).not.toBeInTheDocument();
    });
  });

  it("updates the distribution when clustering changes", () => {
    const { rerender, container } = render(
      <CategoryDistribution
        clustering={createClusteringResult()}
      />
    );

    rerender(
      <CategoryDistribution
        clustering={createLargeClustering()}
      />
    );

    expect(
      container.querySelector(".category-chart-total")
    ).toHaveTextContent("41");
  });

  it("does not mutate the clustering response", () => {
    const clustering = createClusteringResult();
    const original = structuredClone(clustering);

    render(
      <CategoryDistribution clustering={clustering} />
    );

    expect(clustering).toEqual(original);
  });
});
