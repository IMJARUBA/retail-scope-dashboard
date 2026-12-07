import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Ventas, meta y cumplimiento por vendedor (año y región; la meta no se divide por distribuidor).
export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const y = sp.get("year");
    const anio = y && /^\d{4}$/.test(y) ? Number(y) : null;
    const region = sp.get("region");
    const values: unknown[] = [];
    const cond: string[] = [];
    const p = (v: unknown) => {
      values.push(v);
      return `$${values.length}`;
    };

    const pAnio = anio ? p(anio) : null;
    const pPrev = anio ? p(anio - 1) : null;
    const filtroVentas = pAnio ? `WHERE EXTRACT(YEAR FROM f.order_date) = ${pAnio}` : "";
    const filtroPrev = pPrev ? `WHERE EXTRACT(YEAR FROM f.order_date) = ${pPrev}` : "WHERE false";
    const filtroMeta = pAnio ? `WHERE t.year = ${pAnio}` : "";
    if (region && region !== "ALL") cond.push(`sp.region = (SELECT zone FROM retail_scope_rd.dim_city WHERE region = ${p(region)} LIMIT 1)`);

    const result = await consultar(
      `
      WITH v AS (
        SELECT f.salesperson_id AS id, SUM(f.net_amount) AS ventas, SUM(f.margin_amount) AS margen,
               COUNT(DISTINCT f.order_id) AS pedidos, COUNT(DISTINCT f.customer_id) AS clientes
        FROM retail_scope_rd.fact_orders f ${filtroVentas} GROUP BY 1),
      ant AS (
        SELECT f.salesperson_id AS id, SUM(f.net_amount) AS ventas_anterior
        FROM retail_scope_rd.fact_orders f ${filtroPrev} GROUP BY 1),
      m AS (
        SELECT t.salesperson_id AS id, SUM(t.target_amount) AS meta
        FROM retail_scope_rd.fact_targets t ${filtroMeta} GROUP BY 1)
      SELECT sp.salesperson_id AS id, sp.full_name AS nombre, sp.region,
             COALESCE(v.ventas, 0) AS ventas, COALESCE(m.meta, 0) AS meta,
             COALESCE(v.margen, 0) AS margen, COALESCE(v.pedidos, 0) AS pedidos,
             COALESCE(v.clientes, 0) AS clientes, ant.ventas_anterior
      FROM retail_scope_rd.dim_salesperson sp
      LEFT JOIN v ON v.id = sp.salesperson_id
      LEFT JOIN ant ON ant.id = sp.salesperson_id
      LEFT JOIN m ON m.id = sp.salesperson_id
      ${cond.length ? `WHERE ${cond.join(" AND ")}` : ""}
      ORDER BY ventas DESC`,
      values,
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
