import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      await login(usuario.trim(), password);
      navigate("/");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          "No pudimos iniciar sesión. Revisa tu conexión e inténtalo otra vez."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md animar">
        {/* Marca */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-espresso text-4xl shadow-lg mb-3">
            ☕
          </div>
          <h1 className="text-4xl font-bold text-espresso">CaféControl</h1>
          <p className="text-cafe mt-1 font-medium">Tu cafetería, bajo control</p>
        </div>

        <form onSubmit={manejarEnvio} className="card p-7 flex flex-col gap-5">
          {error && (
            <div className="bg-red-50 text-mal rounded-xl px-4 py-3 text-center font-semibold border border-red-100">
              ✕ {error}
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-espresso">Usuario</span>
            <input className="input" value={usuario}
              onChange={(e) => setUsuario(e.target.value)} autoFocus required />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-espresso">Contraseña</span>
            <input type="password" className="input" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </label>

          <button type="submit" className="btn btn-primary w-full !py-3.5 !text-lg" disabled={enviando}>
            {enviando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
