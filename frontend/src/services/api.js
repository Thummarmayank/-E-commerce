import axios from "axios";

const normalizeBaseUrl = (value = "") =>
  value
    .trim()
    .replace(/^(https?:\/\/)-/, "$1")
    .replace(/\/$/, "");

const configuredBaseUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
const defaultBaseUrl = import.meta.env.DEV ? "/api" : "http://localhost:5000/api";

const api = axios.create({
  baseURL: configuredBaseUrl || defaultBaseUrl,
});

export default api;