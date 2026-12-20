import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import { StrictMode } from "react";

const { createRootMock, renderMock } = vi.hoisted(() => ({
  createRootMock: vi.fn(),
  renderMock: vi.fn(),
}));

vi.mock("react-dom/client", () => ({
  createRoot: createRootMock,
}));

vi.mock("../App.jsx", () => ({
  default: function MockApp() {
    return <div>MicroShift</div>;
  },
}));

import App from "../App.jsx";

afterEach(() => {
  document.getElementById("root")?.remove();
});

describe("main - démarrage de MicroShift", () => {
  it("initialise React dans le conteneur root avec StrictMode et App", async () => {
    const container = document.createElement("div");

    container.id = "root";

    document.body.appendChild(container);

    createRootMock.mockReturnValue({
      render: renderMock,
    });

    await import("../main.jsx");

    expect(createRootMock).toHaveBeenCalledTimes(1);

    expect(createRootMock).toHaveBeenCalledWith(
      container
    );

    expect(renderMock).toHaveBeenCalledTimes(1);

    const renderedElement =
      renderMock.mock.calls[0][0];

    expect(renderedElement.type).toBe(StrictMode);

    expect(renderedElement.props.children.type)
      .toBe(App);
  });
});