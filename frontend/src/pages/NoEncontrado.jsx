import { Link } from "react-router-dom";

export default function NoEncontrado() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center p-6">
      <span className="text-7xl">☕</span>
      <h1 className="text-4xl font-bold text-cafe">Página no encontrada</h1>
      <p className="text-gray-500 text-lg max-w-md">
        Parece que esta página no existe. Puede que hayas escrito mal la dirección.
      </p>
      <Link to="/" className="btn btn-primary mt-2">Volver al inicio</Link>
    </div>
  );
}
