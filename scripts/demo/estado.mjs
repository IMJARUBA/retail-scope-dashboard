// Muestra qué esquemas de demostración existen en la base y cuántas filas tienen.
// No muestra credenciales. Uso: npm run demo:estado
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
try {
  const inicio = Date.now();
  const r = await pool.query(
    `SELECT table_schema, count(*) AS tablas FROM information_schema.tables
     WHERE table_schema = 'retail_scope_rd' OR table_schema LIKE 'demo\\_%'
     GROUP BY table_schema ORDER BY table_schema`,
  );
  console.log(`Conexión correcta (${Date.now() - inicio} ms)`);
  if (!r.rows.length) console.log("No hay ningún esquema de demostración cargado todavía.");
  for (const { table_schema, tablas } of r.rows) {
    const f = await pool.query(`SELECT count(*) AS n FROM ${table_schema}.fact_orders`).catch(() => null);
    console.log(`${table_schema}: ${tablas} tablas, ${f ? f.rows[0].n : "sin fact_orders"} líneas de venta`);
  }
} catch (e) {
  console.log("Error de conexión:", e.code || e.message);
} finally {
  await pool.end();
}
