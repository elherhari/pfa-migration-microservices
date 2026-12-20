import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

import cytoscape from "cytoscape";
import fcose from "cytoscape-fcose";

cytoscape.use(fcose);

const LAYOUT_OPTIONS = {
  name: "fcose",
  quality: "default",
  randomize: true,
  animate: false,
  fit: true,
  padding: 45,
  nodeDimensionsIncludeLabels: true,
  nodeRepulsion: 9000,
  idealEdgeLength: 120,
};

const GRAPH_STYLE = [
  {
    selector: ".java-class",
    style: {
      label: "data(label)",
      "background-color": "data(color)",
      color: "#1e293b",
      "font-size": 11,
      "text-valign": "bottom",
      "text-margin-y": 8,
      width: 36,
      height: 36,
      "border-width": 2,
      "border-color": "#ffffff",
    },
  },
  {
    selector: ".cluster",
    style: {
      label: "data(label)",
      "background-color": "data(color)",
      "background-opacity": 0.07,
      "border-color": "data(color)",
      "border-width": 2,
      "border-style": "dashed",
      "text-valign": "top",
      "text-halign": "center",
      "font-size": 15,
      "font-weight": "bold",
      color: "data(color)",
      padding: 32,
      shape: "roundrectangle",
    },
  },
  {
    selector: "edge",
    style: {
      width: 1.5,
      "line-color": "#94a3b8",
      "target-arrow-color": "#94a3b8",
      "target-arrow-shape": "triangle",
      "curve-style": "bezier",
      "arrow-scale": 0.85,
      opacity: 0.75,
    },
  },
  {
    selector: ".external-edge",
    style: {
      "line-color": "#dc2626",
      "target-arrow-color": "#dc2626",
      "line-style": "dashed",
      width: 2,
    },
  },
  {
    selector: ".outside-edge",
    style: {
      "line-color": "#0891b2",
      "target-arrow-color": "#0891b2",
      "line-style": "dotted",
    },
  },
  {
    selector: ".cyclic-node",
    style: {
      "border-color": "#f59e0b",
      "border-width": 4,
    },
  },
  {
    selector: ".isolated-node",
    style: {
      "border-style": "dashed",
      "border-color": "#475569",
    },
  },
  {
    selector: ".java-class.graph-selected",
    style: {
      "border-width": 5,
      "border-color": "#0f172a",
    },
  },
  {
    selector: ".cluster.graph-selected",
    style: {
      "border-width": 4,
      "background-opacity": 0.15,
    },
  },
  {
    selector: "edge.graph-selected",
    style: {
      width: 4,
      opacity: 1,
      "line-color": "#0f172a",
      "target-arrow-color": "#0f172a",
    },
  },
  {
    selector: ".filtered-out",
    style: {
      display: "none",
    },
  },
];

function fitGraph(cy) {
  if (!cy) {
    return;
  }

  const visible = cy.elements(":visible");

  if (visible.length > 0) {
    cy.fit(visible, 40);
  }
}

function zoomGraph(cy, factor) {
  if (!cy) {
    return;
  }

  const level = Math.max(
    cy.minZoom(),
    Math.min(cy.maxZoom(), cy.zoom() * factor)
  );

  cy.zoom({
    level,
    renderedPosition: {
      x: cy.width() / 2,
      y: cy.height() / 2,
    },
  });
}

const GraphCanvas = forwardRef(function GraphCanvas(
  {
    elements,
    visibleIds,
    selectedId,
    onSelect,
  },
  ref
) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);

  useImperativeHandle(ref, () => ({
    fit() {
      fitGraph(cyRef.current);
    },

    zoomIn() {
      zoomGraph(cyRef.current, 1.25);
    },

    zoomOut() {
      zoomGraph(cyRef.current, 0.8);
    },

    reorganize() {
      const cy = cyRef.current;

      if (!cy) {
        return;
      }

      const visible = cy.elements(":visible");

      if (visible.length > 0) {
        visible.layout(LAYOUT_OPTIONS).run();
      }
    },
  }), []);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const cy = cytoscape({
      container,
      elements,
      style: GRAPH_STYLE,
      layout: LAYOUT_OPTIONS,
      minZoom: 0.1,
      maxZoom: 3,
      boxSelectionEnabled: false,
      autounselectify: true,
    });

    cyRef.current = cy;

    const handleSelection = (event) => {
      onSelect(event.target.id());
    };

    cy.on("tap", "node", handleSelection);
    cy.on("tap", "edge", handleSelection);

    cy.on("tap", (event) => {
      if (event.target === cy) {
        onSelect(null);
      }
    });

    const resize = () => cy.resize();

    let observer;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(container);
    } else {
      window.addEventListener("resize", resize);
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      cy.destroy();
      cyRef.current = null;
    };
  }, [elements, onSelect]);

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy) {
      return;
    }

    cy.batch(() => {
      cy.elements().forEach((element) => {
        element.toggleClass(
          "filtered-out",
          !visibleIds.has(element.id())
        );
      });
    });
  }, [elements, visibleIds]);

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy) {
      return;
    }

    cy.elements().removeClass("graph-selected");

    if (selectedId) {
      cy.getElementById(selectedId)
        .addClass("graph-selected");
    }
  }, [elements, selectedId]);

  return (
    <div
      ref={containerRef}
      className="ms-graph-canvas"
      role="img"
      aria-label="Graphe interactif des classes et des dépendances"
    />
  );
});

export default GraphCanvas;