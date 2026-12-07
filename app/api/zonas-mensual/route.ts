import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import { leerFiltros } from "@/lib/filtros";

// Ventas por zona y mes (para el mapa de calor de estacionalidad).
export async function GET(request: NextRequest) {
  try {
    const { where, values } = leerFiltros(
      new URL(request.url).searchParams,
      { fecha: "f.order_date", distribuidor: "d.distributor_name" },
      { anio: true, region: false, distribuidor: true },
    );
    const result = await consultar(
      `
      SELECT c.region AS zona, EXTRACT(MONTH FROM f.order_date)::int AS mes, SUM(f.net_amount) AS ventas
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c ON s.city_id = c.city_id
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
