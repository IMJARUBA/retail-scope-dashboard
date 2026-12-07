import { Pool } from "pg";
import { cookies } from "next/headers";
import { COOKIE_GIRO, giroPorId } from "./giros";

// Una sola conexión compartida por toda la app (Neon limita las conexiones abiertas).
const globalForPg = globalThis as unknown as {
  pgPool?: Pool;
  pgCache?: Map<string, { hasta: number; datos: Promise<{ rows: any[] }> }>;
};

const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10_000, // si la base no responde, falla pronto en vez de colgarse
    statement_timeout: 20_000,
  });

if (process.env.NODE_ENV !== "production") globalForPg.pgPool = pool;

// Memoria de respuestas: los datos de la demo no cambian, así que la misma consulta
// no se vuelve a ejecutar durante 10 minutos. Las consultas repetidas responden al instante.
const cache = (globalForPg.pgCache ??= new Map());
const VIGENCIA_MS = 10 * 60 * 1000;
const MAX_ENTRADAS = 500;

const ESQUEMA_BASE = "retail_scope_rd.";

// Ejecuta la consulta sobre el esquema del giro elegido por el visitante.
// El esquema sale siempre de la lista de giros, nunca de texto escrito por el usuario.
export async function consultar(sql: string, values?: unknown[]): Promise<{ rows: any[] }> {
  const jar = await cookies();
  const giro = giroPorId(jar.get(COOKIE_GIRO)?.value);
  const texto = sql.split(ESQUEMA_BASE).join(`${giro.schema}.`);

  const clave = `${giro.id}|${texto}|${JSON.stringify(values ?? [])}`;
  const guardada = cache.get(clave);
  if (guardada && guardada.hasta > Date.now()) return guardada.datos;

  const datos = pool.query(texto, values as any[]);
  if (cache.size >= MAX_ENTRADAS) cache.delete(cache.keys().next().value as string);
  cache.set(clave, { hasta: Date.now() + VIGENCIA_MS, datos });
  // Si la consulta falla no se guarda el error: la próxima vez se reintenta.
  datos.catch(() => cache.delete(clave));
  return datos;
}
