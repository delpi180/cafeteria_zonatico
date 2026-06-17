import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../auth/AuthContext";
import { soles } from "../lib/format";

const VACIO = { nombre: "", categoria: "", precio_venta: "", stock_actual: "0", stock_minimo: "0" };

export default function Productos() {
  const { esAdmin } = useAuth();
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  async function cargar() {
    try {
      const r = await api.get("/api/productos");
      setProductos(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar los productos." });
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  function abrirNuevo() {
    setForm(VACIO);
    setEditandoId(null);
    setMensaje(null);
    setMostrarForm(true);
  }
  function abrirEditar(p) {
    setForm({
      nombre: p.nombre,
      categoria: p.categoria || "",
      precio_venta: p.precio_venta,
      stock_actual: String(parseFloat(p.stock_actual)),
      stock_minimo: String(parseFloat(p.stock_minimo)),
    });
    setEditandoId(p.id);
    setMensaje(null);
    setMostrarForm(true);
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    const cuerpo = {
      nombre: form.nombre,
      categoria: form.categoria || null,
      precio_venta: form.precio_venta,
      stock_actual: Number(form.stock_actual) || 0,
      stock_minimo: Number(form.stock_minimo) || 0,
    };
    try {
      if (editandoId) await api.put(`/api/productos/${editandoId}`, cuerpo);
      else await api.post("/api/productos", cuerpo);
      setMostrarForm(false);
      setMensaje({ tipo: "ok", texto: "✓ Producto guardado" });
      cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err?.response?.data?.detail || "No se pudo guardar." });
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarCambioActivo() {
    const p = confirmar;
    setConfirmar(null);
    try {
      await api.put(`/api/productos/${p.id}`, { activo: !p.activo });
      setMensaje({ tipo: "ok", texto: p.activo ? "✓ Producto oculto" : "✓ Producto visible de nuevo" });
      cargar();
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudo cambiar el estado del producto." });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-cafe">Productos</h1>
        {esAdmin && (
          <button className="btn btn-ok" onClick={abrirNuevo}>+ Agregar producto</button>
        )}
      </div>
      <p className="text-gray-500 -mt-3">Lo que vendes en tu cafetería. Escribe el nombre y el precio.</p>

      {mensaje && !mostrarForm && (
        <div className={`rounded-xl px-4 py-2 font-semibold ${
          mensaje.tipo === "ok" ? "bg-green-100 text-bien" : "bg-red-100 text-mal"
        }`}>{mensaje.texto}</div>
      )}

      {mostrarForm && esAdmin && (
        <form onSubmit={guardar} className="card p-5 flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{editandoId ? "Editar producto" : "Nuevo producto"}</h2>
          {mensaje && (
            <div className={`rounded-xl px-4 py-2 font-semibold ${
              mensaje.tipo === "ok" ? "bg-green-100 text-bien" : "bg-red-100 text-mal"
            }`}>{mensaje.texto}</div>
          )}
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-semibold text-gray-700">Nombre</span>
              <input className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
                value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required autoFocus />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-gray-700">Precio (S/)</span>
              <input type="number" step="0.01" min="0.01"
                className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
                value={form.precio_venta} onChange={(e) => setForm({ ...form, precio_venta: e.target.value })} required />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-3">
              <span className="font-semibold text-gray-700">Categoría (opcional, para ordenar)</span>
              <input className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
                placeholder="Ej. Bebidas, Comidas, Postres"
                value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-gray-700">Stock Inicial</span>
              <input type="number" min="0" step="0.01"
                className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
                value={form.stock_actual} onChange={(e) => setForm({ ...form, stock_actual: e.target.value })} required />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-semibold text-gray-700">Stock Mínimo (Alerta)</span>
              <input type="number" min="0" step="0.01"
                className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
                value={form.stock_minimo} onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })} required />
            </label>
          </div>
          <div className="flex gap-3">
            <button className="btn btn-ok" disabled={guardando}>{guardando ? "Guardando..." : "Guardar"}</button>
            <button type="button" className="btn bg-gray-300 !text-gray-700" onClick={() => setMostrarForm(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {productos.length === 0 ? (
        <div className="card p-8 text-center text-gray-500">
          <p className="text-lg">Aún no tienes productos.</p>
          {esAdmin && <button className="btn btn-ok mt-4" onClick={abrirNuevo}>Agregar el primero</button>}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-crema text-gray-700">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Precio</th>
                {esAdmin && <th className="px-4 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id} className={`border-t ${!p.activo ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3 font-semibold">{p.nombre}</td>
                  <td className="px-4 py-3">{p.categoria || "—"}</td>
                  <td className="px-4 py-3 font-semibold text-cafe">{soles(p.precio_venta)}</td>
                  {esAdmin && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => abrirEditar(p)} className="text-cafe font-semibold hover:underline mr-4">Editar</button>
                      <button onClick={() => setConfirmar(p)} className="text-gray-500 font-semibold hover:underline">
                        {p.activo ? "Ocultar" : "Mostrar"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirmar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full flex flex-col gap-4 text-center">
            <div className="text-4xl">{confirmar.activo ? "👁️🗨️" : "✅"}</div>
            <p className="text-lg">
              {confirmar.activo
                ? `¿Ocultar "${confirmar.nombre}"? Ya no aparecerá en el punto de venta.`
                : `¿Volver a mostrar "${confirmar.nombre}" en el punto de venta?`}
            </p>
            <div className="flex gap-3 justify-center">
              <button className={`btn ${confirmar.activo ? "btn-peligro" : "btn-ok"}`} onClick={confirmarCambioActivo}>
                {confirmar.activo ? "Sí, ocultar" : "Sí, mostrar"}
              </button>
              <button className="btn bg-gray-300 !text-gray-700" onClick={() => setConfirmar(null)}>No</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
