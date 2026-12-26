import axios from "axios";

function normalizeApiBaseUrl(rawUrl) {
  const cleaned = (rawUrl || "/api/v1").trim().replace(/\/+$/, "");
  if (cleaned === "/api/v1" || cleaned.endsWith("/api/v1")) {
    return cleaned;
  }
  return `${cleaned}/api/v1`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

// Use sessionStorage so different browser tabs can stay logged in as different roles simultaneously
export const tokenStorage = {
  getAccess: () => sessionStorage.getItem("rz_access_token"),
  getRefresh: () => sessionStorage.getItem("rz_refresh_token"),
  setTokens: (access, refresh) => {
    if (access) sessionStorage.setItem("rz_access_token", access);
    if (refresh) sessionStorage.setItem("rz_refresh_token", refresh);
  },
  clear: () => {
    sessionStorage.removeItem("rz_access_token");
    sessionStorage.removeItem("rz_refresh_token");
  },
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

function resolveQueue(error, token = null) {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login/") &&
      !originalRequest.url?.includes("/auth/token/refresh/")
    ) {
      const refreshToken = tokenStorage.getRefresh();
      if (!refreshToken) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        });
        const newAccess = res.data.access;
        tokenStorage.setTokens(newAccess, res.data.refresh);
        resolveQueue(null, newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return api(originalRequest);
      } catch (refreshError) {
        resolveQueue(refreshError, null);
        tokenStorage.clear();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
