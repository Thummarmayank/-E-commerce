import axios from "axios";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "");
const defaultBaseUrl = import.meta.env.DEV ? "/api" : "http://localhost:5000/api";

const api = axios.create({
  baseURL: configuredBaseUrl || defaultBaseUrl,
});

export default api;
