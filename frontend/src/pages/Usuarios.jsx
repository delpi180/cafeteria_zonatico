import { useEffect, useState } from "react";
import api from "../api/axios";

const VACIO = { nombre: "", usuario: "", password: "", rol: "cajero" };

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [mensaje, setMensaje] = useState(null); // {tipo:'ok'|'error', texto}
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  async function cargar() {
    try {
      const r = await api.get("/api/usuarios");
      setUsuarios(r.data);
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar los usuarios." });
    }
  }
  useEffect(() => {
    cargar();
  }, []);

  async function crear(e) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      await api.post("/api/usuarios", form);
      setForm(VACIO);
      setMensaje({ tipo: "ok", texto: "✓ Usuario creado" });
      cargar();
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: err?.response?.data?.detail || "No se pudo crear el usuario.",
      });
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarCambioActivo() {
    const u = confirmar;
    setConfirmar(null);
    try {
      await api.put(`/api/usuarios/${u.id}`, { activo: !u.activo });
      setMensaje({ tipo: "ok", texto: u.activo ? "✓ Usuario desactivado" : "✓ Usuario activado" });
      cargar();
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudo cambiar el estado del usuario." });
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <h1 className="text-3xl font-bold text-cafe">Usuarios</h1>

      <form onSubmit={crear} className="card p-5 flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Agregar usuario</h2>
        {mensaje && (
          <div
            className={`rounded-xl px-4 py-2 font-semibold ${
              mensaje.tipo === "ok"
                ? "bg-green-100 text-bien"
                : "bg-red-100 text-mal"
            }`}
          >
            {mensaje.texto}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
            placeholder="Nombre completo"
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            required
          />
          <input
            className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
            placeholder="Usuario para entrar"
            value={form.usuario}
            onChange={(e) => setForm({ ...form, usuario: e.target.value })}
            required
          />
          <input
            type="password"
            className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
            placeholder="Contraseña"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <select
            className="border-2 border-gray-200 rounded-xl px-4 py-3 text-lg"
            value={form.rol}
            onChange={(e) => setForm({ ...form, rol: e.target.value })}
          >
            <option value="cajero">Cajero (solo vende)</option>
            <option value="admin">Administrador (ve todo)</option>
          </select>
        </div>
        <button className="btn btn-ok self-start" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar usuario"}
        </button>
      </form>

      <div className="card overflow-hidden">
        {usuarios.length === 0 ? (
          <p className="p-6 text-gray-500">Aún no hay usuarios.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-crema text-gray-700">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="px-4 py-3">{u.nombre}</td>
                  <td className="px-4 py-3">{u.usuario}</td>
                  <td className="px-4 py-3 capitalize">{u.rol}</td>
                  <td className="px-4 py-3">
                    {u.activo ? (
                      <span className="text-bien font-semibold">● Activo</span>
                    ) : (
                      <span className="text-mal font-semibold">● Inactivo</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setConfirmar(u)}
                      className="text-cafe font-semibold hover:underline"
                    >
                      {u.activo ? "Desactivar" : "Activar"}
                    </button>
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
            <div className="text-4xl">{confirmar.activo ? "⚠️" : "✅"}</div>
            <p className="text-lg">
              {confirmar.activo
                ? `¿Desactivar a "${confirmar.nombre}"? Ya no podrá iniciar sesión.`
                : `¿Activar a "${confirmar.nombre}"?`}
            </p>
            <div className="flex gap-3 justify-center">
              <button className={`btn ${confirmar.activo ? "btn-peligro" : "btn-ok"}`} onClick={confirmarCambioActivo}>
                {confirmar.activo ? "Sí, desactivar" : "Sí, activar"}
              </button>
              <button className="btn bg-gray-300 !text-gray-700" onClick={() => setConfirmar(null)}>No</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
