// Lee los filtros del tablero (año, región, distribuidor) y arma las condiciones SQL
// siempre con parámetros ($1, $2...): nunca se pega texto del usuario dentro de la consulta.

export type FiltrosSQL = { where: string; values: unknown[]; anio: number | null };

type Alias = { fecha?: string; region?: string; distribuidor?: string };
type Usar = { anio?: boolean; region?: boolean; distribuidor?: boolean };

export function leerFiltros(sp: URLSearchParams, alias: Alias, usar: Usar = { anio: true, region: true, distribuidor: true }): FiltrosSQL {
  const cond: string[] = [];
  const values: unknown[] = [];
  let anio: number | null = null;

  const y = sp.get("year");
  if (usar.anio && alias.fecha && y && /^\d{4}$/.test(y)) {
    anio = Number(y);
    values.push(anio);
    cond.push(`EXTRACT(YEAR FROM ${alias.fecha}) = $${values.length}`);
  }
  const r = sp.get("region");
  if (usar.region && alias.region && r && r !== "ALL") {
    values.push(r);
    cond.push(`${alias.region} = $${values.length}`);
  }
  const d = sp.get("distributor");
  if (usar.distribuidor && alias.distribuidor && d && d !== "ALL") {
    values.push(d);
    cond.push(`${alias.distribuidor} = $${values.length}`);
  }
  return { where: cond.length ? `WHERE ${cond.join(" AND ")}` : "", values, anio };
}
