// Formato de moneda (Soles) y fechas en zona horaria de Lima.

export function soles(monto) {
  const n = Number(monto ?? 0);
  return "S/ " + n.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fechaLima(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleString("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "medium",
    timeStyle: "short",
  });
}
