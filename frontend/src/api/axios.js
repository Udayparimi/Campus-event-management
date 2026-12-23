import axios from "axios";

const api = axios.create({
  timeout: 12000,
  baseURL: import.meta.env.PROD ? "/api" : (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api"),
});

// Development preserves the coursework bearer API. Production uses only
// an HttpOnly cookie on the application's own origin.
if (import.meta.env.DEV) {
  api.interceptors.request.use(config => {
    const token = sessionStorage.getItem("token");
    if (token) config.headers.Authorization = "Bearer " + token;
    return config;
  });
}
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && error.config?.url !== "/auth/login") {
    window.dispatchEvent(new Event("campus-session-ended"));
  }
  return Promise.reject(error);
});

export default api;
