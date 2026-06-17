import { useEffect, useState, useMemo } from "react";
import api from "../api/axios";
import { soles } from "../lib/format";

export default function Inventario() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  
  // Para ajustar stock
  const [ajustar, setAjustar] = useState(null); // Producto a ajustar
  const [formStock, setFormStock] = useState("");
  const [formMinimo, setFormMinimo] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function cargar() {
    setCargando(true);
    try {
      const r = await api.get("/api/productos?incluir_inactivos=true");
      setProductos(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar los productos del inventario." });
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  const categorias = useMemo(() => {
    const set = new Set(productos.map((p) => p.categoria).filter(Boolean));
    return ["Todas", ...[...set].sort()];
  }, [productos]);

  const filtrados = useMemo(() => {
    return productos.filter((p) => {
      const matchesBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase());
      const matchesCategoria = categoria === "Todas" || p.categoria === categoria;
      return matchesBusqueda && matchesCategoria;
    });
  }, [productos, busqueda, categoria]);

  function abrirAjuste(p) {
    setAjustar(p);
    setFormStock(floatStr(p.stock_actual));
    setFormMinimo(floatStr(p.stock_minimo));
    setMensaje(null);
  }

  function floatStr(val) {
    return String(parseFloat(val));
  }

  async function guardarAjuste(e) {
    e.preventDefault();
    if (!ajustar) return;
    setGuardando(true);
    setMensaje(null);

    const stockNum = Number(formStock);
    const minNum = Number(formMinimo);

    if (isNaN(stockNum) || stockNum < 0) {
      setMensaje({ tipo: "error", texto: "El stock actual debe ser un número positivo." });
      setGuardando(false);
      return;
    }
    if (isNaN(minNum) || minNum < 0) {
      setMensaje({ tipo: "error", texto: "El stock mínimo debe ser un número positivo." });
      setGuardando(false);
      return;
    }

    try {
      await api.put(`/api/productos/${ajustar.id}`, {
        stock_actual: stockNum,
        stock_minimo: minNum,
      });
      setMensaje({ tipo: "ok", texto: `✓ Inventario actualizado para "${ajustar.nombre}"` });
      setAjustar(null);
      cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err?.response?.data?.detail || "No se pudo actualizar el inventario." });
    } finally {
      setGuardando(false);
    }
  }

  // Helper para determinar el badge del stock
  function stockBadge(p) {
    const act = Number(p.stock_actual);
    const min = Number(p.stock_minimo);

    if (act <= 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold bg-red-100 text-mal">
          🔴 Sin stock (0)
        </span>
      );
    }
    if (act <= min) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold bg-yellow-100 text-amber-700">
          ⚠️ Stock bajo ({parseFloat(act)})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold bg-green-100 text-bien">
        🟢 Disponible ({parseFloat(act)})
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-cafe">Inventario</h1>
        <p className="text-gray-500 w-full md:w-auto -mt-3 md:mt-0">
          Controla cuánto queda de cada producto y configura alertas de stock bajo.
        </p>
      </div>

      {mensaje && (
        <div className={`rounded-xl px-4 py-3 font-semibold ${
          mensaje.tipo === "ok" ? "bg-green-100 text-bien shadow-sm animate-fade-in" : "bg-red-100 text-mal shadow-sm"
        }`}>
          {mensaje.texto}
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="card p-4 flex flex-col md:flex-row items-center gap-3">
        <div className="flex-1 w-full">
          <input
            type="text"
            className="border-2 border-gray-200 rounded-xl px-4 py-2 w-full text-lg focus:border-cafe outline-none transition"
            placeholder="🔍 Buscar producto por nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="w-full md:w-64">
          <select
            className="border-2 border-gray-200 rounded-xl px-3 py-2.5 w-full text-lg focus:border-cafe outline-none bg-white transition"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            {categorias.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Inventario */}
      {cargando ? (
        <div className="flex items-center justify-center py-16 gap-3 text-gray-400">
          <svg className="animate-spin h-10 w-10" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-xl font-semibold">Cargando inventario...</span>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card p-12 text-center text-gray-500">
          <p className="text-xl font-medium">No se encontraron productos.</p>
          <p className="text-gray-400 mt-1">Intenta con otros filtros o busca otro nombre.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto shadow-md">
          <table className="w-full text-left border-collapse">
            <thead className="bg-crema text-espresso font-bold border-b border-latte/20">
              <tr>
                <th className="px-5 py-4">Producto</th>
                <th className="px-5 py-4">Categoría</th>
                <th className="px-5 py-4">Estado / Stock</th>
                <th className="px-5 py-4">Mínimo para alerta</th>
                <th className="px-5 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => (
                <tr key={p.id} className={`border-t border-latte/10 hover:bg-crema/40 transition duration-150 ${!p.activo ? "opacity-40" : ""}`}>
                  <td className="px-5 py-4 font-semibold text-espresso">
                    {p.nombre}
                    {!p.activo && <span className="ml-2 text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-md font-medium">Oculto</span>}
                  </td>
                  <td className="px-5 py-4 text-gray-600">{p.categoria || "—"}</td>
                  <td className="px-5 py-4">{stockBadge(p)}</td>
                  <td className="px-5 py-4 font-semibold text-espresso">{parseFloat(p.stock_minimo)}</td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => abrirAjuste(p)}
                      className="btn bg-crema hover:bg-cafe/15 !text-cafe font-bold px-4 py-2 text-sm rounded-xl transition"
                    >
                      ✏️ Ajustar stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de Ajuste de Stock */}
      {ajustar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full flex flex-col gap-4 shadow-2xl animate-slide-up">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-2xl font-bold text-espresso">Ajustar Inventario</h2>
              <button onClick={() => setAjustar(null)} className="text-gray-400 hover:text-espresso text-3xl font-bold">✕</button>
            </div>

            <div className="bg-crema/40 p-3.5 rounded-2xl border border-latte/15">
              <span className="text-gray-500 text-sm block">Producto</span>
              <span className="text-lg font-bold text-espresso">{ajustar.nombre}</span>
              <span className="text-cafe font-semibold block mt-1">Precio: {soles(ajustar.precio_venta)}</span>
            </div>

            <form onSubmit={guardarAjuste} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-bold text-espresso text-base">Stock Actual</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg focus:border-cafe outline-none"
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  required
                  autoFocus
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-bold text-espresso text-base">Alerta Stock Mínimo</span>
                <span className="text-gray-500 text-xs -mt-1">Te avisará en el inicio si el stock cae a este número o menos.</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg focus:border-cafe outline-none"
                  value={formMinimo}
                  onChange={(e) => setFormMinimo(e.target.value)}
                  required
                />
              </label>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  className="btn btn-ok flex-1 !py-3.5 !text-lg"
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </button>
                <button
                  type="button"
                  className="btn bg-gray-300 !text-gray-700 flex-1 !py-3.5 !text-lg"
                  onClick={() => setAjustar(null)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
