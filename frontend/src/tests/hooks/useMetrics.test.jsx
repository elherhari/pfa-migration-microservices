import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { getMetrics } from "../../services/projectService";
import { useMetrics, METRICS_LOADING_ERROR } from "../../hooks/useMetrics";
import { createMetricsResult } from "../fixtures/metricsFixtures";
import { INVALID_METRICS_RESPONSE_MESSAGE } from "../../utils/metricsValidator";

vi.mock("../../services/projectService", () => ({ getMetrics: vi.fn() }));

describe("useMetrics", () => {
  const data = createMetricsResult();
  const id = data.projectId;
  beforeEach(() => {
    vi.resetAllMocks();
    getMetrics.mockResolvedValue(data);
  });
  it("charge le contrat avec signal", async () => {
    const { result } = renderHook(() => useMetrics(id));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(data));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(getMetrics).toHaveBeenCalledWith(id, 1, { signal: expect.any(AbortSignal) });
  });
  it.each([null, undefined, "", "invalid"])("ignore les identifiants invalides", (bad) => {
    const { result } = renderHook(() => useMetrics(bad));
    expect(result.current.loading).toBe(false);
    expect(getMetrics).not.toHaveBeenCalled();
  });
  it.each([0, -1, NaN, Infinity, "1"])("ignore les résolutions invalides", (resolution) => {
    const { result } = renderHook(() => useMetrics(id, resolution));
    expect(result.current.loading).toBe(false);
    expect(getMetrics).not.toHaveBeenCalled();
  });
  it("rejette une réponse invalide puis récupère", async () => {
    getMetrics.mockResolvedValueOnce({});
    const { result } = renderHook(() => useMetrics(id));
    await waitFor(() => expect(result.current.error).toBe(INVALID_METRICS_RESPONSE_MESSAGE));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toEqual(data));
  });
  it.each([new Error("Panne"), null])("gère une erreur", async (error) => {
    getMetrics.mockRejectedValueOnce(error);
    const { result } = renderHook(() => useMetrics(id));
    await waitFor(() => expect(result.current.error).toBe(error?.message || METRICS_LOADING_ERROR));
  });
  it("annule au démontage", () => {
    getMetrics.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderHook(() => useMetrics(id));
    const signal = getMetrics.mock.calls[0][2].signal;
    unmount();
    expect(signal.aborted).toBe(true);
  });
  it.each([true, false])("ignore une ancienne requête après actualisation", async (success) => {
    let settle;
    getMetrics.mockImplementationOnce(() => new Promise((resolve, reject) => { settle = success ? resolve : reject; }));
    const { result } = renderHook(() => useMetrics(id));
    const signal = getMetrics.mock.calls[0][2].signal;
    act(() => result.current.reload());
    expect(signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(data));
    await act(async () => settle(success ? {} : new Error("Obsolète")));
    expect(result.current.data).toEqual(data);
    expect(result.current.error).toBeNull();
  });
  it("recharge en modifiant la résolution", async () => {
    const { result, rerender } = renderHook(({ resolution }) => useMetrics(id, resolution), { initialProps: { resolution: 1 } });
    await waitFor(() => expect(result.current.data).toEqual(data));
    const next = { ...data, resolution: 2 };
    getMetrics.mockResolvedValueOnce(next);
    rerender({ resolution: 2 });
    await waitFor(() => expect(result.current.data).toEqual(next));
  });
});
