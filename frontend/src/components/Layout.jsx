import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const ENLACES = [
  { a: "/", texto: "Inicio", icono: "🏠", adminOnly: false },
  { a: "/vender", texto: "Vender", icono: "🛒", adminOnly: false },
  { a: "/ventas", texto: "Ventas", icono: "🧾", adminOnly: false },
  { a: "/productos", texto: "Productos", icono: "☕", adminOnly: true },
  { a: "/inventario", texto: "Inventario", icono: "📦", adminOnly: true },
  { a: "/compras", texto: "Compras", icono: "🛍️", adminOnly: true },
  { a: "/reportes", texto: "Reportes", icono: "📊", adminOnly: true },
];

export default function Layout() {
  const { usuario, esAdmin, logout } = useAuth();
  const [menuMasAbierto, setMenuMasAbierto] = useState(false);
  
  const visibles = ENLACES.filter((e) => !e.adminOnly || esAdmin);
  const usarMenuMas = visibles.length > 4;
  const directos = usarMenuMas ? visibles.slice(0, 4) : visibles;
  const restantes = usarMenuMas ? visibles.slice(4) : [];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* ===== Sidebar (escritorio) ===== */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-espresso text-white p-4 gap-2">
        <div className="flex items-center gap-2 px-2 py-3 mb-2">
          <span className="text-3xl">☕</span>
          <span className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
            CaféControl
          </span>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {visibles.map((e) => (
            <NavLink key={e.a} to={e.a} end={e.a === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition ${
                  isActive ? "bg-white/15 text-white shadow-inner" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`
              }>
              <span className="text-2xl">{e.icono}</span>
              {e.texto}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 pt-3 px-2">
          <div className="text-white/60 text-sm mb-2">{usuario?.nombre} · {usuario?.rol}</div>
          <button onClick={logout}
            className="w-full text-left rounded-xl px-4 py-2 font-semibold text-white/80 hover:bg-white/10 transition">
            🚪 Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ===== Columna principal ===== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header móvil */}
        <header className="lg:hidden sticky top-0 z-30 bg-espresso text-white px-4 py-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2 text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
            <span className="text-2xl">☕</span> CaféControl
          </div>
          <button onClick={logout} className="text-white/80 text-sm font-semibold px-3 py-1.5 rounded-lg bg-white/10">
            Salir
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-28 lg:pb-6 animar">
          <Outlet />
        </main>
      </div>

      {/* ===== Menu Más (Bottom Sheet móvil) ===== */}
      {menuMasAbierto && usarMenuMas && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => setMenuMasAbierto(false)} />
          <div className="relative bg-espuma border-t border-latte/30 rounded-t-3xl p-5 pb-8 flex flex-col gap-3 shadow-2xl animate-slide-up max-w-md mx-auto w-full">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-espresso text-lg">Más opciones</h3>
              <button onClick={() => setMenuMasAbierto(false)} className="text-gray-400 hover:text-espresso text-2xl font-bold">✕</button>
            </div>
            <div className="flex flex-col gap-1.5 mt-1">
              {restantes.map((e) => (
                <NavLink key={e.a} to={e.a} onClick={() => setMenuMasAbierto(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition ${
                      isActive ? "bg-white/15 text-cafe shadow-inner" : "text-gray-600 hover:bg-crema"
                    }`
                  }>
                  <span className="text-2xl">{e.icono}</span>
                  {e.texto}
                </NavLink>
              ))}
              <div className="border-t border-latte/20 mt-2 pt-2">
                <button
                  onClick={() => { setMenuMasAbierto(false); logout(); }}
                  className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold text-mal hover:bg-red-50 transition"
                >
                  <span className="text-2xl">🚪</span>
                  Cerrar sesión
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Barra inferior (móvil) ===== */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-espuma border-t border-latte/30 shadow-[0_-8px_24px_-12px_rgba(46,32,24,0.4)] flex justify-around px-1"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {directos.map((e) => (
          <NavLink key={e.a} to={e.a} end={e.a === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-w-0 flex-1 text-[0.65rem] font-semibold transition ${
                isActive ? "text-cafe scale-105" : "text-gray-400"
              }`
            }>
            <span className="text-xl leading-none">{e.icono}</span>
            <span className="truncate w-full text-center">{e.texto}</span>
          </NavLink>
        ))}
        {usarMenuMas && (
          <button
            onClick={() => setMenuMasAbierto(!menuMasAbierto)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-w-0 flex-1 text-[0.65rem] font-semibold transition outline-none ${
              menuMasAbierto ? "text-cafe scale-105" : "text-gray-400"
            }`}
          >
            <span className="text-xl leading-none">⚙️</span>
            <span className="truncate w-full text-center">Más</span>
          </button>
        )}
      </nav>
    </div>
  );
}
