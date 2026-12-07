import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Ventas reales contra meta, mes a mes.
export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const y = sp.get("year");
    const region = sp.get("region");
    const values: unknown[] = [];
    const condR: string[] = [];
    const condM: string[] = [];
    if (y && /^\d{4}$/.test(y)) {
      values.push(Number(y));
      condR.push(`EXTRACT(YEAR FROM f.order_date) = $${values.length}`);
      condM.push(`t.year = $${values.length}`);
    }
    if (region && region !== "ALL") {
      values.push(region);
      condR.push(`sp.region = (SELECT zone FROM retail_scope_rd.dim_city WHERE region = $${values.length} LIMIT 1)`);
      condM.push(`sp.region = (SELECT zone FROM retail_scope_rd.dim_city WHERE region = $${values.length} LIMIT 1)`);
    }
    const donde = (c: string[]) => (c.length ? `WHERE ${c.join(" AND ")}` : "");

    const result = await consultar(
      `
      WITH r AS (
        SELECT date_trunc('month', f.order_date)::date AS mes, SUM(f.net_amount) AS real
        FROM retail_scope_rd.fact_orders f
        JOIN retail_scope_rd.dim_salesperson sp ON sp.salesperson_id = f.salesperson_id
        ${donde(condR)} GROUP BY 1),
      m AS (
        SELECT make_date(t.year, t.month, 1) AS mes, SUM(t.target_amount) AS meta
        FROM retail_scope_rd.fact_targets t
        JOIN retail_scope_rd.dim_salesperson sp ON sp.salesperson_id = t.salesperson_id
        ${donde(condM)} GROUP BY 1)
      SELECT to_char(COALESCE(r.mes, m.mes), 'YYYY-MM-DD') AS mes, COALESCE(r.real, 0) AS real, COALESCE(m.meta, 0) AS meta
      FROM r FULL JOIN m ON r.mes = m.mes ORDER BY 1`,
      values,
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
