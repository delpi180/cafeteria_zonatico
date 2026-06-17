import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app, si hay token guardado intenta recuperar la sesión.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setCargando(false);
      return;
    }
    api
      .get("/api/auth/yo")
      .then((r) => setUsuario(r.data))
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setCargando(false));
  }, []);

  async function login(usuarioInput, password) {
    const r = await api.post("/api/auth/login", {
      usuario: usuarioInput,
      password,
    });
    localStorage.setItem("token", r.data.access_token);
    const yo = await api.get("/api/auth/yo");
    setUsuario(yo.data);
  }

  function logout() {
    localStorage.removeItem("token");
    setUsuario(null);
  }

  const esAdmin = usuario?.rol === "admin";

  return (
    <AuthContext.Provider
      value={{ usuario, esAdmin, cargando, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
