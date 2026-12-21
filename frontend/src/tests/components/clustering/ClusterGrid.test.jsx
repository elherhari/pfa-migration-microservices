
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import ClusterGrid from "../../../components/clustering/ClusterGrid";

import {
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createLargeClustering,
  createRefinedClustering,
} from "../../fixtures/clusteringFixtures";

const SCENARIOS = [
  ["standard", createClusteringResult],
  ["empty", createEmptyClustering],
  ["without CORE", createNoCoreClustering],
  ["single cluster", createSingleClusterClustering],
  ["large", createLargeClustering],
  ["refined", createRefinedClustering],
];

function renderGrid({
  clustering = createClusteringResult(),
  selectedClusterId = null,
  onSelectCluster = vi.fn(),
} = {}) {
  const props = {
    clustering,
    selectedClusterId,
    onSelectCluster,
  };

  const result = render(<ClusterGrid {...props} />);

  return {
    ...result,
    clustering,
    props,
    onSelectCluster,
    grid: screen.getByRole("region", {
      name: "Clusters proposés",
    }),
  };
}

function getClusterCard(cluster) {
  return screen.getByRole("article", {
    name: `${cluster.id} — ${cluster.suggestedName}`,
  });
}

function SelectionHarness({ clustering }) {
  const [selectedClusterId, setSelectedClusterId] =
    useState(null);

  return (
    <ClusterGrid
      clustering={clustering}
      selectedClusterId={selectedClusterId}
      onSelectCluster={setSelectedClusterId}
    />
  );
}

describe("ClusterGrid", () => {
  describe("header and accessibility", () => {
    it("renders an accessible section", () => {
      const { grid } = renderGrid();

      expect(grid).toBeInTheDocument();
    });

    it("renders the section title", () => {
      const { grid } = renderGrid();

      expect(
        within(grid).getByRole("heading", {
          name: "Microservices candidats",
          level: 2,
        })
      ).toBeInTheDocument();
    });

    it("renders the exploration subtitle", () => {
      renderGrid();

      expect(
        screen.getByText(
          "Explorez les clusters proposés par la décomposition automatique."
        )
      ).toBeInTheDocument();
    });

    it("displays the candidate interpretation notice", () => {
      renderGrid();

      expect(
        screen.getByText(
          /Leur pertinence doit être évaluée avant toute migration effective/
        )
      ).toBeInTheDocument();
    });

    it("hides decorative icons", () => {
      const { grid } = renderGrid();

      const icons = grid.querySelectorAll("svg");

      expect(icons.length).toBeGreaterThan(0);

      icons.forEach((icon) => {
        expect(icon).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      });
    });
  });

  describe.each(SCENARIOS)(
    "%s decomposition",
    (_name, factory) => {
      it("renders the correct number of cluster cards", () => {
        const clustering = factory();

        renderGrid({ clustering });

        expect(
          screen.queryAllByRole("article")
        ).toHaveLength(clustering.clusters.length);
      });

      it("displays the correct cluster count label", () => {
        const clustering = factory();

        const { grid } = renderGrid({ clustering });

        const count = clustering.clusters.length;

        expect(
          within(grid).getByText(
            `${count} ${count === 1 ? "cluster" : "clusters"}`,
            { exact: true }
          )
        ).toBeInTheDocument();
      });

      it("preserves the cluster order", () => {
        const clustering = factory();

        renderGrid({ clustering });

        const cards = screen.queryAllByRole("article");

        clustering.clusters.forEach((cluster, index) => {
          expect(cards[index]).toHaveAccessibleName(
            `${cluster.id} — ${cluster.suggestedName}`
          );
        });
      });

      it("renders all suggested cluster names", () => {
        const clustering = factory();

        renderGrid({ clustering });

        clustering.clusters.forEach((cluster) => {
          expect(
            within(
              getClusterCard(cluster)
            ).getByRole("heading", {
              name: cluster.suggestedName,
              level: 3,
            })
          ).toBeInTheDocument();
        });
      });

      it("renders one exploration button per cluster", () => {
        const clustering = factory();

        renderGrid({ clustering });

        expect(
          screen.queryAllByRole("button")
        ).toHaveLength(clustering.clusters.length);
      });

      it("does not select any cluster by default", () => {
        const clustering = factory();

        const { container } = renderGrid({
          clustering,
        });

        expect(
          container.querySelectorAll(
            ".cluster-card--selected"
          )
        ).toHaveLength(0);
      });

      it("does not mutate the response", () => {
        const clustering = factory();

        const original = structuredClone(clustering);

        renderGrid({ clustering });

        expect(clustering).toEqual(original);
      });
    }
  );

  describe("empty states", () => {
    it.each([
      ["empty", createEmptyClustering],
      ["without CORE", createNoCoreClustering],
    ])(
      "displays the empty state for %s",
      (_name, factory) => {
        renderGrid({
          clustering: factory(),
        });

        expect(
          screen.getByRole("status")
        ).toHaveTextContent("Aucun cluster proposé");

        expect(
          screen.queryAllByRole("article")
        ).toHaveLength(0);
      }
    );

    it("displays the empty state guidance", () => {
      renderGrid({
        clustering: createEmptyClustering(),
      });

      expect(
        screen.getByText(
          /Aucune communauté métier n'a été identifiée/
        )
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          /Consultez la répartition des classes/
        )
      ).toBeInTheDocument();
    });

    it("does not display the empty state for a normal project", () => {
      renderGrid();

      expect(
        screen.queryByRole("status")
      ).not.toBeInTheDocument();
    });

    it("does not render the information notice when empty", () => {
      const { container } = renderGrid({
        clustering: createEmptyClustering(),
      });

      expect(
        container.querySelector(
          ".cluster-grid-information"
        )
      ).not.toBeInTheDocument();
    });

    it("does not render a grid when no cluster exists", () => {
      const { container } = renderGrid({
        clustering: createEmptyClustering(),
      });

      expect(
        container.querySelector(".cluster-grid")
      ).not.toBeInTheDocument();
    });

    it("renders the grid for a normal project", () => {
      const { container } = renderGrid();

      expect(
        container.querySelector(".cluster-grid")
      ).toBeInTheDocument();
    });
  });

  describe("controlled selection", () => {
    it.each(["C1", "C2", "C3", "C4"])(
      "selects only cluster %s",
      (selectedClusterId) => {
        const clustering = createLargeClustering();

        renderGrid({
          clustering,
          selectedClusterId,
        });

        clustering.clusters.forEach((cluster) => {
          const card = getClusterCard(cluster);

          const button = within(card).getByRole(
            "button"
          );

          expect(button).toHaveAttribute(
            "aria-pressed",
            String(cluster.id === selectedClusterId)
          );

          if (cluster.id === selectedClusterId) {
            expect(card).toHaveClass(
              "cluster-card--selected"
            );
          } else {
            expect(card).not.toHaveClass(
              "cluster-card--selected"
            );
          }
        });
      }
    );

    it("handles an unknown selected cluster ID", () => {
      const { container } = renderGrid({
        selectedClusterId: "C999",
      });

      expect(
        container.querySelectorAll(
          ".cluster-card--selected"
        )
      ).toHaveLength(0);
    });

    it("defaults to no selection when omitted", () => {
      const clustering = createClusteringResult();

      render(
        <ClusterGrid
          clustering={clustering}
          onSelectCluster={vi.fn()}
        />
      );

      screen.getAllByRole("button").forEach((button) => {
        expect(button).toHaveAttribute(
          "aria-pressed",
          "false"
        );
      });
    });

    it.each([0, 1, 2, 3])(
      "forwards the selection of cluster index %s",
      async (index) => {
        const user = userEvent.setup();

        const {
          clustering,
          onSelectCluster,
        } = renderGrid({
          clustering: createLargeClustering(),
        });

        const cluster = clustering.clusters[index];

        await user.click(
          within(
            getClusterCard(cluster)
          ).getByRole("button")
        );

        expect(
          onSelectCluster
        ).toHaveBeenCalledTimes(1);

        expect(
          onSelectCluster
        ).toHaveBeenCalledWith(cluster.id);
      }
    );

    it("does not select a cluster automatically", () => {
      const { onSelectCluster } = renderGrid();

      expect(
        onSelectCluster
      ).not.toHaveBeenCalled();
    });

    it("updates selection when the selected ID changes", () => {
      const {
        props,
        clustering,
        rerender,
      } = renderGrid({
        selectedClusterId: "C1",
      });

      rerender(
        <ClusterGrid
          {...props}
          selectedClusterId="C2"
        />
      );

      expect(
        getClusterCard(clustering.clusters[0])
      ).not.toHaveClass("cluster-card--selected");

      expect(
        getClusterCard(clustering.clusters[1])
      ).toHaveClass("cluster-card--selected");
    });

    it("clears selection when selected ID becomes null", () => {
      const {
        props,
        container,
        rerender,
      } = renderGrid({
        selectedClusterId: "C1",
      });

      rerender(
        <ClusterGrid
          {...props}
          selectedClusterId={null}
        />
      );

      expect(
        container.querySelectorAll(
          ".cluster-card--selected"
        )
      ).toHaveLength(0);
    });
  });

  describe("interactive selection", () => {
    it("selects a cluster through parent state", async () => {
      const user = userEvent.setup();

      const clustering = createClusteringResult();

      render(
        <SelectionHarness clustering={clustering} />
      );

      const firstCard = getClusterCard(
        clustering.clusters[0]
      );

      await user.click(
        within(firstCard).getByRole("button")
      );

      expect(firstCard).toHaveClass(
        "cluster-card--selected"
      );
    });

    it("switches selection between clusters", async () => {
      const user = userEvent.setup();

      const clustering = createLargeClustering();

      render(
        <SelectionHarness clustering={clustering} />
      );

      const firstCard = getClusterCard(
        clustering.clusters[0]
      );

      const lastCard = getClusterCard(
        clustering.clusters[3]
      );

      await user.click(
        within(firstCard).getByRole("button")
      );

      expect(firstCard).toHaveClass(
        "cluster-card--selected"
      );

      await user.click(
        within(lastCard).getByRole("button")
      );

      expect(firstCard).not.toHaveClass(
        "cluster-card--selected"
      );

      expect(lastCard).toHaveClass(
        "cluster-card--selected"
      );
    });

    it("supports keyboard navigation between cards", async () => {
      const user = userEvent.setup();

      const clustering = createClusteringResult();

      render(
        <SelectionHarness clustering={clustering} />
      );

      const buttons = screen.getAllByRole("button");

      await user.tab();

      expect(buttons[0]).toHaveFocus();

      await user.tab();

      expect(buttons[1]).toHaveFocus();

      await user.keyboard("{Enter}");

      expect(buttons[1]).toHaveAttribute(
        "aria-pressed",
        "true"
      );

      expect(buttons[0]).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    });

    it("keeps exactly one selected card", async () => {
      const user = userEvent.setup();

      const clustering = createLargeClustering();

      const { container } = render(
        <SelectionHarness clustering={clustering} />
      );

      for (const cluster of clustering.clusters) {
        await user.click(
          within(
            getClusterCard(cluster)
          ).getByRole("button")
        );

        expect(
          container.querySelectorAll(
            ".cluster-card--selected"
          )
        ).toHaveLength(1);
      }
    });
  });

  describe("response updates", () => {
    it("updates from two to four clusters", () => {
      const { props, rerender } = renderGrid();

      rerender(
        <ClusterGrid
          {...props}
          clustering={createLargeClustering()}
        />
      );

      expect(
        screen.getAllByRole("article")
      ).toHaveLength(4);
    });

    it("updates from a normal response to an empty response", () => {
      const { props, rerender } = renderGrid();

      rerender(
        <ClusterGrid
          {...props}
          clustering={createEmptyClustering()}
        />
      );

      expect(
        screen.queryAllByRole("article")
      ).toHaveLength(0);

      expect(
        screen.getByRole("status")
      ).toBeInTheDocument();
    });

    it("updates from an empty response to a normal response", () => {
      const { props, rerender } = renderGrid({
        clustering: createEmptyClustering(),
      });

      rerender(
        <ClusterGrid
          {...props}
          clustering={createClusteringResult()}
        />
      );

      expect(
        screen.getAllByRole("article")
      ).toHaveLength(2);

      expect(
        screen.queryByRole("status")
      ).not.toBeInTheDocument();
    });

    it("handles removal of the selected cluster", () => {
      const {
        props,
        container,
        rerender,
      } = renderGrid({
        clustering: createLargeClustering(),
        selectedClusterId: "C4",
      });

      rerender(
        <ClusterGrid
          {...props}
          clustering={createClusteringResult()}
        />
      );

      expect(
        container.querySelectorAll(
          ".cluster-card--selected"
        )
      ).toHaveLength(0);
    });
  });
});
