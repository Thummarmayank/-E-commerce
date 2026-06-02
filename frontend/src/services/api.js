import axios from "axios";

let authFailureHandler = null;

const api = axios.create({
  // Use the same-origin `/api` path in both local dev and production.
  // Vite proxies it locally and Netlify rewrites it during deploy builds.
  baseURL: "/api",
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof authFailureHandler === "function") {
      authFailureHandler();
    }

    return Promise.reject(error);
  }
);

const setAuthFailureHandler = (handler) => {
  authFailureHandler = typeof handler === "function" ? handler : null;
};

export { setAuthFailureHandler };
export default api;
