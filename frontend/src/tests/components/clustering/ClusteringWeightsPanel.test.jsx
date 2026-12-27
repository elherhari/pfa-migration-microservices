
import { describe, it, expect } from "vitest";

import {
  render,
  fireEvent,
  screen,
  within,
} from "@testing-library/react";

import ClusteringWeightsPanel from "../../../components/clustering/ClusteringWeightsPanel";

import {
  createClusteringResult,
  createEmptyClustering,
  createLargeClustering,
} from "../../fixtures/clusteringFixtures";

import {
  getWeightDistribution,
  formatWeight,
} from "../../../utils/clusteringUtils";

function renderPanel(
  clustering = createClusteringResult()
) {
  return {
    ...render(
      <ClusteringWeightsPanel
        clustering={clustering}
      />
    ),
    clustering,
  };
}

function formatPercentage(value) {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

describe("ClusteringWeightsPanel — structure", () => {
  it("affiche une section accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("region", {
        name: "Répartition des poids",
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Répartition des poids",
      })
    ).toBeInTheDocument();
  });

  it("affiche le poids total", () => {
    const { container, clustering } = renderPanel();

    expect(
      container.querySelector(
        ".clustering-weights-total strong"
      )
    ).toHaveTextContent(
      formatWeight(clustering.weights.total)
    );
  });

  it("affiche trois cartes", () => {
    renderPanel();

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(3);
  });

  it("conserve la notice d'interprétation dans les détails", () => {
    renderPanel();
    const toggle = screen.getByRole("button", { name: "Comprendre les poids" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: "Interprétation des poids" })).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    expect(
      screen.getByRole("heading", {
        name: "Interprétation des poids",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /ne constituent pas directement les scores/i
      )
    ).toBeInTheDocument();
  });
});

describe("ClusteringWeightsPanel — distribution", () => {
  it.each(["intra", "inter", "outside"])(
    "affiche le poids %s",
    (key) => {
      const { clustering } = renderPanel();

      const item = getWeightDistribution(
        clustering.weights
      ).find((entry) => entry.key === key);

      const card = screen.getByRole("article", {
        name: item.label,
      });

      expect(
        card.querySelector(".clustering-weight-value")
      ).toHaveTextContent(
        formatWeight(clustering.weights[key])
      );
    }
  );

  it.each(["intra", "inter", "outside"])(
    "affiche le pourcentage %s",
    (key) => {
      const { clustering } = renderPanel();

      const item = getWeightDistribution(
        clustering.weights
      ).find((entry) => entry.key === key);

      const card = screen.getByRole("article", {
        name: item.label,
      });

      const expected =
        clustering.weights[key] /
        clustering.weights.total *
        100;

      expect(
        card.querySelector(
          ".clustering-weight-percentage"
        )
      ).toHaveTextContent(
        `${formatPercentage(expected)} %`
      );
    }
  );

  it.each(["intra", "inter", "outside"])(
    "applique la couleur de %s",
    (key) => {
      const { clustering } = renderPanel();

      const item = getWeightDistribution(
        clustering.weights
      ).find((entry) => entry.key === key);

      const card = screen.getByRole("article", {
        name: item.label,
      });

      expect(
        card.style.getPropertyValue("--weight-color")
      ).toBe(item.color);
    }
  );

  it("affiche les segments de la barre", () => {
    const { container } = renderPanel();

    expect(
      container.querySelectorAll(
        ".clustering-weights-segment"
      )
    ).toHaveLength(3);
  });

  it("utilise des largeurs proportionnelles", () => {
    const { container, clustering } = renderPanel();

    const segments = container.querySelectorAll(
      ".clustering-weights-segment"
    );

    const expected = getWeightDistribution(
      clustering.weights
    ).filter((item) => item.weight > 0);

    segments.forEach((segment, index) => {
      expect(
        parseFloat(segment.style.width)
      ).toBeCloseTo(expected[index].percentage);
    });
  });

  it("ne duplique pas les cartes dans une seconde légende", () => {
    const { container } = renderPanel();

    expect(
      container.querySelectorAll(
        ".clustering-weights-legend-item"
      )
    ).toHaveLength(0);
  });

  it("ne duplique pas la barre empilée avec des barres individuelles", () => {
    const { container } = renderPanel();

    expect(
      container.querySelectorAll(
        ".clustering-weight-progress-fill"
      )
    ).toHaveLength(0);
  });

  it("affiche la distribution de Gestion RDV simulée", () => {
    const clustering = {
      ...createLargeClustering(),
      weights: {
        intra: 254,
        inter: 83,
        outside: 71,
        total: 408,
      },
    };

    const { container } = renderPanel(clustering);

    const cards = screen.getAllByRole("article");

    expect(cards[0]).toHaveTextContent("254");
    expect(cards[0]).toHaveTextContent("62,3 %");

    expect(cards[1]).toHaveTextContent("83");
    expect(cards[1]).toHaveTextContent("20,3 %");

    expect(cards[2]).toHaveTextContent("71");
    expect(cards[2]).toHaveTextContent("17,4 %");

    expect(
      container.querySelector(
        ".clustering-weights-total strong"
      )
    ).toHaveTextContent("408");
  });
});

describe("ClusteringWeightsPanel — cas limites", () => {
  it("gère un poids total nul", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.getByRole("heading", {
        name: "Aucun poids à répartir",
      })
    ).toBeInTheDocument();
  });

  it("affiche N/A pour les proportions non définies", () => {
    renderPanel(createEmptyClustering());

    expect(
      screen.getAllByText("N/A")
    ).toHaveLength(3);
  });

  it("masque la barre globale sans poids", () => {
    const { container } = renderPanel(
      createEmptyClustering()
    );

    expect(
      container.querySelector(
        ".clustering-weights-bar"
      )
    ).not.toBeInTheDocument();
  });

  it.each(["intra", "inter", "outside"])(
    "gère 100 pour cent du poids en %s",
    (key) => {
      const weights = {
        intra: 0,
        inter: 0,
        outside: 0,
        total: 100,
        [key]: 100,
      };

      const { container } = renderPanel({
        ...createClusteringResult(),
        weights,
      });

      const item = getWeightDistribution(
        weights
      ).find((entry) => entry.key === key);

      const card = screen.getByRole("article", {
        name: item.label,
      });

      expect(
        within(card).getByText("100,0 %")
      ).toBeInTheDocument();

      expect(
        container.querySelectorAll(
          ".clustering-weights-segment"
        )
      ).toHaveLength(1);
    }
  );

  it("gère des poids décimaux", () => {
    const { container } = renderPanel({
      ...createClusteringResult(),
      weights: {
        intra: 1.5,
        inter: 0.5,
        outside: 0.5,
        total: 2.5,
      },
    });

    expect(
      container.querySelector(
        ".clustering-weights-total strong"
      )
    ).toHaveTextContent("2,5");
  });

  it("actualise les valeurs après changement des données", () => {
    const { rerender } = renderPanel();

    rerender(
      <ClusteringWeightsPanel
        clustering={createEmptyClustering()}
      />
    );

    expect(
      screen.getAllByText("N/A")
    ).toHaveLength(3);
  });

  it("ne modifie pas les poids reçus", () => {
    const clustering = createClusteringResult();

    const snapshot = JSON.stringify(clustering);

    renderPanel(clustering);

    expect(JSON.stringify(clustering)).toBe(snapshot);
  });

  it("masque les icônes décoratives", () => {
    const { container } = renderPanel();

    for (const icon of container.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });
});
