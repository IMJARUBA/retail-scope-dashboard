import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import { leerFiltros } from "@/lib/filtros";

// Cuánto sumó o restó cada categoría entre el año anterior y el año elegido (solo con un año numérico).
export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const y = sp.get("year");
    if (!y || !/^\d{4}$/.test(y)) return NextResponse.json([]);
    const { where, values } = leerFiltros(sp, { region: "c.region", distribuidor: "d.distributor_name" }, { anio: false, region: true, distribuidor: true });
    const n = values.length;
    const filtroAnio = `EXTRACT(YEAR FROM f.order_date) IN ($${n + 1}::int, $${n + 1}::int - 1)`;
    const r = await consultar(
      `SELECT cat.category_name AS categoria,
              SUM(CASE WHEN EXTRACT(YEAR FROM f.order_date) = $${n + 1}::int THEN f.net_amount ELSE 0 END) AS actual,
              SUM(CASE WHEN EXTRACT(YEAR FROM f.order_date) = $${n + 1}::int - 1 THEN f.net_amount ELSE 0 END) AS anterior
       FROM retail_scope_rd.fact_orders f
       JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
       JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
       LEFT JOIN retail_scope_rd.dim_distributor d ON f.distributor_id = d.distributor_id
       JOIN retail_scope_rd.dim_product p ON f.product_id = p.product_id
       JOIN retail_scope_rd.dim_category cat ON p.category_id = cat.category_id
       ${where ? `${where} AND` : "WHERE"} ${filtroAnio}
       GROUP BY cat.category_name ORDER BY 1`,
      [...values, Number(y)],
    );
    return NextResponse.json(r.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
