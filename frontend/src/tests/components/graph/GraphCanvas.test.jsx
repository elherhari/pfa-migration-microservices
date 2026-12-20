import { createRef } from "react";

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from "vitest";

import {
  render,
  screen,
  act,
} from "@testing-library/react";

import GraphCanvas from "../../../components/graph/GraphCanvas";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  register: vi.fn(),
}));

vi.mock("cytoscape", () => {
  mocks.create.use = mocks.register;

  return {
    default: mocks.create,
  };
});

vi.mock("cytoscape-fcose", () => ({
  default: () => {},
}));

describe("GraphCanvas", () => {
  let cy;
  let props;
  let ref;
  let first;
  let second;
  let visible;
  let collection;
  let run;

  const observe = vi.fn();
  const disconnect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    first = {
      id: () => "A",
      toggleClass: vi.fn(),
    };

    second = {
      id: () => "B",
      toggleClass: vi.fn(),
    };

    run = vi.fn();

    visible = {
      length: 2,
      layout: vi.fn(() => ({ run })),
    };

    collection = {
      forEach: (callback) =>
        [first, second].forEach(callback),

      removeClass: vi.fn(),
    };

    cy = {
      on: vi.fn(),
      batch: vi.fn(callback => callback()),
      elements: vi.fn(
        selector => selector === ":visible"
          ? visible
          : collection
      ),
      getElementById: vi.fn(
        () => ({ addClass: vi.fn() })
      ),
      fit: vi.fn(),
      zoom: vi.fn(() => 1),
      minZoom: vi.fn(() => 0.1),
      maxZoom: vi.fn(() => 3),
      width: vi.fn(() => 800),
      height: vi.fn(() => 600),
      resize: vi.fn(),
      destroy: vi.fn(),
    };

    mocks.create.mockReturnValue(cy);

    vi.stubGlobal("ResizeObserver", class {
      observe = observe;
      disconnect = disconnect;
    });

    ref = createRef();

    props = {
      elements: [
        { data: { id: "A" } },
        { data: { id: "B" } },
      ],
      visibleIds: new Set(["A", "B"]),
      selectedId: null,
      onSelect: vi.fn(),
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("initialise Cytoscape", () => {
    render(<GraphCanvas ref={ref} {...props} />);

    expect(screen.getByRole("img")).toBeInTheDocument();

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        elements: props.elements,
        layout: expect.objectContaining({
          name: "fcose",
        }),
      })
    );
  });

  it("reconnaît les éléments visibles", () => {
    render(
      <GraphCanvas
        {...props}
        visibleIds={new Set(["A"])}
      />
    );

    expect(first.toggleClass).toHaveBeenCalledWith(
      "filtered-out", false
    );

    expect(second.toggleClass).toHaveBeenCalledWith(
      "filtered-out", true
    );
  });

  it("actualise les filtres sans recréer Cytoscape", () => {
    const { rerender } = render(
      <GraphCanvas {...props} />
    );

    rerender(
      <GraphCanvas
        {...props}
        visibleIds={new Set(["B"])}
      />
    );

    expect(mocks.create).toHaveBeenCalledTimes(1);

    expect(first.toggleClass).toHaveBeenLastCalledWith(
      "filtered-out", true
    );

    expect(second.toggleClass).toHaveBeenLastCalledWith(
      "filtered-out", false
    );
  });

  it.each(["node", "edge"])
    ("sélectionne un élément %s", selector => {

      render(<GraphCanvas {...props} />);

      const handler = cy.on.mock.calls.find(
        call => call[1] === selector
      )[2];

      act(() => {
        handler({
          target: { id: () => "A" },
        });
      });

      expect(props.onSelect).toHaveBeenCalledWith("A");
    });

  it("désélectionne au clic sur le fond", () => {
    render(<GraphCanvas {...props} />);

    const handler = cy.on.mock.calls.find(
      call => call.length === 2
    )[1];

    act(() => {
      handler({ target: cy });
    });

    expect(props.onSelect).toHaveBeenCalledWith(null);
  });

  it("met en évidence la sélection", () => {
    render(
      <GraphCanvas
        {...props}
        selectedId="A"
      />
    );

    expect(collection.removeClass).toHaveBeenCalledWith(
      "graph-selected"
    );

    expect(cy.getElementById).toHaveBeenCalledWith("A");
  });

  it("recentre le graphe", () => {
    render(<GraphCanvas ref={ref} {...props} />);

    act(() => ref.current.fit());

    expect(cy.fit).toHaveBeenCalledWith(visible, 40);
  });

  it("agrandit le graphe", () => {
    render(<GraphCanvas ref={ref} {...props} />);

    act(() => ref.current.zoomIn());

    expect(cy.zoom).toHaveBeenLastCalledWith({
      level: 1.25,
      renderedPosition: { x: 400, y: 300 },
    });
  });

  it("réduit le graphe", () => {
    render(<GraphCanvas ref={ref} {...props} />);

    act(() => ref.current.zoomOut());

    expect(cy.zoom).toHaveBeenLastCalledWith({
      level: 0.8,
      renderedPosition: { x: 400, y: 300 },
    });
  });

  it("réorganise les éléments visibles", () => {
    render(<GraphCanvas ref={ref} {...props} />);

    act(() => ref.current.reorganize());

    expect(visible.layout).toHaveBeenCalledWith(
      expect.objectContaining({ name: "fcose" })
    );

    expect(run).toHaveBeenCalledTimes(1);
  });

  it("ignore les actions de disposition sans élément visible", () => {
    visible.length = 0;

    render(<GraphCanvas ref={ref} {...props} />);

    act(() => {
      ref.current.fit();
      ref.current.reorganize();
    });

    expect(cy.fit).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it("nettoie les ressources au démontage", () => {
    const { unmount } = render(
      <GraphCanvas {...props} />
    );

    expect(observe).toHaveBeenCalledTimes(1);

    unmount();

    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(cy.destroy).toHaveBeenCalledTimes(1);
  });
});