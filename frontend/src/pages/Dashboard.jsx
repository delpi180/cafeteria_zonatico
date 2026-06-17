import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import api from "../api/axios";
import { useAuth } from "../auth/AuthContext";
import { soles } from "../lib/format";

const RANGOS = [
  { v: "hoy", t: "Hoy" },
  { v: "semana", t: "Semana" },
  { v: "mes", t: "Mes" },
];
const METODO_TXT = { efectivo: "Efectivo", yape_plin: "Yape/Plin", tarjeta: "Tarjeta" };
const COLORES = ["#6f4e37", "#16a34a", "#ca8a04"];

export default function Dashboard() {
  const { usuario, esAdmin } = useAuth();
  const [rango, setRango] = useState("hoy");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [alertasStock, setAlertasStock] = useState([]);
  
  // Meta de ventas
  const [metaDiaria, setMetaDiaria] = useState(() => Number(localStorage.getItem("meta_diaria") || "500"));
  const [editandoMeta, setEditandoMeta] = useState(false);
  const [inputMeta, setInputMeta] = useState("");

  useEffect(() => {
    if (!esAdmin) return;
    setData(null);
    setError(null);
    
    api.get(`/api/reportes/dashboard?rango=${rango}`)
      .then((r) => setData(r.data))
      .catch(() => setError("No se pudo cargar la información. Intenta de nuevo."));
      
    // Cargar productos para verificar stock
    api.get("/api/productos")
      .then((r) => {
        const bajos = r.data.filter(p => Number(p.stock_actual) <= Number(p.stock_minimo));
        setAlertasStock(bajos);
      })
      .catch(() => {});
  }, [rango, esAdmin]);

  function guardarMeta(e) {
    e.preventDefault();
    const n = Number(inputMeta);
    if (!isNaN(n) && n > 0) {
      setMetaDiaria(n);
      localStorage.setItem("meta_diaria", String(n));
      setEditandoMeta(false);
    }
  }

  // Vista simple para cajero: sin finanzas.
  if (!esAdmin) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold text-cafe">¡Hola, {usuario?.nombre}! 👋</h1>
        <Link to="/vender" className="btn btn-ok self-start !text-2xl !py-4">🛒 Ir a vender</Link>
      </div>
    );
  }

  const gananciaPos = data && data.ganancia >= 0;

  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  
  const metaPeriodo = rango === "hoy" ? metaDiaria : rango === "semana" ? metaDiaria * 7 : metaDiaria * 30;
  const porcentaje = data && metaPeriodo > 0 ? Math.min(100, Math.round((Number(data.total_ventas) / metaPeriodo) * 100)) : 0;
  const strokeDashoffset = circumference - (porcentaje / 100) * circumference;
  const colorProgreso = porcentaje >= 100 ? "#16a34a" : "#6f4e37";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-cafe">Inicio</h1>
        <div className="flex gap-2">
          {RANGOS.map((r) => (
            <button key={r.v} onClick={() => setRango(r.v)}
              className={`px-4 py-2 rounded-full font-semibold ${
                rango === r.v ? "bg-cafe text-white" : "bg-white border text-gray-600"
              }`}>{r.t}</button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="card p-8 text-center">
          <p className="text-mal font-semibold">{error}</p>
          <button className="btn btn-primary mt-4" onClick={() => { setError(null); setData(null); api.get(`/api/reportes/dashboard?rango=${rango}`).then(r => setData(r.data)).catch(() => setError("No se pudo cargar la información.")); }}>Reintentar</button>
        </div>
      ) : !data ? (
        <div className="flex items-center justify-center py-12 gap-3 text-gray-400">
          <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
          <span className="text-lg">Cargando...</span>
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-4">
            {/* Métricas e Inventario */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="card p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-100 grid place-items-center text-xl shrink-0">💰</div>
                  <div className="min-w-0">
                    <div className="text-gray-400 text-xs font-semibold">Ventas</div>
                    <div className="text-xl font-bold text-bien truncate">{soles(data.total_ventas)}</div>
                  </div>
                </div>
                <div className="card p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-100 grid place-items-center text-xl shrink-0">🛍️</div>
                  <div className="min-w-0">
                    <div className="text-gray-400 text-xs font-semibold">Gasto en insumos</div>
                    <div className="text-xl font-bold text-mal truncate">{soles(data.total_compras)}</div>
                  </div>
                </div>
                <div className="card p-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl grid place-items-center text-xl shrink-0 ${gananciaPos ? "bg-green-100" : "bg-red-100"}`}>
                    {gananciaPos ? "📈" : "📉"}
                  </div>
                  <div className="min-w-0">
                    <div className="text-gray-400 text-xs font-semibold">Ganancia</div>
                    <div className={`text-xl font-bold truncate ${gananciaPos ? "text-bien" : "text-mal"}`}>
                      {soles(data.ganancia)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Alertas de Inventario */}
              <div className="card p-5 flex flex-col gap-3">
                <h3 className="font-bold text-lg flex items-center gap-2 text-espresso">
                  <span>📦</span> Alertas de Inventario
                </h3>
                {alertasStock.length === 0 ? (
                  <p className="text-bien font-semibold flex items-center gap-1.5 bg-green-50 p-3 rounded-xl">
                    <span>✓</span> Todo el inventario está al día. ¡Buen trabajo!
                  </p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                    {alertasStock.map(p => {
                      const stockVal = Number(p.stock_actual);
                      const sinStock = stockVal <= 0;
                      return (
                        <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl border border-latte/10 bg-crema/20">
                          <span className="font-bold text-espresso">{p.nombre}</span>
                          <div className="flex items-center gap-2">
                            {sinStock ? (
                              <span className="text-xs font-bold text-mal bg-red-100 px-2 py-0.5 rounded-md">Agotado (0)</span>
                            ) : (
                              <span className="text-xs font-bold text-amber-700 bg-yellow-100 px-2 py-0.5 rounded-md">Bajo ({parseFloat(stockVal)})</span>
                            )}
                            <Link to="/inventario" className="text-xs font-bold text-cafe hover:underline">Reponer</Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Meta del día (anillo de progreso) */}
            <div className="card p-5 flex flex-col items-center justify-center text-center gap-3">
              <h3 className="font-bold text-espresso text-lg">
                Meta de {rango === "hoy" ? "Hoy" : rango === "semana" ? "la Semana" : "el Mes"}
              </h3>
              
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    className="stroke-gray-100"
                    strokeWidth={strokeWidth}
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke={colorProgreso}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-espresso">{porcentaje}%</span>
                  <span className="text-[10px] text-gray-400 uppercase font-bold">Completado</span>
                </div>
              </div>

              <div className="flex flex-col gap-1 w-full">
                <div className="flex items-center justify-center gap-1.5">
                  {editandoMeta ? (
                    <form onSubmit={guardarMeta} className="flex gap-1 items-center">
                      <input
                        type="number"
                        className="border rounded-lg px-2 py-1 w-20 text-center text-sm font-bold outline-none focus:border-cafe"
                        value={inputMeta}
                        onChange={(e) => setInputMeta(e.target.value)}
                        autoFocus
                        required
                        min="1"
                      />
                      <button className="text-green-600 font-bold hover:scale-110">✓</button>
                      <button type="button" className="text-red-600 font-bold hover:scale-110" onClick={() => setEditandoMeta(false)}>✕</button>
                    </form>
                  ) : (
                    <>
                      <span className="text-gray-500 text-sm">Objetivo: <span className="font-bold text-espresso">{soles(metaPeriodo)}</span></span>
                      <button
                        onClick={() => { setInputMeta(String(metaDiaria)); setEditandoMeta(true); }}
                        className="text-gray-400 hover:text-cafe text-xs"
                        title="Cambiar meta"
                      >
                        ✏️
                      </button>
                    </>
                  )}
                </div>
                <div className="text-cafe font-semibold text-sm">
                  {porcentaje >= 100 ? (
                    <span className="text-bien font-bold flex items-center justify-center gap-1">
                      🎉 ¡Meta lograda!
                    </span>
                  ) : (
                    <span>Faltan {soles(metaPeriodo - data.total_ventas)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="card p-4">
              <h3 className="font-bold mb-3">Tendencia de ventas</h3>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.tendencia}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="fecha" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => soles(v)} />
                  <Line type="monotone" dataKey="total" stroke="#6f4e37" strokeWidth={3} name="Ventas" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-4">
              <h3 className="font-bold mb-3">Productos más vendidos</h3>
              {data.top_productos.length === 0 ? (
                <p className="text-gray-500">Sin ventas en el período.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data.top_productos}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="cantidad" fill="#16a34a" name="Cantidad" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card p-4">
              <h3 className="font-bold mb-3">Ventas por método de pago</h3>
              {data.por_metodo.length === 0 ? (
                <p className="text-gray-500">Sin ventas en el período.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={data.por_metodo} dataKey="total" nameKey="metodo"
                      cx="50%" cy="50%" outerRadius={80}
                      label={(e) => METODO_TXT[e.metodo] || e.metodo}>
                      {data.por_metodo.map((_, i) => (
                        <Cell key={i} fill={COLORES[i % COLORES.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => soles(v)} />
                    <Legend formatter={(v) => METODO_TXT[v] || v} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
