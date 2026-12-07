import { aNum, mesCorto } from "./formato";

// Convierte filas {mes, categoria, ventas} en una fila por mes con una columna por categoría.
// Devuelve también las categorías en orden alfabético (el orden fija el color de cada una).
export function pivotarMensual(filas: any[], serie = "categoria", valor = "ventas") {
  const claves = [...new Set(filas.map((f) => String(f[serie])))].sort((a, b) => a.localeCompare(b, "es"));
  const meses = [...new Set(filas.map((f) => String(f.mes)))].sort();
  const variosAnios = new Set(meses.map((m) => m.slice(0, 4))).size > 1;
  const datos = meses.map((m) => {
    const fila: Record<string, string | number> = { etiqueta: variosAnios ? `${mesCorto(m)} ${m.slice(2, 4)}` : mesCorto(m) };
    for (const k of claves) fila[k] = aNum(filas.find((f) => String(f.mes) === m && String(f[serie]) === k)?.[valor]);
    return fila;
  });
  return { datos, claves };
}
