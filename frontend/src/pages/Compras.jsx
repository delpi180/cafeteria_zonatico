import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { soles, fechaLima } from "../lib/format";

const VACIO = { descripcion: "", proveedor: "", monto: "" };

export default function Compras() {
  const [compras, setCompras] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  async function cargar() {
    try {
      const r = await api.get("/api/compras");
      setCompras(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar las compras." });
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  const total = useMemo(
    () => compras.reduce((acc, c) => acc + Number(c.monto), 0),
    [compras]
  );

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      await api.post("/api/compras", {
        descripcion: form.descripcion,
        proveedor: form.proveedor || null,
        monto: form.monto,
      });
      setForm(VACIO);
      setMensaje({ tipo: "ok", texto: "✓ Compra registrada" });
      cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err?.response?.data?.detail || "No se pudo guardar." });
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    const id = confirmar.id;
    setConfirmar(null);
    try {
      await api.delete(`/api/compras/${id}`);
      setMensaje({ tipo: "ok", texto: "✓ Compra eliminada" });
      cargar();
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudo eliminar la compra." });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold text-cafe">Compras de insumos</h1>
      <p className="text-gray-500 -mt-3">Registra lo que gastas comprando insumos (café, leche, vasos, etc.).</p>

      {mensaje && (
        <div className={`rounded-xl px-4 py-2 font-semibold ${
          mensaje.tipo === "ok" ? "bg-green-100 text-bien" : "bg-red-100 text-mal"
        }`}>{mensaje.texto}</div>
      )}

      <form onSubmit={guardar} className="card p-5 flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Registrar una compra</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-semibold text-gray-700">¿Qué compraste?</span>
            <input className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
              placeholder="Ej. Leche, café y vasos descartables"
              value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-gray-700">¿Cuánto gastaste? (S/)</span>
            <input type="number" step="0.01" min="0.01"
              className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
              value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-gray-700">Proveedor (opcional)</span>
            <input className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
              value={form.proveedor} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} />
          </label>
        </div>
        <button className="btn btn-ok self-start" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar compra"}
        </button>
      </form>

      <div className="card overflow-x-auto">
        <div className="flex items-center justify-between p-4">
          <h2 className="text-xl font-semibold">Compras registradas</h2>
          <div className="text-right">
            <div className="text-gray-500 text-sm">Total gastado (mostrado)</div>
            <div className="text-2xl font-bold text-mal">{soles(total)}</div>
          </div>
        </div>
        {compras.length === 0 ? (
          <p className="px-4 pb-4 text-gray-500">Aún no has registrado compras.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-crema text-gray-700">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Qué compró</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Monto</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {compras.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="px-4 py-3">{fechaLima(c.fecha)}</td>
                  <td className="px-4 py-3">{c.descripcion}</td>
                  <td className="px-4 py-3">{c.proveedor || "—"}</td>
                  <td className="px-4 py-3 font-semibold">{soles(c.monto)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setConfirmar(c)} className="text-mal font-semibold hover:underline">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {confirmar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full flex flex-col gap-4 text-center">
            <div className="text-4xl">⚠️</div>
            <p className="text-lg">¿Eliminar esta compra de {soles(confirmar.monto)}?</p>
            <div className="flex gap-3 justify-center">
              <button className="btn btn-peligro" onClick={eliminar}>Sí, eliminar</button>
              <button className="btn bg-gray-300 !text-gray-700" onClick={() => setConfirmar(null)}>No</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
