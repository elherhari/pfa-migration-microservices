
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import ClusteringWarnings from "../../../components/clustering/ClusteringWarnings";

import {
  createClusteringResult,
  createEmptyClustering,
} from "../../fixtures/clusteringFixtures";

function renderPanel(warnings = []) {
  const clustering = {
    ...createClusteringResult(),
    warnings,
  };

  return {
    ...render(
      <ClusteringWarnings clustering={clustering} />
    ),
    clustering,
  };
}

describe("ClusteringWarnings — structure", () => {
  it("affiche une section accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("region", {
        name: "Avertissements de la décomposition",
      })
    ).toBeInTheDocument();
  });

  it("affiche le titre", () => {
    renderPanel();

    expect(
      screen.getByRole("heading", {
        name: "Avertissements de la décomposition",
      })
    ).toBeInTheDocument();
  });

  it("affiche zéro avertissement", () => {
    renderPanel();

    expect(
      screen.getByText("0 avertissements")
    ).toBeInTheDocument();
  });

  it("affiche un état vide accessible", () => {
    renderPanel();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Aucun avertissement signalé"
    );
  });

  it("masque la liste sans avertissement", () => {
    renderPanel();

    expect(
      screen.queryByRole("list")
    ).not.toBeInTheDocument();
  });

  it("affiche la limite d'interprétation", () => {
    renderPanel();

    expect(
      screen.getByText(
        /ne garantit pas que la décomposition est optimale/i
      )
    ).toBeInTheDocument();
  });
});

describe("ClusteringWarnings — avertissements", () => {
  it("affiche un avertissement", () => {
    renderPanel(["Cycle transversal détecté."]);

    expect(
      screen.getByText("1 avertissement")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Cycle transversal détecté.")
    ).toBeInTheDocument();
  });

  it.each([1, 2, 5, 10])(
    "affiche %i avertissements",
    (count) => {
      const warnings = Array.from(
        { length: count },
        (_, index) => `Message ${index + 1}`
      );

      renderPanel(warnings);

      const list = screen.getByRole("list", {
        name: "Liste des avertissements",
      });

      expect(
        within(list).getAllByRole("listitem")
      ).toHaveLength(count);

      for (const warning of warnings) {
        expect(
          within(list).getByText(warning)
        ).toBeInTheDocument();
      }
    }
  );

  it("préserve l'ordre des avertissements", () => {
    const warnings = [
      "Premier message",
      "Deuxième message",
      "Troisième message",
    ];

    renderPanel(warnings);

    screen.getAllByRole("listitem").forEach(
      (item, index) => {
        expect(item).toHaveTextContent(
          warnings[index]
        );
      }
    );
  });

  it("affiche les titres numérotés", () => {
    renderPanel(["Message A", "Message B"]);

    expect(
      screen.getByRole("heading", {
        name: "Avertissement 1",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Avertissement 2",
      })
    ).toBeInTheDocument();
  });

  it("gère les avertissements identiques", () => {
    renderPanel(["Même message", "Même message"]);

    expect(
      screen.getAllByText("Même message")
    ).toHaveLength(2);
  });

  it("gère un avertissement long", () => {
    const message = "Avertissement détaillé. ".repeat(100);

    renderPanel([message]);

    expect(
      screen.getByText(message.trim())
    ).toBeInTheDocument();
  });

  it("masque l'état vide avec des avertissements", () => {
    renderPanel(["Message"]);

    expect(
      screen.queryByRole("status")
    ).not.toBeInTheDocument();
  });

  it("affiche le texte HTML sans l'exécuter", () => {
    const message = "<script>alert('test')</script>";

    const { container } = renderPanel([message]);

    expect(
      screen.getByText(message)
    ).toBeInTheDocument();

    expect(
      container.querySelector("script")
    ).not.toBeInTheDocument();
  });
});

describe("ClusteringWarnings — actualisation", () => {
  it("actualise une liste initialement vide", () => {
    const { rerender, clustering } = renderPanel();

    rerender(
      <ClusteringWarnings
        clustering={{
          ...clustering,
          warnings: ["Nouvel avertissement"],
        }}
      />
    );

    expect(
      screen.getByText("Nouvel avertissement")
    ).toBeInTheDocument();
  });

  it("revient à l'état vide", () => {
    const { rerender } = renderPanel(["Message"]);

    rerender(
      <ClusteringWarnings
        clustering={createEmptyClustering()}
      />
    );

    expect(
      screen.getByRole("status")
    ).toBeInTheDocument();
  });

  it("ne modifie pas les avertissements", () => {
    const warnings = ["Message A", "Message B"];

    const snapshot = JSON.stringify(warnings);

    renderPanel(warnings);

    expect(JSON.stringify(warnings)).toBe(snapshot);
  });

  it.each([[], ["Message"]])(
    "masque les icônes décoratives",
    (warning) => {
      const warnings = warning
        ? [warning]
        : [];

      const { container } = renderPanel(warnings);

      for (const icon of container.querySelectorAll("svg")) {
        expect(icon).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      }
    }
  );
});
