
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ClusterCard from "../../../components/clustering/ClusterCard";

import {
  createClusteringResult,
  createLargeClustering,
  createSingleClusterClustering,
  createRefinedClustering,
} from "../../fixtures/clusteringFixtures";

import {
  getClusterColor,
  getClusterStatistics,
  getClusterDependencyStatistics,
  getSharedPlacementsForCluster,
  formatWeight,
} from "../../../utils/clusteringUtils";

import {
  formatNumber,
} from "../../../utils/analysisUtils";

function renderCard({
  clustering = createClusteringResult(),
  clusterIndex = 0,
  selected = false,
  onSelect = vi.fn(),
} = {}) {
  const cluster = clustering.clusters[clusterIndex];

  const props = {
    cluster,
    placements: clustering.placements,
    dependencies: clustering.clusterDependencies,
    selected,
    onSelect,
  };

  const result = render(<ClusterCard {...props} />);

  return {
    ...result,
    cluster,
    clustering,
    props,
    onSelect,
    card: screen.getByRole("article", {
      name: `${cluster.id} — ${cluster.suggestedName}`,
    }),
  };
}

function formatPercentage(value) {
  return `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)} %`;
}

const SCENARIOS = [
  ["standard C1", createClusteringResult, 0],
  ["standard C2", createClusteringResult, 1],
  ["large C1", createLargeClustering, 0],
  ["large C2", createLargeClustering, 1],
  ["large C3", createLargeClustering, 2],
  ["large C4", createLargeClustering, 3],
  ["single cluster", createSingleClusterClustering, 0],
  ["refined", createRefinedClustering, 0],
];

describe("ClusterCard", () => {
  describe("identity and accessibility", () => {
    it("renders an accessible article", () => {
      const { card } = renderCard();

      expect(card).toBeInTheDocument();
    });

    it("displays the cluster identifier", () => {
      const { card, cluster } = renderCard();

      expect(
        within(card).getByText(cluster.id, {
          exact: true,
        })
      ).toBeInTheDocument();
    });

    it("displays the suggested name", () => {
      const { card, cluster } = renderCard();

      expect(
        within(card).getByRole("heading", {
          name: cluster.suggestedName,
          level: 3,
        })
      ).toBeInTheDocument();
    });

    it("identifies the cluster as a candidate", () => {
      const { card } = renderCard();

      expect(
        within(card).getByText("Microservice candidat")
      ).toBeInTheDocument();
    });

    it("hides decorative icons", () => {
      const { card } = renderCard();

      const icons = card.querySelectorAll("svg");

      expect(icons.length).toBeGreaterThan(0);

      icons.forEach((icon) => {
        expect(icon).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      });
    });

    it("supports long suggested names", () => {
      const clustering = createClusteringResult();

      clustering.clusters[0].suggestedName =
        "GestionDesUtilisateursEtDesAutorisations";

      const { card } = renderCard({ clustering });

      expect(
        within(card).getByRole("heading", {
          name: "GestionDesUtilisateursEtDesAutorisations",
        })
      ).toBeInTheDocument();
    });
  });

  describe.each(SCENARIOS)(
    "%s cluster",
    (_name, factory, clusterIndex) => {
      function renderScenario() {
        return renderCard({
          clustering: factory(),
          clusterIndex,
        });
      }

      it("displays the assigned class count", () => {
        const { card, cluster } = renderScenario();

        const total = card.querySelector(
          ".cluster-card-total"
        );

        expect(
          within(total).getByText(
            formatNumber(
              cluster.coreClasses.length +
                cluster.satellites.length
            )
          )
        ).toBeInTheDocument();
      });

      it("displays the CORE class count", () => {
        const { card, cluster } = renderScenario();

        const indicator = within(card).getByLabelText(
          "Classes métier"
        );

        expect(
          within(indicator).getByText(
            formatNumber(cluster.coreClasses.length)
          )
        ).toBeInTheDocument();
      });

      it("displays the satellite count", () => {
        const { card, cluster } = renderScenario();

        const indicator = within(card).getByLabelText(
          "Classes satellites"
        );

        expect(
          within(indicator).getByText(
            formatNumber(cluster.satellites.length)
          )
        ).toBeInTheDocument();
      });

      it("displays the shared class count separately", () => {
        const {
          card,
          cluster,
          clustering,
        } = renderScenario();

        const expected =
          getSharedPlacementsForCluster(
            clustering.placements,
            cluster.id
          ).length;

        const indicator = within(card).getByLabelText(
          "Classes partagées"
        );

        expect(
          within(indicator).getByText(
            formatNumber(expected)
          )
        ).toBeInTheDocument();
      });

      it("displays the cyclic group count", () => {
        const { card, cluster } = renderScenario();

        const indicator = within(card).getByLabelText(
          "Groupes cycliques"
        );

        expect(
          within(indicator).getByText(
            formatNumber(cluster.cyclicGroups.length)
          )
        ).toBeInTheDocument();
      });

      it("displays the CORE percentage", () => {
        const { card, cluster } = renderScenario();

        const statistics = getClusterStatistics(cluster);

        expect(
          within(card).getByText(
            `Métier : ${formatPercentage(
              statistics.corePercentage
            )}`
          )
        ).toBeInTheDocument();
      });

      it("displays the satellite percentage", () => {
        const { card, cluster } = renderScenario();

        const statistics = getClusterStatistics(cluster);

        expect(
          within(card).getByText(
            `Satellites : ${formatPercentage(
              statistics.satellitePercentage
            )}`
          )
        ).toBeInTheDocument();
      });

      it("uses the correct CORE bar width", () => {
        const { card, cluster } = renderScenario();

        const statistics = getClusterStatistics(cluster);

        expect(
          card.querySelector(
            ".cluster-card-composition-core"
          )
        ).toHaveStyle({
          width: `${statistics.corePercentage}%`,
        });
      });

      it("uses the correct satellite bar width", () => {
        const { card, cluster } = renderScenario();

        const statistics = getClusterStatistics(cluster);

        expect(
          card.querySelector(
            ".cluster-card-composition-satellite"
          )
        ).toHaveStyle({
          width: `${statistics.satellitePercentage}%`,
        });
      });

      it("displays incoming dependency statistics", () => {
        const {
          card,
          cluster,
          clustering,
        } = renderScenario();

        const statistics =
          getClusterDependencyStatistics(
            clustering.clusterDependencies,
            cluster.id
          );

        const row = within(card)
          .getByText("Entrantes")
          .closest(".cluster-card-dependency");

        expect(
          within(row).getByText(
            formatNumber(statistics.incomingCount)
          )
        ).toBeInTheDocument();

        expect(
          within(row).getByText(
            `Poids : ${formatWeight(
              statistics.incomingWeight
            )}`
          )
        ).toBeInTheDocument();
      });

      it("displays outgoing dependency statistics", () => {
        const {
          card,
          cluster,
          clustering,
        } = renderScenario();

        const statistics =
          getClusterDependencyStatistics(
            clustering.clusterDependencies,
            cluster.id
          );

        const row = within(card)
          .getByText("Sortantes")
          .closest(".cluster-card-dependency");

        expect(
          within(row).getByText(
            formatNumber(statistics.outgoingCount)
          )
        ).toBeInTheDocument();

        expect(
          within(row).getByText(
            `Poids : ${formatWeight(
              statistics.outgoingWeight
            )}`
          )
        ).toBeInTheDocument();
      });

      it("uses the configured cluster colors", () => {
        const { card, cluster } = renderScenario();

        const color = getClusterColor(cluster.id);

        expect(
          card.style.getPropertyValue("--cluster-color")
        ).toBe(color.color);

        expect(
          card.style.getPropertyValue(
            "--cluster-background"
          )
        ).toBe(color.background);
      });

      it("displays four secondary indicators", () => {
        const { card } = renderScenario();

        expect(
          card.querySelectorAll(
            ".cluster-card-indicator"
          )
        ).toHaveLength(4);
      });
    }
  );

  describe("reference decomposition", () => {
    it.each([
      [0, 10, 10, 0],
      [1, 8, 7, 1],
      [2, 10, 8, 2],
      [3, 5, 4, 1],
    ])(
      "displays reference counts for cluster index %s",
      (clusterIndex, total, core, satellites) => {
        const { card } = renderCard({
          clustering: createLargeClustering(),
          clusterIndex,
        });

        expect(
          within(
            card.querySelector(".cluster-card-total")
          ).getByText(String(total))
        ).toBeInTheDocument();

        expect(
          within(
            within(card).getByLabelText("Classes métier")
          ).getByText(String(core))
        ).toBeInTheDocument();

        expect(
          within(
            within(card).getByLabelText(
              "Classes satellites"
            )
          ).getByText(String(satellites))
        ).toBeInTheDocument();
      }
    );

    it("displays zero outgoing dependencies for C4", () => {
      const { card } = renderCard({
        clustering: createLargeClustering(),
        clusterIndex: 3,
      });

      const row = within(card)
        .getByText("Sortantes")
        .closest(".cluster-card-dependency");

      expect(
        within(row).getByText("0")
      ).toBeInTheDocument();

      expect(
        within(row).getByText("Poids : 0")
      ).toBeInTheDocument();
    });
  });

  describe("cyclic group notice", () => {
    it("does not display a notice without cycles", () => {
      const { card } = renderCard();

      expect(
        card.querySelector(".cluster-card-cycle-notice")
      ).not.toBeInTheDocument();
    });

    it("displays the singular cycle notice", () => {
      const { card } = renderCard({
        clusterIndex: 1,
      });

      expect(
        within(card).getByText(
          "Un groupe cyclique conservé"
        )
      ).toBeInTheDocument();
    });

    it("displays the plural cycle notice", () => {
      const clustering = createLargeClustering();

      const core = clustering.clusters[0].coreClasses;

      clustering.clusters[0].cyclicGroups = [
        core.slice(0, 2),
        core.slice(2, 4),
      ];

      const { card } = renderCard({ clustering });

      expect(
        within(card).getByText(
          "2 groupes cycliques conservés"
        )
      ).toBeInTheDocument();
    });
  });

  describe("selection", () => {
    it("renders an unselected card by default", () => {
      const { card } = renderCard();

      expect(card).not.toHaveClass(
        "cluster-card--selected"
      );

      expect(
        within(card).getByRole("button")
      ).toHaveAttribute("aria-pressed", "false");
    });

    it("renders a selected card", () => {
      const { card } = renderCard({
        selected: true,
      });

      expect(card).toHaveClass(
        "cluster-card--selected"
      );

      expect(
        within(card).getByRole("button")
      ).toHaveAttribute("aria-pressed", "true");
    });

    it("displays the exploration label", () => {
      const { card } = renderCard();

      expect(
        within(card).getByText("Explorer le cluster")
      ).toBeInTheDocument();
    });

    it("displays the selected label", () => {
      const { card } = renderCard({
        selected: true,
      });

      expect(
        within(card).getByText("Cluster sélectionné")
      ).toBeInTheDocument();
    });

    it("provides an accessible button name", () => {
      const { card, cluster } = renderCard();

      expect(
        within(card).getByRole("button", {
          name: `Explorer ${cluster.id} — ${cluster.suggestedName}`,
        })
      ).toBeInTheDocument();
    });

    it("calls onSelect with the correct cluster ID", async () => {
      const user = userEvent.setup();

      const {
        card,
        cluster,
        onSelect,
      } = renderCard();

      await user.click(
        within(card).getByRole("button")
      );

      expect(onSelect).toHaveBeenCalledTimes(1);

      expect(onSelect).toHaveBeenCalledWith(
        cluster.id
      );
    });

    it("supports selecting an already selected cluster", async () => {
      const user = userEvent.setup();

      const {
        card,
        cluster,
        onSelect,
      } = renderCard({
        selected: true,
      });

      await user.click(
        within(card).getByRole("button")
      );

      expect(onSelect).toHaveBeenCalledTimes(1);

      expect(onSelect).toHaveBeenCalledWith(
        cluster.id
      );
    });

    it("supports keyboard selection with Enter", async () => {
      const user = userEvent.setup();

      const {
        card,
        cluster,
        onSelect,
      } = renderCard();

      await user.tab();

      expect(
        within(card).getByRole("button")
      ).toHaveFocus();

      await user.keyboard("{Enter}");

      expect(onSelect).toHaveBeenCalledWith(
        cluster.id
      );
    });

    it("supports keyboard selection with Space", async () => {
      const user = userEvent.setup();

      const { cluster, onSelect } = renderCard();

      await user.tab();
      await user.keyboard(" ");

      expect(onSelect).toHaveBeenCalledWith(
        cluster.id
      );
    });

    it("updates selection when props change", () => {
      const {
        card,
        props,
        rerender,
      } = renderCard();

      rerender(
        <ClusterCard
          {...props}
          selected={true}
        />
      );

      expect(card).toHaveClass(
        "cluster-card--selected"
      );

      expect(
        within(card).getByRole("button")
      ).toHaveAttribute("aria-pressed", "true");

      rerender(
        <ClusterCard
          {...props}
          selected={false}
        />
      );

      expect(card).not.toHaveClass(
        "cluster-card--selected"
      );
    });

    it("does not call onSelect during rendering", () => {
      const { onSelect } = renderCard();

      expect(onSelect).not.toHaveBeenCalled();
    });

    it("defaults to an unselected state when omitted", () => {
      const clustering = createClusteringResult();

      render(
        <ClusterCard
          cluster={clustering.clusters[0]}
          placements={clustering.placements}
          dependencies={clustering.clusterDependencies}
          onSelect={vi.fn()}
        />
      );

      expect(
        screen.getByRole("button")
      ).toHaveAttribute("aria-pressed", "false");
    });
  });

  it("does not mutate the clustering response", () => {
    const clustering = createLargeClustering();

    const original = structuredClone(clustering);

    renderCard({ clustering });

    expect(clustering).toEqual(original);
  });
});
