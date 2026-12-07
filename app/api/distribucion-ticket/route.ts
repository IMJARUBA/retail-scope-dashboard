import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import { leerFiltros } from "@/lib/filtros";

// Histograma del ticket: cuántas compras caen en cada rango de monto.
export async function GET(request: NextRequest) {
  try {
    const { where, values } = leerFiltros(
      new URL(request.url).searchParams,
      { fecha: "f.order_date", region: "c.region", distribuidor: "d.distributor_name" },
    );
    const base = `
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
      LEFT JOIN retail_scope_rd.dim_distributor d ON f.distributor_id = d.distributor_id
      ${where}`;
    const stats = await consultar(
      `WITH t AS (SELECT f.order_id, SUM(f.net_amount) AS v ${base} GROUP BY f.order_id)
       SELECT COUNT(*)::int AS total, MIN(v) AS minimo, AVG(v) AS promedio,
              percentile_cont(0.25) WITHIN GROUP (ORDER BY v) AS p25,
              percentile_cont(0.5) WITHIN GROUP (ORDER BY v) AS mediana,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY v) AS p75,
              percentile_cont(0.98) WITHIN GROUP (ORDER BY v) AS tope
       FROM t`,
      values,
    );
    const e = stats.rows[0];
    const lo = Number(e?.minimo ?? 0);
    let hi = Number(e?.tope ?? 0);
    if (!e || !e.total) return NextResponse.json({ bins: [], stats: null });
    if (hi <= lo) hi = lo + 1;
    const n = values.length;
    const bins = await consultar(
      `WITH t AS (SELECT f.order_id, SUM(f.net_amount) AS v ${base} GROUP BY f.order_id)
       SELECT LEAST(GREATEST(width_bucket(v, $${n + 1}::numeric, $${n + 2}::numeric, 20), 1), 20) AS bin, COUNT(*)::int AS n
       FROM t GROUP BY 1 ORDER BY 1`,
      [...values, lo, hi],
    );
    const ancho = (hi - lo) / 20;
    const mapa = new Map<number, number>(bins.rows.map((r) => [Number(r.bin), Number(r.n)]));
    return NextResponse.json({
      bins: Array.from({ length: 20 }, (_, i) => ({ desde: lo + ancho * i, hasta: lo + ancho * (i + 1), n: mapa.get(i + 1) ?? 0 })),
      stats: { total: e.total, promedio: Number(e.promedio), mediana: Number(e.mediana), p25: Number(e.p25), p75: Number(e.p75), tope: hi },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
