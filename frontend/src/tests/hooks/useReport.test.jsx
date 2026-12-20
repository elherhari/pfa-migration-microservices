import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { getAnalysis, getGraph, getClustering, getMetrics } from "../../services/projectService";
import { useReport } from "../../hooks/useReport";
import { createReportFixture } from "../fixtures/reportFixtures";
import { INVALID_REPORT_RESPONSE } from "../../utils/reportUtils";

vi.mock("../../services/projectService", () => ({
  getAnalysis: vi.fn(), getGraph: vi.fn(), getClustering: vi.fn(), getMetrics: vi.fn(),
}));

describe("useReport", () => {
  const fixture = createReportFixture();
  const id = fixture.analysis.projectId;
  beforeEach(() => {
    vi.resetAllMocks();
    getAnalysis.mockResolvedValue(fixture.analysis);
    getGraph.mockResolvedValue(fixture.graph);
    getClustering.mockResolvedValue(fixture.clustering);
    getMetrics.mockResolvedValue(fixture.metrics);
  });

  it("consolide les quatre endpoints et transmet un signal unique", async () => {
    const { result } = renderHook(() => useReport(id));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).not.toBeNull());
    const options = { signal: expect.any(AbortSignal) };
    expect(getAnalysis).toHaveBeenCalledWith(id, options);
    expect(getGraph).toHaveBeenCalledWith(id, options);
    expect(getClustering).toHaveBeenCalledWith(id, 1, options);
    expect(getMetrics).toHaveBeenCalledWith(id, 1, options);
    expect(getAnalysis.mock.calls[0][1].signal).toBe(getMetrics.mock.calls[0][2].signal);
    expect(result.current.data.report.issues).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it.each([null, "", "invalid", undefined])("ignore un identifiant invalide", (value) => {
    const { result } = renderHook(() => useReport(value));
    expect(result.current.loading).toBe(false);
    expect(getAnalysis).not.toHaveBeenCalled();
  });

  it.each([0, -1, NaN, Infinity, "1"])("ignore une résolution invalide", (resolution) => {
    const { result } = renderHook(() => useReport(id, resolution));
    expect(result.current.loading).toBe(false);
    expect(getMetrics).not.toHaveBeenCalled();
  });

  it("rejette une réponse invalide et permet de recharger", async () => {
    getMetrics.mockResolvedValueOnce({});
    const { result } = renderHook(() => useReport(id));
    await waitFor(() => expect(result.current.error).toBe(INVALID_REPORT_RESPONSE));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).not.toBeNull());
  });

  it.each([new Error("Panne réseau"), null])("gère les erreurs d'un endpoint", async (error) => {
    getGraph.mockRejectedValueOnce(error);
    const { result } = renderHook(() => useReport(id));
    await waitFor(() => expect(result.current.error).toBe(error?.message || "Impossible de préparer le rapport."));
    expect(result.current.data).toBeNull();
  });

  it("annule les requêtes au démontage", () => {
    getGraph.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderHook(() => useReport(id));
    const signal = getGraph.mock.calls[0][1].signal;
    unmount();
    expect(signal.aborted).toBe(true);
  });

  it.each([true, false])("ignore les anciennes réponses après actualisation", async (success) => {
    let settle;
    getGraph.mockImplementationOnce(() => new Promise((resolve, reject) => { settle = success ? resolve : reject; }));
    const { result } = renderHook(() => useReport(id));
    const signal = getGraph.mock.calls[0][1].signal;
    act(() => result.current.reload());
    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.data).not.toBeNull());
    await act(async () => settle(success ? {} : new Error("Obsolète")));
    expect(result.current.data.report.issues).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});
