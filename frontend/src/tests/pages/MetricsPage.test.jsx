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
    expect(within(summary).getByText(/58,6\s*%/)).toBeVisible();
    expect(within(summary).getByText(/64\s*%/)).toBeVisible();
    expect(within(summary).getByText(/25\s*%/)).toBeVisible();
    expect(within(summary).getByText(/10\s*%/)).toBeVisible();
    expect(within(summary).getByText(/Échantillon faible/)).toBeVisible();
    expect(screen.queryByRole("region", { name: "Couplage entre classes métier" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Dépendances entre groupes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Cohérence fonctionnelle" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Couplage entre classes métier" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("region", { name: "Classes ponts" })).toBeInTheDocument();
    expect(screen.getByText("Partition technique")).toBeInTheDocument();
    expect(screen.getByText("Partitions aléatoires")).toBeInTheDocument();
    expect(screen.getByText("Monolithe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour au graphe" })).toHaveAttribute("href", `/projects/${data.projectId}/graph`);
    expect(screen.getByRole("link", { name: "Continuer vers l'aide à la décision" })).toHaveAttribute("href", `/projects/${data.projectId}/decision`);
    const comparison = screen.getByRole("region", { name: "Comparaison avec les partitions de référence" });
    expect(within(comparison).getByText("23,32")).toBeVisible();
    expect(within(comparison).getByText("11,9")).toBeVisible();
    expect(within(comparison).getByText("N/A")).toBeVisible();
  });
  it.each([
    ["Couplage entre classes métier", "Couplage entre classes métier", "75"],
    ["Dépendances entre groupes", "Dépendances entre groupes", "C1, C2, C3"],
    ["Cohérence fonctionnelle — chaînes détectées", "Cohérence fonctionnelle", "RendezVousController"],
    ["Périmètre des dépendances", "Périmètre des dépendances", "98 arêtes · poids total : 408"],
    ["Classes hors du noyau métier", "Classes hors du noyau métier", "Transversales"],
  ])("déplie et replie les détails : %s", async (label, regionName, value) => {
    const user = userEvent.setup();
    show(data.projectId);
    const button = await screen.findByRole("button", { name: label, exact: true });
    const content = document.getElementById(button.getAttribute("aria-controls"));
    expect(content).not.toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: regionName, exact: true });
    expect(region).toBeVisible();
    expect(region).toHaveTextContent(value);
    expect(within(region).getByRole("table")).toBeVisible();
    await user.click(button);
    expect(content).not.toBeVisible();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(getMetrics).toHaveBeenCalledTimes(1);
  });

  it("conserve les classes ponts, les avertissements et les hypothèses", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const bridges = await screen.findByRole("region", { name: "Classes ponts" });
    expect(within(bridges.querySelector("dl")).getByText("12")).toBeVisible();
    expect(within(bridges.querySelector("dl")).getByText("5")).toBeVisible();
    expect(within(bridges).queryByRole("table")).not.toBeInTheDocument();
    await user.click(within(bridges).getByRole("button", { name: "Voir les classes ponts" }));
    expect(within(bridges).getByText("AdminController")).toBeVisible();
    expect(within(bridges).getByRole("table")).toBeVisible();
    const warnings = screen.getByRole("region", { name: "Avertissements et hypothèses" });
    expect(within(warnings).getByText(data.warnings[0])).toBeVisible();
    const assumption = within(warnings).getByText(data.assumptions[0]);
    expect(assumption).not.toBeVisible();
    const button = within(warnings).getByRole("button", { name: "Hypothèses et limites de l'évaluation" });
    button.focus();
    await user.keyboard("{Enter}");
    expect(assumption).toBeVisible();
    expect(getMetrics).toHaveBeenCalledTimes(1);
  });

  it("rend accessibles les critères et statistiques détaillés des références", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const comparison = await screen.findByRole("region", { name: "Comparaison avec les partitions de référence" });
    const button = within(comparison).getByRole("button", { name: "Voir les critères et statistiques de référence" });
    const stats = within(comparison).getByText(/min : 5,96/);
    expect(stats).not.toBeVisible();
    await user.click(button);
    expect(stats).toBeVisible();
    expect(within(comparison).getByText("Monolithe — critères")).toBeVisible();
    expect(within(comparison).getByText("Partitions aléatoires — critères")).toBeVisible();
    await user.click(button);
    expect(stats).not.toBeVisible();
  });

  it("conserve les pondérations différentes et l'avertissement sans note", async () => {
    const modified = createMetricsResult();
    modified.score.criteria[0].appliedWeight = 35;
    modified.score.criteria[3].note = "";
    getMetrics.mockResolvedValueOnce(modified);
    show(modified.projectId);
    const summary = await screen.findByRole("region", { name: "Résumé de l'évaluation" });
    expect(within(summary).getByText("Poids appliqué : 35 / 100 · nominal : 30")).toBeVisible();
    expect(within(summary).getByText("Échantillon faible : à interpréter avec prudence.")).toBeVisible();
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
