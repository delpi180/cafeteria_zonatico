import { useState } from "react";
import api from "../api/axios";
import { soles } from "../lib/format";

function hace(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Lima" });
}
function hoyISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
}

export default function Reportes() {
  const [desde, setDesde] = useState(hace(29));
  const [hasta, setHasta] = useState(hoyISO());
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  async function consultar() {
    setCargando(true);
    setMensaje(null);
    try {
      const r = await api.get(`/api/reportes/finanzas?desde=${desde}&hasta=${hasta}`);
      setData(r.data);
    } catch {
      setMensaje("No se pudo cargar el reporte.");
    } finally {
      setCargando(false);
    }
  }

  async function exportar() {
    try {
      const r = await api.get(`/api/reportes/exportar?desde=${desde}&hasta=${hasta}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `reporte_${desde}_${hasta}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMensaje("No se pudo exportar.");
    }
  }

  const gananciaPos = data && data.ganancia >= 0;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold text-cafe">Reportes</h1>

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
        <button className="btn btn-primary" onClick={consultar} disabled={cargando}>
          {cargando ? "Cargando..." : "Ver reporte"}
        </button>
        <button className="btn btn-ok" onClick={exportar} disabled={!data}>⬇ Exportar a Excel/CSV</button>
      </div>

      {mensaje && (
        <div className="rounded-xl px-4 py-2 font-semibold bg-red-100 text-mal">{mensaje}</div>
      )}

      {data && (
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="card p-5">
            <div className="text-gray-500">Ventas del período</div>
            <div className="text-3xl font-bold text-bien">{soles(data.total_ventas)}</div>
          </div>
          <div className="card p-5">
            <div className="text-gray-500">Gasto en insumos</div>
            <div className="text-3xl font-bold text-mal">{soles(data.total_compras)}</div>
          </div>
          <div className="card p-5">
            <div className="text-gray-500">Ganancia</div>
            <div className={`text-3xl font-bold ${gananciaPos ? "text-bien" : "text-mal"}`}>
              {gananciaPos ? "📈 " : "📉 "}{soles(data.ganancia)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
