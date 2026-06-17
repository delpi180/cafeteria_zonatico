import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import RutaProtegida from "./auth/RutaProtegida";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import POS from "./pages/POS";
import Productos from "./pages/Productos";
import Inventario from "./pages/Inventario";
import Compras from "./pages/Compras";
import Ventas from "./pages/Ventas";
import Reportes from "./pages/Reportes";
import Usuarios from "./pages/Usuarios";
import NoEncontrado from "./pages/NoEncontrado";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Cualquier usuario con sesión */}
        <Route
          element={
            <RutaProtegida>
              <Layout />
            </RutaProtegida>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="vender" element={<POS />} />
          <Route path="ventas" element={<Ventas />} />
        </Route>

        {/* Solo administrador */}
        <Route
          element={
            <RutaProtegida soloAdmin>
              <Layout />
            </RutaProtegida>
          }
        >
          <Route path="productos" element={<Productos />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="compras" element={<Compras />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="usuarios" element={<Usuarios />} />
        </Route>

        <Route path="*" element={<NoEncontrado />} />
      </Routes>
    </AuthProvider>
  );
}
