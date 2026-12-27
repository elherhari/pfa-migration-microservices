import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { getMetrics } from "../../services/projectService";
import DecisionPage from "../../pages/DecisionPage";
import { createMetricsResult } from "../fixtures/metricsFixtures";

vi.mock("../../services/projectService", () => ({ getMetrics: vi.fn() }));

function show(projectId) {
  return render(<MemoryRouter initialEntries={[`/projects/${projectId}/decision`]}><Routes>
    <Route path="/projects/:projectId/decision" element={<DecisionPage />} />
  </Routes></MemoryRouter>);
}

describe("DecisionPage", () => {
  const data = createMetricsResult({ projectId: "abcdefab-1234-4abc-8def-123456789abc" });
  beforeEach(() => {
    vi.resetAllMocks();
    getMetrics.mockResolvedValue(data);
  });

  it("affiche les recommandations, les comparaisons et le pilote", async () => {
    show(data.projectId);
    const summary = await screen.findByRole("region", { name: "Synthèse de la décision" });
    expect(within(summary).getByText("43,78")).toBeInTheDocument();
    expect(screen.getByText("Découpler les groupes cycliques")).toBeInTheDocument();
    expect(screen.getByText("Examiner les classes ponts")).toBeInTheDocument();
    expect(screen.getByText("+20,46 pts")).not.toBeVisible();
    expect(screen.getByRole("button", { name: "Positionnement face aux références" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Non comparable")).not.toBeVisible();
    const pilot = screen.getByRole("region", { name: "Candidat pilote à étudier" });
    expect(within(pilot).getByRole("heading", { name: "C4 — Service" })).toBeVisible();
    expect(within(pilot).getAllByText(/67,5\s*%/).some((element) => !element.closest("[hidden]"))).toBe(true);
    expect(within(pilot).getByText("Poids externe : 13")).toBeVisible();
    expect(within(pilot).queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l'évaluation" })).toHaveAttribute("href", `/projects/${data.projectId}/metrics`);
    expect(screen.getByRole("link", { name: "Continuer vers le rapport" })).toHaveAttribute("href", `/projects/${data.projectId}/report`);
    expect(getMetrics).toHaveBeenCalledWith(data.projectId, 1, { signal: expect.any(AbortSignal) });
  });

  it("normalise un identifiant valide", async () => {
    show(data.projectId.toUpperCase());
    await screen.findByRole("region", { name: "Synthèse de la décision" });
    expect(getMetrics).toHaveBeenCalledWith(data.projectId, 1, { signal: expect.any(AbortSignal) });
  });

  it("refuse les identifiants invalides", () => {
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

  it("réessaie après une erreur et actualise", async () => {
    const user = userEvent.setup();
    getMetrics.mockRejectedValueOnce(new Error("Indisponible"));
    show(data.projectId);
    expect(await screen.findByRole("alert")).toHaveTextContent("Indisponible");
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    await screen.findByRole("region", { name: "Synthèse de la décision" });
    await user.click(screen.getByRole("button", { name: "Actualiser" }));
    await screen.findByRole("region", { name: "Synthèse de la décision" });
    expect(getMetrics).toHaveBeenCalledTimes(3);
  });

  it("filtre les recommandations par priorité", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const region = await screen.findByRole("region", { name: "Recommandations structurelles" });
    const filter = within(region).getByRole("combobox", { name: "Priorité" });
    await user.selectOptions(filter, "first");
    expect(within(region).getByText("Découpler les groupes cycliques")).toBeInTheDocument();
    expect(within(region).queryByText("Définir le traitement des classes hors noyau")).not.toBeInTheDocument();
    await user.selectOptions(filter, "plan");
    expect(within(region).queryByText("Découpler les groupes cycliques")).not.toBeInTheDocument();
    expect(within(region).getByText("Définir le traitement des classes hors noyau")).toBeInTheDocument();
    await user.selectOptions(filter, "all");
    expect(within(region).getByText("Découpler les groupes cycliques")).toBeInTheDocument();
  });

  it("permet de suivre, décocher et réinitialiser le plan", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const checklist = await screen.findByRole("region", { name: "Plan de validation avant migration" });
    const boxes = within(checklist).getAllByRole("checkbox");
    const reset = within(checklist).getByRole("button", { name: "Réinitialiser" });
    expect(reset).toBeDisabled();
    for (const checkbox of boxes) await user.click(checkbox);
    expect(within(checklist).getByText("5 / 5 étapes cochées")).toBeInTheDocument();
    expect(within(checklist).getByText(/Toutes les étapes sont cochées/)).toBeInTheDocument();
    await user.click(boxes[0]);
    expect(within(checklist).getByText("4 / 5 étapes cochées")).toBeInTheDocument();
    await user.click(reset);
    expect(within(checklist).getByText("0 / 5 étapes cochées")).toBeInTheDocument();
  });

  it("gère une partition vide, ses N/A et l'absence de références", async () => {
    const empty = createMetricsResult({ projectId: data.projectId, clusters: [], clusterCount: 0, coreClassCount: 0, baselines: [], warnings: [] });
    empty.score.degenerate = true;
    empty.score.total = null;
    empty.clusterGraph.links = [];
    empty.clusterGraph.cyclicGroups = [];
    empty.clusterGraph.clustersInCycle = 0;
    empty.coherence.warnings = [];
    empty.bridges.bridges = [];
    empty.bridges.candidateCount = 0;
    getMetrics.mockResolvedValueOnce(empty);
    show(data.projectId);
    expect(await screen.findByText("Décomposition non évaluable")).toBeInTheDocument();
    expect(screen.getByText(/Aucun candidat pilote proposé/)).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Positionnement face aux références" }));
    expect(screen.getByText("Aucune partition de référence disponible.")).toBeVisible();
    expect(screen.getByText("Aucun avertissement émis par le moteur.")).toBeInTheDocument();
    expect(screen.getByText("Obtenir une décomposition évaluable")).toBeInTheDocument();
  });

  it("affiche une sélection de recommandations vide et un écart négatif", async () => {
    const user = userEvent.setup();
    const modified = createMetricsResult({ projectId: data.projectId });
    modified.score.total = 10;
    modified.outside.shared.classCount = 0;
    modified.outside.transversal.classCount = 0;
    modified.outside.satelliteCrossCluster.edgeCount = 0;
    getMetrics.mockResolvedValueOnce(modified);
    show(data.projectId);
    const region = await screen.findByRole("region", { name: "Recommandations structurelles" });
    await user.selectOptions(within(region).getByRole("combobox"), "plan");
    expect(within(region).getByText(/Aucune recommandation pour cette sélection/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Positionnement face aux références" }));
    expect(screen.getByText("-13,32 pts")).toBeVisible();
  });

  it("affiche la règle et la comparaison des candidats à la demande", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const pilot = await screen.findByRole("region", { name: "Candidat pilote à étudier" });
    const button = within(pilot).getByRole("button", { name: "Voir la règle et les candidats comparés" });
    const content = document.getElementById(button.getAttribute("aria-controls"));
    expect(content).not.toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(within(pilot).getByRole("table")).toBeVisible();
    expect(within(pilot).getAllByRole("row")).toHaveLength(5);
    expect(within(content).getByText(/classement par cohésion décroissante/)).toBeVisible();
    await user.click(button);
    expect(content).not.toBeVisible();
    expect(within(pilot).getByRole("heading", { name: "C4 — Service" })).toBeVisible();
    expect(getMetrics).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Indicateurs de l'évaluation", "Classes ponts candidates"],
    ["Positionnement face aux références", "+20,46 pts"],
    ["Classes ponts à examiner", "AdminController"],
    ["Hypothèses de calcul des métriques", data.assumptions[0]],
  ])("conserve les détails de %s accessibles au clavier", async (label, value) => {
    const user = userEvent.setup();
    show(data.projectId);
    const button = await screen.findByRole("button", { name: label, exact: true });
    const content = document.getElementById(button.getAttribute("aria-controls"));
    expect(content).not.toBeVisible();
    expect(button).toHaveAttribute("aria-expanded", "false");
    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(content).toBeVisible();
    expect(within(content).getByText(value)).toBeVisible();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(content).not.toBeVisible();
    expect(getMetrics).toHaveBeenCalledTimes(1);
  });

  it("préserve les avertissements visibles et le plan de validation après ouverture des détails", async () => {
    const user = userEvent.setup();
    show(data.projectId);
    const warnings = await screen.findByRole("region", { name: "Limites et avertissements" });
    expect(within(warnings).getByText(data.warnings[0])).toBeVisible();
    const checklist = screen.getByRole("region", { name: "Plan de validation avant migration" });
    const checkbox = within(checklist).getAllByRole("checkbox")[0];
    await user.click(checkbox);
    const button = screen.getByRole("button", { name: "Classes ponts à examiner" });
    await user.click(button);
    await user.click(button);
    expect(checkbox).toBeChecked();
    expect(within(checklist).getByText("1 / 5 étapes cochées")).toBeVisible();
    expect(within(warnings).getByText(data.warnings[0])).toBeVisible();
  });
});
