import axios from "axios";
import { normalizeApiError } from "./apiErrors";

const apiClient = axios.create({
  baseURL: "/api",
  timeout: 60000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);

export default apiClient;