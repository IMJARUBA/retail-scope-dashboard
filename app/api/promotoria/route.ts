import { NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Lo que levantan los promotores en tienda: visitas, agotados y productos por caducar.
export async function GET() {
  try {
    const [tiendas, rutas, agotados, caducidad] = await Promise.all([
      consultar(`
        SELECT s.store_id AS id, s.store_name AS nombre, c.city_name AS ciudad, c.zone AS zona, c.latitude::float AS lat, c.longitude::float AS lng,
               (SELECT AVG(v.compliance)::float FROM demo_category.crm_visits v WHERE v.store_id = s.store_id) AS cumplimiento
        FROM demo_category.dim_store s JOIN demo_category.dim_city c ON c.city_id = s.city_id`),
      consultar(`SELECT to_char(visit_date, 'YYYY-MM-DD') AS fecha, store_id AS sucursal, visitor AS promotor, done AS hecha, minutes AS minutos FROM demo_category.promo_route`),
      consultar(`SELECT store_id AS sucursal, category AS categoria, product AS producto, days AS dias, lost_units AS piezas, lost_amount::float AS perdido FROM demo_category.promo_stockout`),
      consultar(`SELECT store_id AS sucursal, category AS categoria, product AS producto, to_char(expires, 'YYYY-MM-DD') AS vence, days_left AS dias, units AS piezas, at_risk AS riesgo FROM demo_category.promo_expiry`),
    ]);
    return NextResponse.json({ tiendas: tiendas.rows, rutas: rutas.rows, agotados: agotados.rows, caducidad: caducidad.rows });
  } catch (e) {
    console.error("promotoria:", e);
    return NextResponse.json({ error: "No se pudo leer la información de promotoría" }, { status: 500 });
  }
}
