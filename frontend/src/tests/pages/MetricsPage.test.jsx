import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { getMetrics } from "../../services/projectService";
import MetricsPage from "../../pages/MetricsPage";
import { createMetricsResult } from "../fixtures/metricsFixtures";

vi.mock("../../services/projectService", () => ({ getMetrics: vi.fn() }));

function show(projectId) {
  return render(<MemoryRouter initialEntries={[`/projects/${projectId}/metrics`]}><Routes>
    <Route path="/projects/:projectId/metrics" element={<MetricsPage />} />
  </Routes></MemoryRouter>);
}

describe("MetricsPage", () => {
  const data = createMetricsResult();
  beforeEach(() => {
    vi.resetAllMocks();
    getMetrics.mockResolvedValue(data);
  });
  it("affiche le tableau de bord complet", async () => {
    show(data.projectId);
    const summary = await screen.findByRole("region", { name: "Résumé de l'évaluation" });
    expect(within(summary).getByText(/43,78/)).toBeInTheDocument();
    expect(screen.getByText(data.projectId)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Évaluation par microservice candidat" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Couplage entre classes métier" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Dépendances entre groupes" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Cohérence fonctionnelle" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Classes ponts" })).toBeInTheDocument();
    expect(screen.getByText("Partition technique")).toBeInTheDocument();
    expect(screen.getByText("Partitions aléatoires")).toBeInTheDocument();
    expect(screen.getByText("Monolithe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour au graphe" })).toHaveAttribute("href", `/projects/${data.projectId}/graph`);
  });
  it("refuse un identifiant invalide", () => {
    show("invalid");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(getMetrics).not.toHaveBeenCalled();
  });
  it("affiche le chargement", () => {
    getMetrics.mockReturnValue(new Promise(() => {}));
    show(data.projectId);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actualiser" })).toBeDisabled();
  });
  it("réessaie après l'erreur et actualise", async () => {
    getMetrics.mockRejectedValueOnce(new Error("Indisponible"));
    const user = userEvent.setup();
    show(data.projectId);
    expect(await screen.findByRole("alert")).toHaveTextContent("Indisponible");
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    await screen.findByRole("region", { name: "Résumé de l'évaluation" });
    await user.click(screen.getByRole("button", { name: "Actualiser" }));
    await screen.findByRole("region", { name: "Résumé de l'évaluation" });
    expect(getMetrics).toHaveBeenCalledTimes(3);
  });
  it("gère une partition vide et non applicable", async () => {
    const empty = createMetricsResult({ clusters: [], clusterCount: 0, coreClassCount: 0, warnings: [], baselines: [] });
    empty.score.total = null;
    empty.score.degenerate = true;
    empty.score.criteria[0].applicable = false;
    empty.score.criteria[0].value = null;
    empty.clusterGraph.links = [];
    empty.clusterGraph.cyclicGroups = [];
    empty.coherence.warnings = [];
    empty.coherence.lowSample = false;
    empty.coherence.couples = [];
    empty.bridges.bridges = [];
    getMetrics.mockResolvedValueOnce(empty);
    show(empty.projectId);
    expect(await screen.findByText("Aucun cluster à évaluer")).toBeInTheDocument();
    expect(screen.getAllByText("N/A").length).toBeGreaterThan(0);
    expect(screen.getByText("Aucun avertissement signalé.")).toBeInTheDocument();
  });
});
