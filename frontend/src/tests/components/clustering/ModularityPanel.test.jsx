
import { describe, expect, it } from "vitest";
import { render as renderView, fireEvent, screen, within } from "@testing-library/react";

import ModularityPanel from "../../../components/clustering/ModularityPanel";

import {
  createClusteringResult,
  createEmptyClustering,
  createNoCoreClustering,
  createSingleClusterClustering,
  createLargeClustering,
  createRefinedClustering,
} from "../../fixtures/clusteringFixtures";

import {
  formatModularity,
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

// Opening the details preserves all previous numeric and edge-case assertions.
function render(ui) {
  const result = renderView(ui);
  fireEvent.click(screen.getByRole("button", { name: "Détails de modularité et raffinement" }));
  return result;
}

function renderModularity(overrides = {}) {
  const clustering = createClusteringResult(overrides);

  return render(
    <ModularityPanel clustering={clustering} />
  );
}

function getVariation() {
  return screen.getByLabelText("Variation de modularité");
}

describe("ModularityPanel", () => {
  it("renders an accessible modularity section", () => {
    renderModularity();

    expect(
      screen.getByRole("region", {
        name: "Modularité de la décomposition",
      })
    ).toBeInTheDocument();
  });

  it("shows the final modularity and keeps the initial value in collapsed details", () => {
    renderView(<ModularityPanel clustering={createClusteringResult()} />);
    const toggle = screen.getByRole("button", { name: "Détails de modularité et raffinement" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("article", { name: "Modularité finale" })).toBeVisible();
    expect(screen.queryByRole("article", { name: "Modularité Louvain" })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("article", { name: "Modularité Louvain" })).toBeVisible();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("article", { name: "Modularité Louvain" })).not.toBeInTheDocument();
  });

  it("renders both modularity cards after opening the details", () => {
    renderModularity();

    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  describe.each(SCENARIOS)(
    "%s decomposition",
    (_name, factory) => {
      it("displays the initial modularity", () => {
        const clustering = factory();

        render(
          <ModularityPanel clustering={clustering} />
        );

        const card = screen.getByRole("article", {
          name: "Modularité Louvain",
        });

        expect(
          within(card).getByText(
            formatModularity(clustering.modularityLouvain)
          )
        ).toBeInTheDocument();
      });

      it("displays the final modularity", () => {
        const clustering = factory();

        render(
          <ModularityPanel clustering={clustering} />
        );

        const card = screen.getByRole("article", {
          name: "Modularité finale",
        });

        expect(
          within(card).getByText(
            formatModularity(clustering.modularityFinal)
          )
        ).toBeInTheDocument();
      });
    }
  );

  describe("modularity variation", () => {
    it("displays a positive variation", () => {
      renderModularity({
        modularityLouvain: 0.4,
        modularityFinal: 0.5,
      });

      expect(getVariation()).toHaveClass(
        "modularity-variation--positive"
      );

      expect(
        within(getVariation()).getByText("+0,1000")
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          "La modularité a augmenté après raffinement."
        )
      ).toBeInTheDocument();
    });

    it("displays a negative variation", () => {
      renderModularity({
        modularityLouvain: 0.5,
        modularityFinal: 0.4,
      });

      expect(getVariation()).toHaveClass(
        "modularity-variation--negative"
      );

      expect(
        within(getVariation()).getByText("-0,1000")
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          "La modularité a diminué après raffinement."
        )
      ).toBeInTheDocument();
    });

    it("displays an unchanged modularity", () => {
      renderModularity({
        modularityLouvain: 0.44,
        modularityFinal: 0.44,
      });

      expect(getVariation()).toHaveClass(
        "modularity-variation--neutral"
      );

      expect(
        within(getVariation()).getByText("0,0000")
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          "Modularité inchangée après raffinement."
        )
      ).toBeInTheDocument();
    });

    it.each([1e-10, -1e-10, 1e-12, -1e-12])(
      "treats numerical noise %s as neutral",
      (delta) => {
        renderModularity({
          modularityLouvain: 0.4,
          modularityFinal: 0.4 + delta,
        });

        expect(getVariation()).toHaveClass(
          "modularity-variation--neutral"
        );

        expect(
          within(getVariation()).getByText("0,0000")
        ).toBeInTheDocument();
      }
    );

    it("preserves negative modularity values", () => {
      renderModularity({
        modularityLouvain: -0.2,
        modularityFinal: -0.1,
      });

      expect(
        within(
          screen.getByRole("article", {
            name: "Modularité Louvain",
          })
        ).getByText("-0,2000")
      ).toBeInTheDocument();

      expect(
        within(
          screen.getByRole("article", {
            name: "Modularité finale",
          })
        ).getByText("-0,1000")
      ).toBeInTheDocument();
    });

    it("handles improvement from negative to positive", () => {
      renderModularity({
        modularityLouvain: -0.2,
        modularityFinal: 0.3,
      });

      expect(getVariation()).toHaveClass(
        "modularity-variation--positive"
      );

      expect(
        within(getVariation()).getByText("+0,5000")
      ).toBeInTheDocument();
    });

    it("handles a decrease from positive to negative", () => {
      renderModularity({
        modularityLouvain: 0.3,
        modularityFinal: -0.2,
      });

      expect(getVariation()).toHaveClass(
        "modularity-variation--negative"
      );

      expect(
        within(getVariation()).getByText("-0,5000")
      ).toBeInTheDocument();
    });
  });

  describe("parameters", () => {
    it.each([
      [0.5, "0,5"],
      [1, "1,0"],
      [1.25, "1,25"],
      [2, "2,0"],
      [10, "10,0"],
      [0.123456, "0,123456"],
    ])(
      "formats resolution %s",
      (resolution, expected) => {
        renderModularity({ resolution });

        const row = screen.getByText(
          "Résolution utilisée"
        ).parentElement;

        expect(
          within(row).getByText(expected)
        ).toBeInTheDocument();
      }
    );

    it("displays zero refinement decisions", () => {
      renderModularity();

      const row = screen.getByText(
        "Décisions de raffinement"
      ).parentElement;

      expect(
        within(row).getByText("0")
      ).toBeInTheDocument();
    });

    it("displays the actual refinement count", () => {
      const clustering = createRefinedClustering();

      render(
        <ModularityPanel clustering={clustering} />
      );

      const row = screen.getByText(
        "Décisions de raffinement"
      ).parentElement;

      expect(
        within(row).getByText(
          formatNumber(clustering.refinementDecisions.length)
        )
      ).toBeInTheDocument();
    });
  });

  describe("empty and non-business decompositions", () => {
    it.each([
      ["empty", createEmptyClustering],
      ["without CORE", createNoCoreClustering],
    ])(
      "displays an explanatory notice for %s",
      (_name, factory) => {
        render(
          <ModularityPanel clustering={factory()} />
        );

        expect(
          screen.getByRole("status")
        ).toHaveTextContent("Aucune classe métier détectée");
      }
    );

    it("does not display the notice for a normal project", () => {
      renderModularity();

      expect(
        screen.queryByText("Aucune classe métier détectée")
      ).not.toBeInTheDocument();
    });
  });

  it("displays the interpretation guidance", () => {
    renderModularity();

    expect(
      screen.getByText(
        "Comment interpréter la modularité ?"
      )
    ).toBeInTheDocument();
  });

  it("does not present modularity as migration success", () => {
    renderModularity();

    expect(
      screen.getByText(
        /ne représente ni un pourcentage de réussite/
      )
    ).toBeInTheDocument();
  });

  it("explains that a decrease is not necessarily a failure", () => {
    renderModularity();

    expect(
      screen.getByText(
        /Une diminution après raffinement ne constitue pas nécessairement un échec/
      )
    ).toBeInTheDocument();
  });

  it("updates when modularity changes", () => {
    const { rerender } = renderModularity({
      modularityLouvain: 0.4,
      modularityFinal: 0.5,
    });

    expect(getVariation()).toHaveClass(
      "modularity-variation--positive"
    );

    rerender(
      <ModularityPanel
        clustering={createClusteringResult({
          modularityLouvain: 0.5,
          modularityFinal: 0.4,
        })}
      />
    );

    expect(getVariation()).toHaveClass(
      "modularity-variation--negative"
    );
  });

  it("hides decorative icons", () => {
    const { container } = renderModularity();

    const icons = container.querySelectorAll("svg");

    expect(icons.length).toBeGreaterThan(0);

    icons.forEach((icon) => {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("does not mutate the response", () => {
    const clustering = createRefinedClustering();
    const original = structuredClone(clustering);

    render(
      <ModularityPanel clustering={clustering} />
    );

    expect(clustering).toEqual(original);
  });
});
