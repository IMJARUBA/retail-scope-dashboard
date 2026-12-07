import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Resumen por zona: ventas, margen, tiendas, clientes, pedidos y crecimiento contra el año anterior.
export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const y = sp.get("year");
    const anio = y && /^\d{4}$/.test(y) ? Number(y) : null;
    const dist = sp.get("distributor");
    const values: unknown[] = [];
    const cond: string[] = [];
    let actual = "true";
    let previo = "false";

    if (dist && dist !== "ALL") {
      values.push(dist);
      cond.push(`d.distributor_name = $${values.length}`);
    }
    if (anio) {
      values.push(anio, anio - 1);
      const a = values.length - 1;
      cond.push(`EXTRACT(YEAR FROM f.order_date) IN ($${a}, $${a + 1})`);
      actual = `EXTRACT(YEAR FROM f.order_date) = $${a}`;
      previo = `EXTRACT(YEAR FROM f.order_date) = $${a + 1}`;
    }

    const result = await consultar(
      `
      SELECT c.region AS zona,
        SUM(f.net_amount) FILTER (WHERE ${actual}) AS ventas,
        SUM(f.margin_amount) FILTER (WHERE ${actual}) AS margen,
        SUM(f.net_amount) FILTER (WHERE ${previo}) AS ventas_anterior,
        COUNT(DISTINCT f.store_id) FILTER (WHERE ${actual}) AS tiendas,
        COUNT(DISTINCT f.customer_id) FILTER (WHERE ${actual}) AS clientes,
        COUNT(DISTINCT f.order_id) FILTER (WHERE ${actual}) AS pedidos
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
      LEFT JOIN retail_scope_rd.dim_distributor d ON f.distributor_id = d.distributor_id
      ${cond.length ? `WHERE ${cond.join(" AND ")}` : ""}
      GROUP BY c.region ORDER BY ventas DESC NULLS LAST`,
      values,
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
