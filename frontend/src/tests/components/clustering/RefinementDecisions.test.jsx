
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import RefinementDecisions from "../../../components/clustering/RefinementDecisions";

import {
  createClusteringResult,
  createEmptyClustering,
} from "../../fixtures/clusteringFixtures";

function createDecision(overrides = {}) {
  return {
    cluster: "C1",
    action: "MERGE",
    target: "C2",
    cohesion: 0.4,
    dominance: 0.75,
    reason: "Fusion proposée par le raffinement.",
    ...overrides,
  };
}

function renderPanel(decisions = []) {
  const clustering = {
    ...createClusteringResult(),
    refinementDecisions: decisions,
  };

  return {
    ...render(
      <RefinementDecisions
        clustering={clustering}
      />
    ),
    clustering,
  };
}

function getCard(index = 1) {
  return screen.getByRole("article", {
    name: `Décision ${index}`,
  });
}

describe("RefinementDecisions — structure", () => {
  it("affiche une section accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("region", {
        name: "Décisions de raffinement",
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Décisions de raffinement",
      })
    ).toBeInTheDocument();
  });

  it("affiche zéro décision", () => {
    renderPanel();

    expect(
      screen.getByText("0 décisions")
    ).toBeInTheDocument();
  });

  it("affiche un état vide accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Aucune décision de raffinement"
    );
  });

  it("masque les cartes en l'absence de décision", () => {
    renderPanel();

    expect(
      screen.queryByRole("article")
    ).not.toBeInTheDocument();
  });

  it("affiche la notice sur les identifiants historiques", () => {
    renderPanel();

    expect(
      screen.getByText(
        /peuvent différer des identifiants/i
      )
    ).toBeInTheDocument();
  });
});

describe("RefinementDecisions — contenu", () => {
  it("affiche une décision", () => {
    renderPanel([createDecision()]);

    expect(getCard()).toBeInTheDocument();

    expect(
      screen.getByText("1 décision")
    ).toBeInTheDocument();
  });

  it("affiche l'action reçue", () => {
    renderPanel([createDecision()]);

    expect(
      within(getCard()).getByText("MERGE")
    ).toBeInTheDocument();
  });

  it("affiche le cluster concerné", () => {
    renderPanel([createDecision()]);

    expect(
      within(getCard()).getByText("C1")
    ).toBeInTheDocument();
  });

  it("affiche le cluster cible", () => {
    renderPanel([createDecision()]);

    expect(
      within(getCard()).getByText("C2")
    ).toBeInTheDocument();
  });

  it("affiche la cohésion du raffinement", () => {
    renderPanel([createDecision()]);

    expect(
      within(getCard()).getByText("40,0 %")
    ).toBeInTheDocument();
  });

  it("affiche la dominance", () => {
    renderPanel([createDecision()]);

    expect(
      within(getCard()).getByText("75,0 %")
    ).toBeInTheDocument();
  });

  it("affiche la justification", () => {
    const decision = createDecision();

    renderPanel([decision]);

    expect(
      within(getCard()).getByText(decision.reason)
    ).toBeInTheDocument();
  });

  it.each([1, 2, 5, 10])(
    "affiche %i décisions",
    (count) => {
      const decisions = Array.from(
        { length: count },
        (_, index) =>
          createDecision({
            reason: `Justification ${index + 1}`,
          })
      );

      renderPanel(decisions);

      expect(
        screen.getAllByRole("article")
      ).toHaveLength(count);

      decisions.forEach((decision, index) => {
        expect(
          within(getCard(index + 1)).getByText(
            decision.reason
          )
        ).toBeInTheDocument();
      });
    }
  );

  it("préserve les identifiants historiques", () => {
    renderPanel([
      createDecision({
        cluster: "Ancien-C99",
        target: "Ancien-C100",
      }),
    ]);

    expect(
      within(getCard()).getByText("Ancien-C99")
    ).toBeInTheDocument();

    expect(
      within(getCard()).getByText("Ancien-C100")
    ).toBeInTheDocument();
  });
});

describe("RefinementDecisions — cas limites", () => {
  it.each([null, undefined])(
    "gère une cible égale à %s",
    (target) => {
      renderPanel([
        createDecision({ target }),
      ]);

      expect(
        within(getCard()).getByText("Non applicable")
      ).toBeInTheDocument();
    }
  );

  it.each(["", null, undefined])(
    "gère une justification égale à %s",
    (reason) => {
      renderPanel([
        createDecision({ reason }),
      ]);

      expect(
        within(getCard()).getByText(
          "Aucune justification disponible."
        )
      ).toBeInTheDocument();
    }
  );

  it.each([
    [0, "0,0 %"],
    [0.5, "50,0 %"],
    [1, "100,0 %"],
    [0.12345, "12,3 %"],
  ])(
    "formate la cohésion %s",
    (cohesion, expected) => {
      renderPanel([
        createDecision({
          cohesion,
          dominance: 0.876,
        }),
      ]);

      expect(
        within(getCard()).getByText(expected)
      ).toBeInTheDocument();
    }
  );

  it.each([
    [0, "0,0 %"],
    [0.5, "50,0 %"],
    [1, "100,0 %"],
  ])(
    "formate la dominance %s",
    (dominance, expected) => {
      renderPanel([
        createDecision({
          cohesion: 0.345,
          dominance,
        }),
      ]);

      expect(
        within(getCard()).getByText(expected)
      ).toBeInTheDocument();
    }
  );

  it("préserve une action inconnue", () => {
    renderPanel([
      createDecision({
        action: "CUSTOM_ACTION",
      }),
    ]);

    expect(
      within(getCard()).getByText("CUSTOM_ACTION")
    ).toBeInTheDocument();
  });

  it("gère une justification longue", () => {
    const reason = "Justification détaillée. ".repeat(100);

    renderPanel([
      createDecision({ reason }),
    ]);

    expect(
      within(getCard()).getByText(reason.trim())
    ).toBeInTheDocument();
  });
});

describe("RefinementDecisions — actualisation", () => {
  it("actualise une liste initialement vide", () => {
    const { rerender, clustering } = renderPanel();

    rerender(
      <RefinementDecisions
        clustering={{
          ...clustering,
          refinementDecisions: [createDecision()],
        }}
      />
    );

    expect(getCard()).toBeInTheDocument();
  });

  it("revient à l'état vide", () => {
    const { rerender } = renderPanel([
      createDecision(),
    ]);

    rerender(
      <RefinementDecisions
        clustering={createEmptyClustering()}
      />
    );

    expect(
      screen.getByRole("status")
    ).toBeInTheDocument();
  });

  it("actualise les valeurs d'une décision", () => {
    const { rerender, clustering } = renderPanel([
      createDecision(),
    ]);

    rerender(
      <RefinementDecisions
        clustering={{
          ...clustering,
          refinementDecisions: [
            createDecision({
              action: "UPDATED",
              reason: "Nouvelle justification",
            }),
          ],
        }}
      />
    );

    expect(
      within(getCard()).getByText("UPDATED")
    ).toBeInTheDocument();

    expect(
      within(getCard()).getByText(
        "Nouvelle justification"
      )
    ).toBeInTheDocument();
  });

  it("ne modifie pas les données reçues", () => {
    const decisions = [
      createDecision(),
      createDecision({ target: null }),
    ];

    const snapshot = JSON.stringify(decisions);

    renderPanel(decisions);

    expect(
      JSON.stringify(decisions)
    ).toBe(snapshot);
  });

  it("masque les icônes décoratives avec des décisions", () => {
    const { container } = renderPanel([
      createDecision(),
    ]);

    for (const icon of container.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });

  it("masque les icônes décoratives sans décision", () => {
    const { container } = renderPanel();

    for (const icon of container.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute(
        "aria-hidden",
        "true"
      );
    }
  });
});
