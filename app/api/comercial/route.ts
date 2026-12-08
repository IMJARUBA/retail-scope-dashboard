import { NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Venta real de 2026 contra presupuesto, forecast y año anterior, por mes, canal y marca.
export async function GET() {
  try {
    const r = await consultar(`
      WITH ventas AS (
        SELECT EXTRACT(MONTH FROM f.order_date)::int AS mes, EXTRACT(YEAR FROM f.order_date)::int AS anio, f.distributor_id, b.brand,
               SUM(f.units_sold) AS piezas, SUM(f.net_amount) AS pesos
        FROM demo_category.fact_orders f
        JOIN demo_category.product_brand b ON b.product_id = f.product_id
        WHERE f.order_date >= DATE '2025-01-01'
        GROUP BY 1, 2, 3, 4
      )
      SELECT EXTRACT(MONTH FROM p.month)::int AS mes, d.distributor_name AS canal, p.brand AS marca,
             COALESCE(a.piezas, 0)::float AS actual_piezas, COALESCE(a.pesos, 0)::float AS actual_pesos,
             p.budget_units::float AS ppto_piezas, p.budget_amount::float AS ppto_pesos,
             p.forecast_units::float AS fcst_piezas, p.forecast_amount::float AS fcst_pesos,
             COALESCE(x.piezas, 0)::float AS aa_piezas, COALESCE(x.pesos, 0)::float AS aa_pesos
      FROM demo_category.sales_plan p
      JOIN demo_category.dim_distributor d ON d.distributor_id = p.distributor_id
      LEFT JOIN ventas a ON a.anio = 2026 AND a.mes = EXTRACT(MONTH FROM p.month) AND a.distributor_id = p.distributor_id AND a.brand = p.brand
      LEFT JOIN ventas x ON x.anio = 2025 AND x.mes = EXTRACT(MONTH FROM p.month) AND x.distributor_id = p.distributor_id AND x.brand = p.brand
    `);
    return NextResponse.json({ filas: r.rows });
  } catch (e) {
    console.error("comercial:", e);
    return NextResponse.json({ error: "No se pudo leer la información comercial" }, { status: 500 });
  }
}
