import { NextResponse } from "next/server";
import { consultar } from "@/lib/db";

// Opciones de los filtros globales, tomadas de los datos del giro elegido.
export async function GET() {
  try {
    const [anios, regiones, distribuidores] = await Promise.all([
      consultar(`SELECT DISTINCT year FROM retail_scope_rd.dim_date ORDER BY year`),
      consultar(`SELECT DISTINCT region FROM retail_scope_rd.dim_city WHERE region IS NOT NULL ORDER BY region`),
      consultar(`SELECT DISTINCT distributor_name FROM retail_scope_rd.dim_distributor ORDER BY distributor_name`),
    ]);
    return NextResponse.json({
      anios: anios.rows.map((r) => String(r.year)),
      regiones: regiones.rows.map((r) => r.region as string),
      distribuidores: distribuidores.rows.map((r) => r.distributor_name as string),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}
