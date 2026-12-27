import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { getAnalysis, getGraph, getClustering, getMetrics } from "../../services/projectService";
import ReportPage from "../../pages/ReportPage";
import { createReportFixture } from "../fixtures/reportFixtures";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

vi.mock("../../services/projectService", () => ({
  getAnalysis: vi.fn(), getGraph: vi.fn(), getClustering: vi.fn(), getMetrics: vi.fn(),
}));

function show(projectId) {
  return render(<MemoryRouter initialEntries={[`/projects/${projectId}/report`]}><Routes>
    <Route path="/projects/:projectId/report" element={<ReportPage />} />
  </Routes></MemoryRouter>);
}

describe("ReportPage", () => {
  let data;
  beforeEach(() => {
    vi.resetAllMocks();
    data = createReportFixture();
    getAnalysis.mockResolvedValue(data.analysis);
    getGraph.mockResolvedValue(data.graph);
    getClustering.mockResolvedValue(data.clustering);
    getMetrics.mockResolvedValue(data.metrics);
  });
  afterEach(() => vi.restoreAllMocks());

  it("affiche toutes les sections et autorise l'export", async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    await user.click(within(report).getByRole("button", { name: "Consulter le rapport complet" }));
    for (const title of [
      "1. Synthèse exécutive", "2. Analyse statique", "3. Graphe de dépendances", "4. Décomposition en microservices",
      "5. Évaluation structurelle", "6. Aide à la décision", "7. Avertissements et limites",
    ]) expect(within(report).getByRole("region", { name: title })).toBeInTheDocument();
    expect(within(report).getByText(data.analysis.projectId)).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Exporter en PDF" });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Retour à l'aide à la décision" })).toHaveAttribute("href", `/projects/${data.analysis.projectId}/decision`);
  });

  it("normalise un UUID", async () => {
    show(data.analysis.projectId.toUpperCase());
    await screen.findByRole("region", { name: "Rapport de migration généré" });
    expect(getMetrics).toHaveBeenCalledWith(data.analysis.projectId, 1, { signal: expect.any(AbortSignal) });
  });

  it("refuse une route invalide", () => {
    show("invalid");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it("empêche l'export pendant le chargement", () => {
    getGraph.mockReturnValue(new Promise(() => {}));
    show(data.analysis.projectId);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exporter en PDF" })).toBeDisabled();
  });

  it("permet de réessayer après une erreur et actualiser", async () => {
    const user = userEvent.setup();
    getClustering.mockRejectedValueOnce(new Error("Indisponible"));
    show(data.analysis.projectId);
    expect(await screen.findByRole("alert")).toHaveTextContent("Indisponible");
    expect(screen.getByRole("button", { name: "Exporter en PDF" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    await screen.findByRole("region", { name: "Rapport de migration généré" });
    await user.click(screen.getByRole("button", { name: "Actualiser" }));
    await screen.findByRole("region", { name: "Rapport de migration généré" });
    expect(getAnalysis).toHaveBeenCalledTimes(3);
  });

  it("signale les discordances et empêche l'export", async () => {
    data.analysis.classCount += 1;
    show(data.analysis.projectId);
    expect(await screen.findByRole("alert")).toHaveTextContent("Incohérences entre les sources");
    expect(screen.getByRole("button", { name: "Exporter en PDF" })).toBeDisabled();
  });

  it("signale les erreurs de parsing et les scores non applicables", async () => {
    data.analysis.parseErrors = ["Erreur de parsing"];
    data.metrics.score.total = null;
    data.metrics.score.degenerate = true;
    data.metrics.score.criteria[0].applicable = false;
    data.metrics.score.criteria[0].value = null;
    data.metrics.warnings = [];
    data.metrics.coherence.warnings = [];
    const user = userEvent.setup();
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    expect(within(report).getByText(/Erreurs de parsing : 1/)).toBeVisible();
    await user.click(within(report).getByRole("button", { name: "Consulter le rapport complet" }));
    expect(within(report).getByText(/Des erreurs de parsing sont présentes/)).toBeVisible();
    expect(within(report).getByText(/La partition ne permet pas/)).toBeInTheDocument();
    expect(within(report).getByText("Aucun avertissement émis par le moteur.")).toBeInTheDocument();
  });

  it("présente la synthèse et replie les six sections détaillées sans les supprimer", async () => {
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    expect(within(report).getByRole("region", { name: "1. Synthèse exécutive" })).toBeVisible();
    const toggle = within(report).getByRole("button", { name: "Consulter le rapport complet" });
    const details = document.getElementById(toggle.getAttribute("aria-controls"));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(details).not.toBeVisible();
    expect(details.querySelectorAll("section.ms-report-section")).toHaveLength(6);
    expect(details.querySelectorAll("table").length).toBeGreaterThan(0);
    expect(within(report).queryByRole("region", { name: "4. Décomposition en microservices" }))
      .not.toBeInTheDocument();
  });

  it("permet d'ouvrir et replier le rapport sans recharger les résultats", async () => {
    const user = userEvent.setup();
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    const toggle = within(report).getByRole("button", { name: "Consulter le rapport complet" });
    const details = document.getElementById(toggle.getAttribute("aria-controls"));
    const content = details.textContent;
    await user.click(toggle);
    expect(toggle).toHaveAccessibleName("Masquer les détails du rapport");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(details).toBeVisible();
    expect(within(report).getByRole("region", { name: "7. Avertissements et limites" })).toBeVisible();
    await user.click(toggle);
    expect(details).not.toBeVisible();
    expect(details.textContent).toBe(content);
    expect(getAnalysis).toHaveBeenCalledTimes(1);
    expect(getMetrics).toHaveBeenCalledTimes(1);
  });

  it("autorise l'export complet même lorsque les détails sont repliés", async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    const details = report.querySelector(".ms-report-detail");
    expect(details).toHaveAttribute("hidden");
    expect(details.querySelectorAll("section.ms-report-section")).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "Exporter en PDF" }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(details).toHaveAttribute("hidden");
    // L'ouverture est réservée à l'aperçu; la feuille d'impression
    // rend visibles toutes les sections montées, sans bouton.
    const reportStyles = readFileSync(resolve(process.cwd(), "src/styles/report.css"), "utf8");
    expect(reportStyles).toMatch(/@media print\s*\{\s*\.ms-report-document \.ms-report-preview-tools\s*\{\s*display: none !important;\s*\}\s*\.ms-report-document \.ms-report-detail\[hidden\]\s*\{\s*display: block !important;/);
  });

  it("signale les avertissements du moteur même lorsque le détail est replié", async () => {
    data.metrics.warnings = ["Avertissement de test"];
    show(data.analysis.projectId);
    const report = await screen.findByRole("region", { name: "Rapport de migration généré" });
    expect(within(report).getByText(/avertissement\(s\) à consulter/)).toBeVisible();
    expect(within(report).getByRole("button", { name: "Consulter le rapport complet" })).toBeEnabled();
  });

  it("replie le rapport lors d'une actualisation", async () => {
    const user = userEvent.setup();
    show(data.analysis.projectId);
    await user.click(await screen.findByRole("button", { name: "Consulter le rapport complet" }));
    await user.click(screen.getByRole("button", { name: "Actualiser" }));
    const toggle = await screen.findByRole("button", { name: "Consulter le rapport complet" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

});
