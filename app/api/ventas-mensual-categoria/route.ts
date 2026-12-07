import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import { leerFiltros } from "@/lib/filtros";

// Ventas por mes y categoría (para las barras apiladas y la tendencia por categoría).
export async function GET(request: NextRequest) {
  try {
    const { where, values } = leerFiltros(new URL(request.url).searchParams, {
      fecha: "f.order_date",
      region: "c.region",
      distribuidor: "d.distributor_name",
    });
    const result = await consultar(
      `
      SELECT to_char(date_trunc('month', f.order_date), 'YYYY-MM-DD') AS mes,
             cat.category_name AS categoria,
             SUM(f.net_amount) AS ventas
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
      JOIN retail_scope_rd.dim_product p ON f.product_id = p.product_id
      JOIN retail_scope_rd.dim_category cat ON p.category_id = cat.category_id
      LEFT JOIN retail_scope_rd.dim_distributor d ON f.distributor_id = d.distributor_id
      ${where}
      GROUP BY 1, 2 ORDER BY 1, 2`,
      values,
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
