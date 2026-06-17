import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import api from "../api/axios";
import { soles } from "../lib/format";

const METODOS = [
  { v: "efectivo", t: "Efectivo", icono: "💵" },
  { v: "yape_plin", t: "Yape / Plin", icono: "📲" },
  { v: "tarjeta", t: "Tarjeta", icono: "💳" },
];
// Emoji decorativo según la categoría/nombre, para que las tarjetas se vean ricas.
function emojiDe(p) {
  const t = `${p.categoria || ""} ${p.nombre}`.toLowerCase();
  if (/(caf|capuch|espres|latte)/.test(t)) return "☕";
  if (/(agua|jugo|gaseosa|refres|frapp|frio|fría|fria)/.test(t)) return "🧃";
  if (/(torta|postre|pastel|brownie|galleta|dulce)/.test(t)) return "🍰";
  if (/(sandw|sándw|pan|comida|hambur|empanada)/.test(t)) return "🥪";
  if (/(te|té|infusion)/.test(t)) return "🍵";
  return "🍽️";
}

export default function POS() {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [metodo, setMetodo] = useState("efectivo");
  const [categoria, setCategoria] = useState("Todas");
  const [mensaje, setMensaje] = useState(null);
  const [cobrando, setCobrando] = useState(false);
  const [carritoAbierto, setCarritoAbierto] = useState(false); // hoja inferior (móvil)
  const [cargandoProductos, setCargandoProductos] = useState(true);

  async function cargar() {
    try {
      const r = await api.get("/api/productos");
      setProductos(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar los productos." });
    } finally {
      setCargandoProductos(false);
    }
  }
  useEffect(() => { cargar(); }, []);

  const categorias = useMemo(() => {
    const set = new Set(productos.map((p) => p.categoria).filter(Boolean));
    return ["Todas", ...[...set].sort()];
  }, [productos]);

  const visibles = useMemo(
    () => productos.filter((p) => categoria === "Todas" || p.categoria === categoria),
    [productos, categoria]
  );

  function agregar(producto) {
    setMensaje(null);
    const stockVal = Number(producto.stock_actual);
    if (stockVal <= 0) {
      setMensaje({ tipo: "error", texto: `"${producto.nombre}" está agotado.` });
      return;
    }

    setCarrito((c) => {
      const ex = c.find((x) => x.producto.id === producto.id);
      if (ex) {
        if (ex.cantidad + 1 > stockVal) {
          setMensaje({ tipo: "error", texto: `Solo hay ${parseFloat(stockVal)} unidades disponibles de "${producto.nombre}".` });
          return c;
        }
        return c.map((x) => x.producto.id === producto.id ? { ...x, cantidad: x.cantidad + 1 } : x);
      }
      return [...c, { producto, cantidad: 1 }];
    });
  }
  function cambiarCantidad(id, d) {
    setMensaje(null);
    setCarrito((c) => {
      return c.map((x) => {
        if (x.producto.id === id) {
          const nuevaCant = x.cantidad + d;
          const stockVal = Number(x.producto.stock_actual);
          if (d > 0 && nuevaCant > stockVal) {
            setMensaje({ tipo: "error", texto: `Solo hay ${parseFloat(stockVal)} unidades disponibles de "${x.producto.nombre}".` });
            return x;
          }
          return { ...x, cantidad: nuevaCant };
        }
        return x;
      }).filter((x) => x.cantidad > 0);
    });
  }
  function quitar(id) { setCarrito((c) => c.filter((x) => x.producto.id !== id)); }

  const total = carrito.reduce((acc, x) => acc + Number(x.producto.precio_venta) * x.cantidad, 0);
  const cantidadTotal = carrito.reduce((a, x) => a + x.cantidad, 0);

  async function cobrar() {
    if (carrito.length === 0) return;
    setCobrando(true);
    setMensaje(null);
    try {
      await api.post("/api/ventas", {
        metodo_pago: metodo,
        items: carrito.map((x) => ({ producto_id: x.producto.id, cantidad: String(x.cantidad) })),
      });
      setCarrito([]);
      setCarritoAbierto(false);
      setMensaje({ tipo: "ok", texto: "✓ Venta registrada" });
      cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err?.response?.data?.detail || "No se pudo registrar la venta." });
    } finally {
      setCobrando(false);
    }
  }

  // Contenido del carrito reutilizable (panel escritorio y hoja móvil).
  const CuerpoCarrito = (
    <>
      {mensaje && (
        <div className={`rounded-xl px-4 py-3 font-semibold text-center ${
          mensaje.tipo === "ok" ? "bg-green-100 text-bien" : "bg-red-100 text-mal"
        }`}>{mensaje.texto}</div>
      )}
      {carrito.length === 0 ? (
        <p className="text-gray-400 py-8 text-center">Toca un producto para empezar a vender.</p>
      ) : (
        <div className="flex flex-col gap-2 overflow-y-auto max-h-[38vh] lg:max-h-80 pr-1">
          {carrito.map((x) => (
            <div key={x.producto.id} className="flex items-center gap-2 border-b border-latte/20 pb-2">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{x.producto.nombre}</div>
                <div className="text-gray-500 text-sm">{soles(x.producto.precio_venta)} c/u</div>
              </div>
              <button onClick={() => cambiarCantidad(x.producto.id, -1)}
                className="w-10 h-10 rounded-full bg-crema text-2xl font-bold text-cafe active:scale-90">−</button>
              <span className="w-7 text-center text-lg font-bold">{x.cantidad}</span>
              <button onClick={() => cambiarCantidad(x.producto.id, 1)}
                className="w-10 h-10 rounded-full bg-crema text-2xl font-bold text-cafe active:scale-90">+</button>
              <button onClick={() => quitar(x.producto.id)} className="text-mal font-bold px-1 text-lg">✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {METODOS.map((m) => (
          <button key={m.v} onClick={() => setMetodo(m.v)}
            className={`rounded-xl py-2 text-sm font-semibold flex flex-col items-center transition ${
              metodo === m.v ? "bg-cafe text-white shadow" : "bg-crema text-gray-600"
            }`}>
            <span className="text-xl">{m.icono}</span>{m.t}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold">Total</span>
        <span className="text-cafe text-3xl font-bold">{soles(total)}</span>
      </div>
      <button onClick={cobrar} disabled={carrito.length === 0 || cobrando}
        className="btn btn-ok w-full !py-4 !text-2xl">
        {cobrando ? "Cobrando..." : "Cobrar"}
      </button>
    </>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-5">
      {/* Productos */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        <h1 className="text-3xl font-bold text-espresso">Vender</h1>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {categorias.map((c) => (
            <button key={c} onClick={() => setCategoria(c)}
              className={`px-4 py-2 rounded-full font-semibold whitespace-nowrap transition ${
                categoria === c ? "bg-cafe text-white shadow" : "bg-espuma text-gray-600 border border-latte/30"
              }`}>{c}</button>
          ))}
        </div>

        {cargandoProductos ? (
          <div className="flex items-center justify-center py-16 gap-3 text-gray-400">
            <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
            <span className="text-lg">Cargando productos...</span>
          </div>
        ) : visibles.length === 0 ? (
          <div className="card p-8 text-center text-gray-500">No hay productos en esta categoría.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 pb-32">
            {visibles.map((p) => {
              const stockVal = Number(p.stock_actual);
              const agotado = stockVal <= 0;
              const bajo = stockVal <= Number(p.stock_minimo);

              return (
                <button
                  key={p.id}
                  onClick={() => agregar(p)}
                  disabled={agotado}
                  className={`card p-4 text-left transition flex flex-col gap-2 min-h-36 ${
                    agotado
                      ? "opacity-50 cursor-not-allowed bg-gray-50 border-gray-200"
                      : "hover:-translate-y-0.5 hover:shadow-lg active:scale-95 cursor-pointer"
                  }`}
                >
                  <div className="flex justify-between items-start w-full">
                    <span className="text-3xl">{emojiDe(p)}</span>
                    {agotado ? (
                      <span className="text-[10px] uppercase font-extrabold bg-red-100 text-mal px-2 py-0.5 rounded-full">Agotado</span>
                    ) : bajo ? (
                      <span className="text-[10px] uppercase font-extrabold bg-yellow-100 text-amber-700 px-2 py-0.5 rounded-full">Bajo ({parseFloat(p.stock_actual)})</span>
                    ) : (
                      <span className="text-[10px] uppercase font-extrabold bg-green-100 text-bien px-2 py-0.5 rounded-full">Cant: {parseFloat(p.stock_actual)}</span>
                    )}
                  </div>
                  <span className="font-bold leading-tight text-espresso">{p.nombre}</span>
                  <span className="text-xl font-bold text-cafe mt-auto">{soles(p.precio_venta)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Carrito — escritorio (sidebar fijo) */}
      <div className="hidden lg:flex lg:w-96 card p-4 flex-col gap-3 sticky top-4 self-start">
        <h2 className="text-2xl font-bold flex items-center gap-2">🛒 Carrito</h2>
        {CuerpoCarrito}
      </div>

      {/* Carrito — móvil (barra flotante + hoja inferior) */}
      {!carritoAbierto && (
        <button onClick={() => setCarritoAbierto(true)}
          className="lg:hidden fixed left-3 right-3 bottom-20 z-40 btn btn-primary !rounded-2xl flex items-center justify-between !px-5 shadow-xl">
          <span className="flex items-center gap-2">🛒 {cantidadTotal > 0 ? `${cantidadTotal} ítem(s)` : "Carrito"}</span>
          <span className="text-xl">{soles(total)}</span>
        </button>
      )}

      {carritoAbierto && createPortal(
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCarritoAbierto(false)} />
          <div className="relative bg-espuma rounded-t-3xl p-5 pb-8 flex flex-col gap-3 max-h-[90vh] animar"
            style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">🛒 Carrito</h2>
              <button onClick={() => setCarritoAbierto(false)} className="text-gray-400 text-2xl font-bold">✕</button>
            </div>
            {CuerpoCarrito}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
