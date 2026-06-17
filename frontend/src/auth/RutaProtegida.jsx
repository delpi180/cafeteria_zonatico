import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

// Envuelve páginas que requieren sesión. Si soloAdmin, exige rol admin.
export default function RutaProtegida({ children, soloAdmin = false }) {
  const { usuario, esAdmin, cargando } = useAuth();

  if (cargando) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-gray-400">
        <svg className="animate-spin h-10 w-10" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        <span className="text-lg font-semibold">Cargando...</span>
      </div>
    );
  }
  if (!usuario) return <Navigate to="/login" replace />;
  if (soloAdmin && !esAdmin) return <Navigate to="/" replace />;
  return children;
}
