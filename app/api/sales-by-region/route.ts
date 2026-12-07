import { NextRequest, NextResponse } from "next/server";
import { consultar } from "@/lib/db";


export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const year = searchParams.get("year");
    const distributor = searchParams.get("distributor");

    let whereClauses: string[] = [];
    let values: any[] = [];
    let index = 1;

    // Filtro año
    if (year && year !== "ALL") {
      whereClauses.push(`EXTRACT(YEAR FROM f.order_date) = $${index}`);
      values.push(year);
      index++;
    }

    // Filtro distribuidor
    if (distributor && distributor !== "ALL") {
      whereClauses.push(`LOWER(d.distributor_name) = LOWER($${index})`);
      values.push(distributor);
      index++;
    }

    const whereSQL =
      whereClauses.length > 0
        ? `WHERE ${whereClauses.join(" AND ")}`
        : "";

    const query = `
      SELECT 
        c.region AS region_group,
        SUM(f.net_amount) AS total_sales
      FROM retail_scope_rd.fact_orders f
      JOIN retail_scope_rd.dim_store s 
        ON f.store_id = s.store_id
      JOIN retail_scope_rd.dim_city c 
        ON s.city_id = c.city_id
      LEFT JOIN retail_scope_rd.dim_distributor d
        ON f.distributor_id = d.distributor_id
      ${whereSQL}
      GROUP BY c.region
      ORDER BY total_sales DESC
    `;

    const result = await consultar(query, values);

    return NextResponse.json(result.rows);

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "DB Error" }, { status: 500 });
  }
}