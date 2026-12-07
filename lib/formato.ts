// Formatos de números para toda la plataforma (pesos mexicanos).

const aNumero = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
};

// Monto completo con centavos: $39,368,190.00
export function dinero(valor: unknown) {
  return aNumero(valor).toLocaleString("es-MX", { style: "currency", currency: "MXN", currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Igual que dinero (se conserva el nombre por compatibilidad)
export const dineroCompleto = dinero;

// Versión corta solo para ejes de gráficas y celdas pequeñas: $14.9M, $850mil
export function dineroCorto(valor: unknown) {
  const n = aNumero(valor);
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(abs < 10_000 ? 1 : 0)}k`;
  return `$${Math.round(n).toLocaleString("es-MX")}`;
}

// Valor del año anterior a partir del crecimiento % o de la diferencia en puntos.
export const previoPorCrecimiento = (actual: unknown, pct: unknown) => aNumero(actual) / (1 + aNumero(pct) / 100);
export const previoPorDiferencia = (actual: unknown, dif: unknown) => aNumero(actual) - aNumero(dif);
export function textoAnterior(anio: unknown, valor: string) {
  const y = String(anio);
  return /^\d{4}$/.test(y) ? `${Number(y) - 1}: ${valor}` : `Año anterior: ${valor}`;
}

export function numero(valor: unknown) {
  return Math.round(aNumero(valor)).toLocaleString("es-MX");
}

export function porcentaje(valor: unknown, decimales = 1) {
  return `${aNumero(valor).toFixed(decimales)} %`;
}

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Acepta "2024-03-01T00:00:00.000Z" o un número de mes (1-12). Sin desfase por zona horaria.
export function mesCorto(valor: unknown) {
  if (typeof valor === "number" || /^\d{1,2}$/.test(String(valor))) return MESES_CORTOS[(Number(valor) - 1 + 12) % 12];
  const m = Number(String(valor).slice(5, 7));
  return MESES_CORTOS[(m - 1 + 12) % 12];
}

export function mesConAnio(valor: unknown) {
  const s = String(valor);
  return `${mesCorto(s)} ${s.slice(2, 4)}`;
}

export const aNum = aNumero;
