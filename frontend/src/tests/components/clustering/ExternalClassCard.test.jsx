
import { describe, it, expect } from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import ExternalClassCard from "../../../components/clustering/ExternalClassCard";

import {
  createClusteringResult,
  createLargeClustering,
} from "../../fixtures/clusteringFixtures";

import {
  getCategoryInfo,
  getClusterColor,
} from "../../../utils/clusteringUtils";

import {
  getClassTypeInfo,
} from "../../../utils/analysisUtils";

const EXTERNAL_CATEGORIES = [
  "SHARED",
  "TRANSVERSAL",
  "ORPHAN",
  "ENTRY_POINT",
];

function getPlacement(category) {
  return createClusteringResult().placements.find(
    (placement) =>
      placement.category === category
  );
}

function renderCard(
  placement = getPlacement("SHARED"),
  clusters = createClusteringResult().clusters
) {
  return {
    ...render(
      <ExternalClassCard
        placement={placement}
        clusters={clusters}
      />
    ),
    placement,
    clusters,
  };
}

describe("ExternalClassCard — structure", () => {
  it.each(EXTERNAL_CATEGORIES)(
    "affiche une carte accessible pour %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByRole("article", {
          name: placement.id,
        })
      ).toBeInTheDocument();
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "affiche le nom simple pour %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByRole("heading", {
          name: placement.label,
        })
      ).toBeInTheDocument();
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "affiche le nom qualifié pour %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByText(placement.id)
      ).toBeInTheDocument();
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "affiche la catégorie %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByText(
          getCategoryInfo(category).label,
          { exact: true }
        )
      ).toBeInTheDocument();
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "affiche le type de classe pour %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByText(
          getClassTypeInfo(placement.type).label,
          { exact: true }
        )
      ).toBeInTheDocument();
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "affiche la justification pour %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      expect(
        screen.getByText(
          "Justification du placement"
        )
      ).toBeInTheDocument();

      expect(
        screen.getByText(placement.reason)
      ).toBeInTheDocument();
    }
  );
});

describe("ExternalClassCard — couleurs", () => {
  it.each(EXTERNAL_CATEGORIES)(
    "applique la couleur de %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      const card = screen.getByRole("article");

      expect(
        card.style.getPropertyValue(
          "--external-class-color"
        )
      ).toBe(
        getCategoryInfo(category).color
      );
    }
  );

  it.each(EXTERNAL_CATEGORIES)(
    "applique le fond de %s",
    (category) => {
      const placement = getPlacement(category);

      renderCard(placement);

      const card = screen.getByRole("article");

      expect(
        card.style.getPropertyValue(
          "--external-class-background"
        )
      ).toBe(
        getCategoryInfo(category).background
      );
    }
  );
});

describe("ExternalClassCard — classes partagées", () => {
  it("affiche la section des clusters associés", () => {
    renderCard();

    expect(
      screen.getByRole("heading", {
        name: "Clusters associés",
      })
    ).toBeInTheDocument();
  });

  it("affiche une liste accessible", () => {
    renderCard();

    expect(
      screen.getByRole("list", {
        name: "Clusters associés",
      })
    ).toBeInTheDocument();
  });

  it("affiche tous les clusters associés", () => {
    const { placement } = renderCard();

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    expect(
      within(list).getAllByRole("listitem")
    ).toHaveLength(
      placement.sharedWith.length
    );
  });

  it("affiche les identifiants des clusters", () => {
    const { placement } = renderCard();

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    for (const clusterId of placement.sharedWith) {
      expect(
        within(list).getByText(clusterId)
      ).toBeInTheDocument();
    }
  });

  it("affiche les noms des clusters associés", () => {
    const { placement, clusters } = renderCard();

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    for (const clusterId of placement.sharedWith) {
      const cluster = clusters.find(
        (item) => item.id === clusterId
      );

      expect(
        within(list).getByText(
          cluster.suggestedName
        )
      ).toBeInTheDocument();
    }
  });

  it("applique les couleurs des clusters associés", () => {
    const { placement } = renderCard();

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    const items = within(list).getAllByRole(
      "listitem"
    );

    items.forEach((item, index) => {
      const color = getClusterColor(
        placement.sharedWith[index]
      );

      expect(item).toHaveStyle({
        color: color.color,
        backgroundColor: color.background,
      });
    });
  });

  it("gère un cluster associé inconnu", () => {
    const placement = {
      ...getPlacement("SHARED"),
      sharedWith: ["C999"],
    };

    renderCard(placement);

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    expect(
      within(list).getByText("C999")
    ).toBeInTheDocument();

    expect(
      within(list).getAllByRole("listitem")
    ).toHaveLength(1);
  });

  it("gère une liste de clusters vide", () => {
    renderCard(getPlacement("SHARED"), []);

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    expect(
      within(list).getAllByRole("listitem")
    ).toHaveLength(
      getPlacement("SHARED").sharedWith.length
    );
  });

  it("gère la propriété clusters non fournie", () => {
    const placement = getPlacement("SHARED");

    render(
      <ExternalClassCard placement={placement} />
    );

    expect(
      screen.getByRole("list", {
        name: "Clusters associés",
      })
    ).toBeInTheDocument();
  });

  it("gère une classe sans association", () => {
    renderCard({
      ...getPlacement("SHARED"),
      sharedWith: [],
    });

    expect(
      screen.getByText("Aucun cluster associé.")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("list")
    ).not.toBeInTheDocument();
  });

  it.each([null, undefined])(
    "gère sharedWith égal à %s",
    (sharedWith) => {
      renderCard({
        ...getPlacement("SHARED"),
        sharedWith,
      });

      expect(
        screen.getByText(
          "Aucun cluster associé."
        )
      ).toBeInTheDocument();
    }
  );

  it("ne répète pas un nom identique à son identifiant", () => {
    const placement = {
      ...getPlacement("SHARED"),
      sharedWith: ["C1"],
    };

    renderCard(placement, [
      {
        id: "C1",
        suggestedName: "C1",
      },
    ]);

    const list = screen.getByRole("list", {
      name: "Clusters associés",
    });

    expect(
      within(list).getAllByText("C1")
    ).toHaveLength(1);
  });

  it.each([
    "TRANSVERSAL",
    "ORPHAN",
    "ENTRY_POINT",
  ])(
    "ne montre pas les associations pour %s",
    (category) => {
      renderCard(getPlacement(category));

      expect(
        screen.queryByRole("heading", {
          name: "Clusters associés",
        })
      ).not.toBeInTheDocument();
    }
  );
});

describe("ExternalClassCard — notes spécifiques", () => {
  const notes = [
    [
      "TRANSVERSAL",
      "Classe technique non affectée à un cluster métier.",
    ],
    [
      "ORPHAN",
      "Classe nécessitant une analyse complémentaire de son placement.",
    ],
    [
      "ENTRY_POINT",
      "Point d'entrée de l'application monolithique.",
    ],
  ];

  it.each(notes)(
    "affiche la note spécifique pour %s",
    (category, message) => {
      renderCard(getPlacement(category));

      expect(
        screen.getByText(message)
      ).toBeInTheDocument();
    }
  );

  it.each(notes)(
    "n'affiche pas la note %s pour une classe partagée",
    (category, message) => {
      expect(
        EXTERNAL_CATEGORIES
      ).toContain(category);

      renderCard(getPlacement("SHARED"));

      expect(
        screen.queryByText(message)
      ).not.toBeInTheDocument();
    }
  );

  it.each(notes)(
    "n'affiche qu'une note pour %s",
    (category, message) => {
      const { container } = renderCard(
        getPlacement(category)
      );

      const elements = container.querySelectorAll(
        ".external-class-note"
      );

      expect(elements).toHaveLength(1);

      expect(elements[0]).toHaveTextContent(
        message
      );
    }
  );
});

describe("ExternalClassCard — valeurs de secours", () => {
  it.each(["", null, undefined])(
    "utilise le nom simple lorsque label vaut %s",
    (label) => {
      const placement = {
        ...getPlacement("SHARED"),
        id: "com.example.CustomDTO",
        label,
      };

      renderCard(placement);

      expect(
        screen.getByRole("heading", {
          name: "CustomDTO",
        })
      ).toBeInTheDocument();
    }
  );

  it.each(["", null, undefined])(
    "gère une justification égale à %s",
    (reason) => {
      renderCard({
        ...getPlacement("SHARED"),
        reason,
      });

      expect(
        screen.getByText(
          "Aucune justification disponible."
        )
      ).toBeInTheDocument();
    }
  );

  it("gère un type de classe inconnu", () => {
    const placement = {
      ...getPlacement("SHARED"),
      type: "CUSTOM_TYPE",
    };

    renderCard(placement);

    expect(
      screen.getByText(
        getClassTypeInfo("CUSTOM_TYPE").label
      )
    ).toBeInTheDocument();
  });

  it("gère une catégorie inconnue", () => {
    const placement = {
      ...getPlacement("SHARED"),
      category: "CUSTOM_CATEGORY",
    };

    renderCard(placement);

    expect(
      screen.getByText(
        getCategoryInfo("CUSTOM_CATEGORY").label
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("list")
    ).not.toBeInTheDocument();
  });

  it("gère un nom de classe très long", () => {
    const longName = "LongClassName".repeat(30);

    renderCard({
      ...getPlacement("SHARED"),
      id: `com.example.${longName}`,
      label: longName,
    });

    expect(
      screen.getByRole("heading", {
        name: longName,
      })
    ).toBeInTheDocument();
  });

  it("gère une justification très longue", () => {
    const reason = "Justification détaillée. ".repeat(50);

    renderCard({
      ...getPlacement("SHARED"),
      reason,
    });

    expect(
      screen.getByText(reason.trim())
    ).toBeInTheDocument();
  });
});

describe("ExternalClassCard — actualisation", () => {
  it("actualise la classe affichée", () => {
    const { rerender, clusters } = renderCard();

    const updated = getPlacement("TRANSVERSAL");

    rerender(
      <ExternalClassCard
        placement={updated}
        clusters={clusters}
      />
    );

    expect(
      screen.getByRole("article", {
        name: updated.id,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("list")
    ).not.toBeInTheDocument();
  });

  it("actualise la justification", () => {
    const {
      rerender,
      placement,
      clusters,
    } = renderCard();

    rerender(
      <ExternalClassCard
        placement={{
          ...placement,
          reason: "Nouvelle justification",
        }}
        clusters={clusters}
      />
    );

    expect(
      screen.getByText("Nouvelle justification")
    ).toBeInTheDocument();
  });

  it("actualise le nom du cluster associé", () => {
    const {
      rerender,
      placement,
      clusters,
    } = renderCard();

    const clusterId = placement.sharedWith[0];

    const updatedClusters = clusters.map(
      (cluster) =>
        cluster.id === clusterId
          ? {
              ...cluster,
              suggestedName: "Nouveau cluster",
            }
          : cluster
    );

    rerender(
      <ExternalClassCard
        placement={placement}
        clusters={updatedClusters}
      />
    );

    expect(
      screen.getByText("Nouveau cluster")
    ).toBeInTheDocument();
  });
});

describe("ExternalClassCard — robustesse", () => {
  it.each(EXTERNAL_CATEGORIES)(
    "ne modifie pas la classe reçue pour %s",
    (category) => {
      const placement = getPlacement(category);

      const snapshot = JSON.stringify(placement);

      renderCard(placement);

      expect(
        JSON.stringify(placement)
      ).toBe(snapshot);
    }
  );

  it("ne modifie pas les clusters reçus", () => {
    const clustering = createClusteringResult();

    const snapshot = JSON.stringify(
      clustering.clusters
    );

    renderCard(
      clustering.sharedClasses[0],
      clustering.clusters
    );

    expect(
      JSON.stringify(clustering.clusters)
    ).toBe(snapshot);
  });

  it.each(EXTERNAL_CATEGORIES)(
    "masque les icônes décoratives pour %s",
    (category) => {
      const { container } = renderCard(
        getPlacement(category)
      );

      const icons = container.querySelectorAll("svg");

      expect(icons.length).toBeGreaterThan(0);

      for (const icon of icons) {
        expect(icon).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      }
    }
  );

  it("affiche toutes les classes externes du grand scénario", () => {
    const clustering = createLargeClustering();

    const placements = [
      ...clustering.sharedClasses,
      ...clustering.transversalClasses,
      ...clustering.orphanClasses,
      ...clustering.entryPoints,
    ];

    render(
      <>
        {placements.map((placement) => (
          <ExternalClassCard
            key={placement.id}
            placement={placement}
            clusters={clustering.clusters}
          />
        ))}
      </>
    );

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(placements.length);

    for (const placement of placements) {
      expect(
        screen.getByRole("article", {
          name: placement.id,
        })
      ).toBeInTheDocument();
    }
  });
});
