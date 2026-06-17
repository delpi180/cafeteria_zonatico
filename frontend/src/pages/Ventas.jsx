import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../auth/AuthContext";
import { soles, fechaLima } from "../lib/format";

const METODO_TXT = { efectivo: "Efectivo", yape_plin: "Yape / Plin", tarjeta: "Tarjeta" };

export default function Ventas() {
  const { esAdmin } = useAuth();
  const [ventas, setVentas] = useState([]);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [confirmar, setConfirmar] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  async function cargar() {
    try {
      const params = {};
      if (desde) params.desde = `${desde}T00:00:00`;
      if (hasta) params.hasta = `${hasta}T23:59:59`;
      const r = await api.get("/api/ventas", { params });
      setVentas(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar las ventas." });
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  async function anular() {
    const id = confirmar.id;
    setConfirmar(null);
    try {
      await api.post(`/api/ventas/${id}/anular`);
      setMensaje({ tipo: "ok", texto: "✓ Venta anulada" });
      setDetalle(null);
      cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err?.response?.data?.detail || "No se pudo anular." });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold text-cafe">Ventas</h1>

      {mensaje && (
        <div className={`rounded-xl px-4 py-2 font-semibold ${
          mensaje.tipo === "ok" ? "bg-green-100 text-bien" : "bg-red-100 text-mal"
        }`}>{mensaje.texto}</div>
      )}

      <div className="card p-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-gray-700">Desde</span>
          <input type="date" className="border-2 border-gray-200 rounded-xl px-3 py-2"
            value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-gray-700">Hasta</span>
          <input type="date" className="border-2 border-gray-200 rounded-xl px-3 py-2"
            value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <button className="btn btn-primary" onClick={cargar}>Buscar</button>
        {(desde || hasta) && (
          <button className="btn bg-gray-300 !text-gray-700"
            onClick={async () => { setDesde(""); setHasta(""); const r = await api.get("/api/ventas"); setVentas(r.data); }}>Limpiar</button>
        )}
      </div>

      {ventas.length === 0 ? (
        <div className="card p-8 text-center text-gray-500">No hay ventas en este rango.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-crema text-gray-700">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => (
                <tr key={v.id} className={`border-t ${v.estado === "anulada" ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3">{fechaLima(v.fecha)}</td>
                  <td className="px-4 py-3">{METODO_TXT[v.metodo_pago]}</td>
                  <td className="px-4 py-3 font-semibold">{soles(v.total)}</td>
                  <td className="px-4 py-3">
                    {v.estado === "completada"
                      ? <span className="text-bien font-semibold">✓ Completada</span>
                      : <span className="text-mal font-semibold">✕ Anulada</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setDetalle(v)} className="text-cafe font-semibold hover:underline">Ver detalle</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detalle && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setDetalle(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold">Venta #{detalle.id}</h2>
            <p className="text-gray-500">{fechaLima(detalle.fecha)} · {METODO_TXT[detalle.metodo_pago]}</p>
            <div className="flex flex-col gap-1 border-y py-3">
              {detalle.items.map((i) => (
                <div key={i.id} className="flex justify-between">
                  <span>{Number(i.cantidad)} × {i.producto_nombre}</span>
                  <span className="font-semibold">{soles(i.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xl font-bold">
              <span>Total</span>
              <span className="text-cafe">{soles(detalle.total)}</span>
            </div>
            <div className="flex gap-2 mt-2">
              {esAdmin && detalle.estado === "completada" && (
                <button className="btn btn-peligro" onClick={() => setConfirmar(detalle)}>Anular venta</button>
              )}
              <button className="btn bg-gray-300 !text-gray-700 ml-auto" onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {confirmar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full flex flex-col gap-4 text-center">
            <div className="text-4xl">⚠️</div>
            <p className="text-lg">¿Seguro que quieres anular esta venta?</p>
            <div className="flex gap-3 justify-center">
              <button className="btn btn-peligro" onClick={anular}>Sí, anular</button>
              <button className="btn bg-gray-300 !text-gray-700" onClick={() => setConfirmar(null)}>No</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
