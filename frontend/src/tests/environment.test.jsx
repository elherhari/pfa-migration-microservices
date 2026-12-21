import { useState } from "react";

import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

function TestCounter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Compteur : {count}</p>

      <button
        type="button"
        onClick={() => setCount((value) => value + 1)}
      >
        Incrémenter
      </button>
    </div>
  );
}

describe("Environnement de tests MicroShift", () => {
  it("exécute correctement une assertion Vitest", () => {
    expect(2 + 3).toBe(5);
  });

  it("dispose d'un environnement DOM", () => {
    const element = document.createElement("div");

    element.textContent = "MicroShift";

    expect(element).toHaveTextContent("MicroShift");
  });

  it("affiche correctement un composant React", () => {
    render(<TestCounter />);

    expect(
      screen.getByText("Compteur : 0")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Incrémenter",
      })
    ).toBeEnabled();
  });

  it("simule une interaction utilisateur", async () => {
    const user = userEvent.setup();

    render(<TestCounter />);

    const button = screen.getByRole("button", {
      name: "Incrémenter",
    });

    await user.click(button);

    expect(
      screen.getByText("Compteur : 1")
    ).toBeInTheDocument();

    await user.click(button);

    expect(
      screen.getByText("Compteur : 2")
    ).toBeInTheDocument();
  });

  it("dispose d'un localStorage fonctionnel", () => {
    localStorage.setItem("microshift:test", "active");

    expect(
      localStorage.getItem("microshift:test")
    ).toBe("active");

    localStorage.removeItem("microshift:test");

    expect(
      localStorage.getItem("microshift:test")
    ).toBeNull();
  });

  it("permet de simuler une fonction asynchrone", async () => {
    const mockApi = vi.fn().mockResolvedValue({
      status: "UP",
    });

    const result = await mockApi();

    expect(result).toEqual({
      status: "UP",
    });

    expect(mockApi).toHaveBeenCalledTimes(1);
  });
});