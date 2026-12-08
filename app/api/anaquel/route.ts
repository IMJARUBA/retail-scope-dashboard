import { NextResponse } from "next/server";
import { consultar } from "@/lib/db";
import type { Sucursal } from "@/lib/anaquel";

// Sucursales con su rotación semanal por producto: la fuente del planograma automático.
// El anaquel siempre usa el giro de bebidas y enlatados, sin importar el giro elegido.
export async function GET() {
  try {
    const [tiendas, ventas] = await Promise.all([
      consultar(`
        SELECT s.store_id AS id, s.store_name AS nombre, c.city_name AS ciudad, c.region AS estado, c.zone AS zona, t.store_type AS tipo
        FROM demo_category.dim_store s
        JOIN demo_category.dim_city c ON c.city_id = s.city_id
        JOIN demo_category.shelf_store t ON t.store_id = s.store_id
        ORDER BY s.store_id`),
      consultar(`SELECT store_id, product_code, units_week::float AS unidades FROM demo_category.shelf_sales`),
    ]);
    const sucursales: Sucursal[] = tiendas.rows.map((t) => ({ ...t, ventas: {} }));
    const porId = new Map(sucursales.map((s) => [s.id, s]));
    for (const v of ventas.rows) {
      const s = porId.get(v.store_id);
      if (s) s.ventas[v.product_code] = v.unidades;
    }
    return NextResponse.json({ sucursales });
  } catch (e) {
    console.error("anaquel:", e);
    return NextResponse.json({ error: "No se pudieron leer las ventas por sucursal" }, { status: 500 });
  }
}
