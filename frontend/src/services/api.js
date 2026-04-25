import axios from "axios";

const api = axios.create({
  // Use the same-origin `/api` path in both local dev and production.
  // Vite proxies it locally and Netlify rewrites it during deploy builds.
  baseURL: "/api",
});

export default api;
