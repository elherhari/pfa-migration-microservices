import apiClient from "./apiClient";

export async function checkHealth({ signal } = {}) {
  const response = await apiClient.get("/health", {
    timeout: 5000,
    signal,
  });

  return response.data;
}