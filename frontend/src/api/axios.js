import axios from "axios";

// baseURL vacío => usa el proxy /api de Vite. En producción se puede usar VITE_API_URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
});

// Adjunta el token JWT (cuando exista el login) a cada petición.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el servidor responde 401 (token expirado / inválido), cierra la sesión.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
