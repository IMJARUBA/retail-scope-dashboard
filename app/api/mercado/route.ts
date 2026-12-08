import { NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Las tres fuentes que se comparan: mercado (tipo Nielsen), facturación (tipo SAP)
// y visitas a tienda (tipo Salesforce). En la demo son datos simulados.
export async function GET() {
  try {
    const [ventas, envios, visitas] = await Promise.all([
      consultar(`SELECT to_char(month, 'YYYY-MM') AS mes, category AS categoria, zone AS zona, segment AS segmento, manufacturer AS fabricante, units AS piezas, amount::float AS monto FROM demo_category.market_sales`),
      consultar(`SELECT to_char(month, 'YYYY-MM') AS mes, category AS categoria, zone AS zona, segment AS segmento, units AS piezas, invoice_amount::float AS factura FROM demo_category.erp_shipments`),
      consultar(`
        SELECT to_char(v.visit_date, 'YYYY-MM-DD') AS fecha, v.store_id AS sucursal, s.store_name AS nombre, c.zone AS zona,
               v.category AS categoria, v.compliance AS cumplimiento, v.stockouts AS agotados, v.visitor AS promotor
        FROM demo_category.crm_visits v
        JOIN demo_category.dim_store s ON s.store_id = v.store_id
        JOIN demo_category.dim_city c ON c.city_id = s.city_id`),
    ]);
    return NextResponse.json({ ventas: ventas.rows, envios: envios.rows, visitas: visitas.rows });
  } catch (e) {
    console.error("mercado:", e);
    return NextResponse.json({ error: "No se pudo leer la información de mercado" }, { status: 500 });
  }
}
