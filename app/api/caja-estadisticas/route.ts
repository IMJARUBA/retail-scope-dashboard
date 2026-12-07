import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import { leerFiltros } from "@/lib/filtros";

// Datos para diagramas de caja: ?por=canal (ticket por compra) o ?por=categoria (valor de cada línea vendida).
export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const { where, values } = leerFiltros(sp, { fecha: "f.order_date", region: "c.region", distribuidor: "d.distributor_name" });
    const joins = `
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
      LEFT JOIN retail_scope_rd.dim_distributor d ON f.distributor_id = d.distributor_id`;
    const porCanal = sp.get("por") !== "categoria";
    const origen = porCanal
      ? `SELECT ch.channel_group AS g, SUM(f.net_amount) AS v ${joins}
         JOIN retail_scope_rd.dim_channel ch ON f.channel_id = ch.channel_id
         ${where} GROUP BY ch.channel_group, f.order_id`
      : `SELECT cat.category_name AS g, f.net_amount AS v ${joins}
         JOIN retail_scope_rd.dim_product p ON f.product_id = p.product_id
         JOIN retail_scope_rd.dim_category cat ON p.category_id = cat.category_id
         ${where}`;
    const r = await consultar(
      `WITH t AS (${origen})
       SELECT g AS grupo, COUNT(*)::int AS n,
              percentile_cont(0.05) WITHIN GROUP (ORDER BY v) AS p5,
              percentile_cont(0.25) WITHIN GROUP (ORDER BY v) AS p25,
              percentile_cont(0.5) WITHIN GROUP (ORDER BY v) AS p50,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY v) AS p75,
              percentile_cont(0.95) WITHIN GROUP (ORDER BY v) AS p95
       FROM t GROUP BY g ORDER BY p50 DESC`,
      values,
    );
    return NextResponse.json(r.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
