import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { consultar } from "@/lib/db";
import { COOKIE_GIRO, giroPorId } from "@/lib/giros";
import { CATEGORIAS } from "@/lib/anaquel";

// Asistente de IA de la demostración.
// La IA nunca escribe SQL: solo puede pedir "herramientas" ya definidas aquí (consultas fijas y con parámetros),
// y responde únicamente con los datos que esas herramientas devuelven.

const MODELO = process.env.OPENAI_MODEL || "gpt-4o-mini";
const LIMITE_POR_HORA = Number(process.env.ASISTENTE_LIMITE_HORA || 12);
const LIMITE_POR_DIA = Number(process.env.ASISTENTE_LIMITE_DIA || 400);

// Límites en memoria: protegen el gasto de la demostración pública.
const visitas = new Map<string, { n: number; reinicia: number }>();
let global = { n: 0, reinicia: Date.now() + 86_400_000 };

function permitir(ip: string) {
  const ahora = Date.now();
  if (ahora > global.reinicia) global = { n: 0, reinicia: ahora + 86_400_000 };
  if (global.n >= LIMITE_POR_DIA) return false;
  const v = visitas.get(ip);
  if (!v || ahora > v.reinicia) visitas.set(ip, { n: 1, reinicia: ahora + 3_600_000 });
  else if (v.n >= LIMITE_POR_HORA) return false;
  else v.n++;
  if (visitas.size > 5000) visitas.clear();
  global.n++;
  return true;
}

const ANIO = { type: "integer", minimum: 2022, maximum: 2026, description: "Año a consultar (2022 a 2026). Si no se indica, todos los años." };
const LIMITE = { type: "integer", minimum: 1, maximum: 15, description: "Cuántos resultados devolver (por defecto 5)." };

const HERRAMIENTAS = [
  { nombre: "resumen_ventas", descripcion: "Ventas totales, utilidad, margen, número de pedidos y ticket promedio de un año, comparado contra el año anterior.", parametros: { anio: ANIO }, etiqueta: "Resumen de ventas" },
  { nombre: "ventas_por_estado", descripcion: "Ventas de los 32 estados de México (lista completa, de mayor a menor).", parametros: { anio: ANIO }, etiqueta: "Ventas por estado" },
  { nombre: "ventas_por_categoria", descripcion: "Ventas, utilidad y margen por categoría de producto.", parametros: { anio: ANIO }, etiqueta: "Ventas por categoría" },
  { nombre: "productos_mas_vendidos", descripcion: "Productos con más ventas, con su categoría, unidades y margen.", parametros: { anio: ANIO, limite: LIMITE }, etiqueta: "Productos más vendidos" },
  { nombre: "ventas_por_mes", descripcion: "Ventas mes a mes de un año.", parametros: { anio: { ...ANIO, description: "Año (obligatorio)." } }, requeridos: ["anio"], etiqueta: "Ventas por mes" },
  { nombre: "ventas_por_canal", descripcion: "Ventas por canal: Retail (tiendas), Online y B2B (mayoreo).", parametros: { anio: ANIO }, etiqueta: "Ventas por canal" },
  { nombre: "vendedores", descripcion: "Ranking de vendedores con ventas, meta y cumplimiento de un año.", parametros: { anio: { ...ANIO, description: "Año (obligatorio)." }, limite: LIMITE }, requeridos: ["anio"], etiqueta: "Ranking de vendedores" },
];

// Preguntas propias del giro de category management (fabricante).
const HERRAMIENTAS_CATEGORY: { nombre: string; descripcion: string; parametros: object; requeridos?: string[]; etiqueta: string }[] = [
  { nombre: "venta_vs_presupuesto", descripcion: "Venta de un mes de 2026 contra presupuesto, forecast y año anterior, por canal y por marca, en piezas.", parametros: { mes: { type: "integer", minimum: 1, maximum: 11, description: "Mes de 2026 (por defecto 11, noviembre)." } }, etiqueta: "Venta vs. presupuesto" },
  { nombre: "participacion_mercado", descripcion: "Participación de mercado de nuestras marcas (tipo Nielsen) por categoría, zona y segmento: últimos 3 meses contra los 3 anteriores, de la mayor caída a la mayor subida. Sirve para saber dónde se pierde mercado.", parametros: {}, etiqueta: "Participación de mercado" },
  { nombre: "sucursales_a_visitar", descripcion: "Sucursales con más venta perdida por agotados, con su cumplimiento de acomodo y visitas no realizadas en noviembre.", parametros: { limite: LIMITE }, etiqueta: "Promotoría" },
  { nombre: "productos_por_caducar", descripcion: "Lotes que no alcanzan a venderse antes de caducar, del más próximo al más lejano.", parametros: { limite: LIMITE }, etiqueta: "Caducidad" },
];

const ES = "retail_scope_rd";
const anioOpc = (a: any) => (Number.isInteger(a) && a >= 2022 && a <= 2026 ? (a as number) : null);
const lim = (l: any) => (Number.isInteger(l) ? Math.min(15, Math.max(1, l)) : 5);
const dosDec = (n: number) => Math.round(n * 100) / 100;
// La comparación contra el año anterior se calcula aquí para que la IA no haga cuentas.
const contraAnterior = (actual: number, anterior: number) =>
  anterior > 0 ? { ventas_anio_anterior: dosDec(anterior), diferencia: dosDec(actual - anterior), cambio_pct: dosDec((100 * (actual - anterior)) / anterior) } : {};
const dosAnios = "WHERE EXTRACT(YEAR FROM f.order_date) IN ($1::int, $1::int - 1)";
const delAnio = (a: number | null) => (a ? "SUM(CASE WHEN EXTRACT(YEAR FROM f.order_date) = $1::int THEN f.net_amount ELSE 0 END)" : "SUM(f.net_amount)");
const delPrevio = (a: number | null) => (a ? "SUM(CASE WHEN EXTRACT(YEAR FROM f.order_date) = $1::int - 1 THEN f.net_amount ELSE 0 END)" : "0");

async function ejecutar(nombre: string, args: any) {
  const a = anioOpc(args?.anio);
  const f = a ? `WHERE EXTRACT(YEAR FROM f.order_date) = $1::int` : "";
  const v: unknown[] = a ? [a] : [];
  switch (nombre) {
    case "resumen_ventas": {
      const r = await consultar(
        `SELECT EXTRACT(YEAR FROM f.order_date)::int AS anio, SUM(f.net_amount) AS ventas, SUM(f.margin_amount) AS utilidad,
                COUNT(DISTINCT f.order_id) AS pedidos, COUNT(DISTINCT f.customer_id) AS clientes
         FROM ${ES}.fact_orders f ${a ? "WHERE EXTRACT(YEAR FROM f.order_date) IN ($1::int, $1::int - 1)" : ""} GROUP BY 1 ORDER BY 1`,
        v,
      );
      return r.rows.map((x, i) => ({ anio: x.anio, ventas: +x.ventas, utilidad: +x.utilidad, margen_pct: +((100 * x.utilidad) / x.ventas).toFixed(1), pedidos: +x.pedidos, clientes: +x.clientes, ticket_promedio: +(x.ventas / x.pedidos).toFixed(2), ...(i > 0 ? contraAnterior(+x.ventas, +r.rows[i - 1].ventas) : {}) }));
    }
    case "ventas_por_estado": {
      const r = await consultar(
        `SELECT c.region AS estado, ${delAnio(a)} AS ventas, ${delPrevio(a)} AS anterior FROM ${ES}.fact_orders f
         JOIN ${ES}.dim_store s ON f.store_id = s.store_id JOIN ${ES}.dim_city c ON s.city_id = c.city_id
         ${a ? dosAnios : ""} GROUP BY 1 ORDER BY 2 DESC`,
        v,
      );
      return r.rows.map((x) => ({ estado: x.estado, ventas: +x.ventas, ...contraAnterior(+x.ventas, +x.anterior) }));
    }
    case "ventas_por_categoria": {
      const r = await consultar(
        `SELECT cat.category_name AS categoria, SUM(f.net_amount) AS ventas, SUM(f.margin_amount) AS utilidad FROM ${ES}.fact_orders f
         JOIN ${ES}.dim_product p ON f.product_id = p.product_id JOIN ${ES}.dim_category cat ON p.category_id = cat.category_id
         ${f} GROUP BY 1 ORDER BY 2 DESC`,
        v,
      );
      return r.rows.map((x) => ({ categoria: x.categoria, ventas: +x.ventas, utilidad: +x.utilidad, margen_pct: +((100 * x.utilidad) / x.ventas).toFixed(1) }));
    }
    case "productos_mas_vendidos": {
      const r = await consultar(
        `SELECT p.product_name AS producto, cat.category_name AS categoria, SUM(f.net_amount) AS ventas, SUM(f.units_sold) AS unidades, SUM(f.margin_amount) AS utilidad
         FROM ${ES}.fact_orders f JOIN ${ES}.dim_product p ON f.product_id = p.product_id JOIN ${ES}.dim_category cat ON p.category_id = cat.category_id
         ${f} GROUP BY 1, 2 ORDER BY 3 DESC LIMIT ${lim(args?.limite)}`,
        v,
      );
      return r.rows.map((x) => ({ producto: x.producto, categoria: x.categoria, ventas: +x.ventas, unidades: +x.unidades, margen_pct: +((100 * x.utilidad) / x.ventas).toFixed(1) }));
    }
    case "ventas_por_mes": {
      if (!a) return { error: "Indica el año." };
      const r = await consultar(`SELECT EXTRACT(MONTH FROM f.order_date)::int AS mes, SUM(f.net_amount) AS ventas FROM ${ES}.fact_orders f ${f} GROUP BY 1 ORDER BY 1`, v);
      return r.rows.map((x) => ({ mes: x.mes, ventas: +x.ventas }));
    }
    case "ventas_por_canal": {
      const r = await consultar(
        `SELECT ch.channel_group AS canal, SUM(f.net_amount) AS ventas FROM ${ES}.fact_orders f JOIN ${ES}.dim_channel ch ON f.channel_id = ch.channel_id ${f} GROUP BY 1 ORDER BY 2 DESC`,
        v,
      );
      return r.rows.map((x) => ({ canal: x.canal, ventas: +x.ventas }));
    }
    case "vendedores": {
      if (!a) return { error: "Indica el año." };
      const r = await consultar(
        `WITH v AS (SELECT salesperson_id, SUM(net_amount) AS ventas FROM ${ES}.fact_orders f ${f} GROUP BY 1),
              m AS (SELECT salesperson_id, SUM(target_amount) AS meta FROM ${ES}.fact_targets WHERE year = $1 GROUP BY 1)
         SELECT sp.full_name AS vendedor, sp.region AS zona, v.ventas, m.meta FROM ${ES}.dim_salesperson sp
         JOIN v ON v.salesperson_id = sp.salesperson_id LEFT JOIN m ON m.salesperson_id = sp.salesperson_id
         ORDER BY v.ventas DESC LIMIT ${lim(args?.limite)}`,
        v,
      );
      return r.rows.map((x) => ({ vendedor: x.vendedor, zona: x.zona, ventas: +x.ventas, meta: +x.meta, cumplimiento_pct: x.meta ? +((100 * x.ventas) / x.meta).toFixed(1) : null }));
    }
    case "venta_vs_presupuesto": {
      const mes = Number.isInteger(args?.mes) ? Math.min(11, Math.max(1, args.mes)) : 11;
      const r = await consultar(
        `WITH plan AS (
           SELECT distributor_id, brand, SUM(budget_units) AS ppto, SUM(forecast_units) AS fcst FROM ${ES}.sales_plan WHERE EXTRACT(MONTH FROM month) = $1::int GROUP BY 1, 2),
         ventas AS (
           SELECT f.distributor_id, b.brand,
                  SUM(f.units_sold) FILTER (WHERE EXTRACT(YEAR FROM f.order_date) = 2026) AS actual,
                  SUM(f.units_sold) FILTER (WHERE EXTRACT(YEAR FROM f.order_date) = 2025) AS anterior
           FROM ${ES}.fact_orders f JOIN ${ES}.product_brand b ON b.product_id = f.product_id
           WHERE EXTRACT(MONTH FROM f.order_date) = $1::int AND f.order_date >= DATE '2025-01-01' GROUP BY 1, 2)
         SELECT d.distributor_name AS canal, p.brand AS marca, SUM(v.actual) AS actual, SUM(p.ppto) AS ppto, SUM(p.fcst) AS fcst, SUM(v.anterior) AS anterior
         FROM plan p JOIN ventas v ON v.distributor_id = p.distributor_id AND v.brand = p.brand
         JOIN ${ES}.dim_distributor d ON d.distributor_id = p.distributor_id
         GROUP BY GROUPING SETS ((d.distributor_name), (p.brand), ())`,
        [mes],
      );
      return r.rows.map((x) => ({
        grupo: x.canal ? `canal ${x.canal}` : x.marca ? `marca ${x.marca}` : "total",
        piezas: +x.actual,
        pct_vs_presupuesto: dosDec((100 * x.actual) / x.ppto),
        pct_vs_forecast: dosDec((100 * x.actual) / x.fcst),
        pct_vs_anio_anterior: dosDec((100 * x.actual) / x.anterior),
      }));
    }
    case "participacion_mercado": {
      const r = await consultar(`
        SELECT category AS categoria, zone AS zona, segment AS segmento,
               100.0 * SUM(units) FILTER (WHERE manufacturer IN ('aurora', 'cosecha') AND month >= DATE '2026-09-01') / NULLIF(SUM(units) FILTER (WHERE month >= DATE '2026-09-01'), 0) AS ahora,
               100.0 * SUM(units) FILTER (WHERE manufacturer IN ('aurora', 'cosecha') AND month < DATE '2026-09-01') / NULLIF(SUM(units) FILTER (WHERE month < DATE '2026-09-01'), 0) AS antes
        FROM ${ES}.market_sales WHERE month >= DATE '2026-06-01' GROUP BY 1, 2, 3`);
      return r.rows
        .filter((x) => x.ahora)
        .map((x) => ({ categoria: CATEGORIAS.find((c) => c.id === x.categoria)?.nombre, zona: x.zona, segmento: CATEGORIAS.flatMap((c) => c.grupos).find((g) => g.id === x.segmento)?.nombre, participacion_pct: dosDec(+x.ahora), cambio_puntos: dosDec(x.ahora - x.antes) }))
        .sort((x, y) => x.cambio_puntos - y.cambio_puntos)
        .slice(0, 15);
    }
    case "sucursales_a_visitar": {
      const r = await consultar(`
        SELECT s.store_name AS sucursal, c.zone AS zona,
               (SELECT COUNT(*) FROM ${ES}.promo_stockout a WHERE a.store_id = s.store_id) AS agotados,
               (SELECT COALESCE(SUM(lost_amount), 0) FROM ${ES}.promo_stockout a WHERE a.store_id = s.store_id) AS venta_perdida,
               (SELECT ROUND(AVG(compliance)) FROM ${ES}.crm_visits v WHERE v.store_id = s.store_id) AS acomodo_pct,
               (SELECT COUNT(*) FROM ${ES}.promo_route p WHERE p.store_id = s.store_id AND NOT p.done) AS visitas_no_hechas
        FROM ${ES}.dim_store s JOIN ${ES}.dim_city c ON c.city_id = s.city_id
        ORDER BY venta_perdida DESC LIMIT ${lim(args?.limite)}`);
      return r.rows;
    }
    case "productos_por_caducar": {
      const r = await consultar(`
        SELECT s.store_name AS sucursal, e.product AS producto, e.days_left AS dias_para_caducar, e.units AS piezas_en_tienda, e.at_risk AS piezas_que_sobrarian
        FROM ${ES}.promo_expiry e JOIN ${ES}.dim_store s ON s.store_id = e.store_id
        WHERE e.at_risk > 0 ORDER BY e.days_left LIMIT ${lim(args?.limite)}`);
      return r.rows;
    }
    default:
      return { error: "Herramienta desconocida." };
  }
}

export async function POST(request: NextRequest) {
  const llave = process.env.OPENAI_KEY || process.env.OPENAI_API_KEY;
  if (!llave) return NextResponse.json({ error: "El asistente aún no está configurado." }, { status: 503 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!permitir(ip)) {
    return NextResponse.json({ error: "Llegaste al límite de preguntas de la demostración. Vuelve a intentarlo más tarde." }, { status: 429 });
  }

  let cuerpo: any;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: "Pregunta no válida." }, { status: 400 });
  }
  const pregunta = String(cuerpo?.pregunta ?? "").trim().slice(0, 400);
  if (pregunta.length < 2) return NextResponse.json({ error: "Escribe tu pregunta." }, { status: 400 });
  const historial = Array.isArray(cuerpo?.historial)
    ? cuerpo.historial.slice(-6).map((m: any) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: String(m?.content ?? "").slice(0, 2500) }))
    : [];

  const giro = giroPorId((await cookies()).get(COOKIE_GIRO)?.value);
  const sistema = `Eres el asistente de análisis de "${giro.nombre}" (${giro.descripcion}) dentro de una demostración de Retail Scope.
Respondes en español de México, claro y breve, para personas que no son técnicas.
Reglas:
- Usa SOLO los datos que devuelven las herramientas. Si no tienes el dato, dilo y sugiere qué preguntar.
- Los datos son ficticios (demostración) y cubren de 2022 a 2026; 2025 y 2026 son simulados. No lo repitas en cada respuesta.
- Los importes van en pesos mexicanos con formato $1,234,567.89 (o "$3.2 millones" para cifras muy grandes).
- Si comparas, da el número y el porcentaje de cambio que vienen en los datos (cambio_pct, diferencia); no calcules porcentajes por tu cuenta si ya vienen. Termina con una conclusión o recomendación corta cuando aporte.
- Si la pregunta no tiene relación con ${giro.id === "category" ? "las ventas, el mercado o las tiendas" : "las ventas"} del negocio, indica amablemente que solo puedes ayudar con eso.
- Si no mencionan el año, asume 2026 (el más reciente).
- No uses markdown ni asteriscos; para listas usa guiones simples.`;

  const mensajes: any[] = [{ role: "system", content: sistema }, ...historial, { role: "user", content: pregunta }];
  const disponibles: typeof HERRAMIENTAS_CATEGORY = giro.id === "category" ? [...HERRAMIENTAS, ...HERRAMIENTAS_CATEGORY] : HERRAMIENTAS;
  const herramientas = disponibles.map((h) => ({
    type: "function",
    function: { name: h.nombre, description: h.descripcion, parameters: { type: "object", properties: h.parametros, required: h.requeridos ?? [] } },
  }));
  const usadas: string[] = [];

  try {
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${llave}` },
        body: JSON.stringify({ model: MODELO, messages: mensajes, tools: herramientas, temperature: 0.2, max_tokens: 1800 }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!r.ok) {
        console.error("OpenAI", r.status);
        return NextResponse.json({ error: "El asistente no pudo responder en este momento." }, { status: 502 });
      }
      const msg = (await r.json()).choices?.[0]?.message;
      if (!msg) return NextResponse.json({ error: "El asistente no pudo responder." }, { status: 502 });
      mensajes.push(msg);
      if (!msg.tool_calls?.length) return NextResponse.json({ respuesta: String(msg.content ?? "").replaceAll("**", ""), consultas: usadas });
      for (const llamada of msg.tool_calls) {
        let args: any = {};
        try {
          args = JSON.parse(llamada.function.arguments || "{}");
        } catch {}
        const def = disponibles.find((h) => h.nombre === llamada.function.name);
        let resultado: unknown;
        try {
          resultado = def ? await ejecutar(def.nombre, args) : { error: "Herramienta desconocida." };
          if (def && !usadas.includes(def.etiqueta)) usadas.push(def.etiqueta);
        } catch (e) {
          console.error(e);
          resultado = { error: "No se pudo consultar ese dato." };
        }
        mensajes.push({ role: "tool", tool_call_id: llamada.id, content: JSON.stringify(resultado) });
      }
    }
    return NextResponse.json({ respuesta: "Necesito que hagas la pregunta de forma más concreta, por favor.", consultas: usadas });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "El asistente no pudo responder en este momento." }, { status: 502 });
  }
}
