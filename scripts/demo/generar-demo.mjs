// Genera los datos ficticios de un giro y los carga en su propio esquema de Postgres.
//
//   Ver estadísticas sin tocar la base:  npm run demo:probar -- farmacia
//   Cargar en la base (DATABASE_URL):    npm run demo:cargar -- farmacia
//
// Es repetible: cada carga borra y vuelve a crear solo el esquema demo_<giro>.
// Nunca toca retail_scope_rd (los datos originales).
import pg from "pg";
import { CATALOGOS, CIUDADES, NOMBRES, APELLIDOS, NOMBRES_PILA } from "./catalogos.mjs";
import { CATEGORY, facturacion, huella, marcaDe, mercado, plan, productosAnaquel, promotoria, tipoDeTienda, ventaSemanal } from "./consumo.mjs";

const SCHEMAS = { category: "demo_category", retail: "demo_retail", farmacia: "demo_farmacia", ferreteria: "demo_ferreteria", moda: "demo_moda" };
const ANIOS = [2022, 2023, 2024, 2025, 2026]; // 2025 y 2026 son simulados
const CRECIMIENTO = { 2022: 1, 2023: 1.09, 2024: 1.18, 2025: 1.27, 2026: 1.36 };
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// ---------- números aleatorios repetibles ----------
function crearAzar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const elegir = (az, lista) => lista[Math.floor(az() * lista.length)];
const redondear = (n) => Math.round(n * 100) / 100;
function poisson(az, lambda) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= az();
  } while (p > L);
  return k - 1;
}
function elegirPonderado(az, pesos, total) {
  let r = az() * total;
  for (let i = 0; i < pesos.length; i++) {
    r -= pesos[i];
    if (r <= 0) return i;
  }
  return pesos.length - 1;
}

// ---------- generación ----------
export function generar(giro) {
  const esCategory = giro === "category";
  const cat = esCategory ? CATEGORY : CATALOGOS[giro];
  if (!cat) throw new Error(`Giro desconocido: ${giro}`);
  const az = crearAzar([...giro].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));

  const ciudades = CIUDADES.map((c, i) => ({ id: i + 1, nombre: c[0], region: c[1], lat: c[2], lng: c[3], peso: c[4], zona: c[5] }));

  const tiendas = [];
  for (const c of ciudades) {
    const n = c.peso > 5 ? 3 : c.peso > 2.5 ? 2 : 1;
    for (let i = 1; i <= n; i++) {
      tiendas.push({
        id: tiendas.length + 1,
        nombre: `${cat.tiendaPrefijo} ${c.nombre} ${n > 1 ? i : ""}`.trim(),
        ciudadId: c.id,
        gerente: NOMBRES[tiendas.length % NOMBRES.length],
        peso: c.peso / n,
        zona: c.zona,
        tipo: tipoDeTienda(c.peso, i),
      });
    }
  }

  const canales = [
    { id: 1, grupo: "Retail" },
    { id: 2, grupo: "Online" },
    { id: 3, grupo: "B2B" },
  ];
  const distribuidores = cat.distribuidores.map((d, i) => ({
    id: i + 1,
    nombre: d[0],
    tipo: d[1],
    comision: d[2],
    canalId: d[1] === "Digital" ? 2 : ["Mayoreo", "Distribuidor", "Proyecto", "Convenio"].includes(d[1]) ? 3 : 1,
  }));

  const categorias = cat.categorias.map((c, i) => ({ id: i + 1, nombre: c[0], margen: c[1] }));
  const productos = [];
  cat.categorias.forEach((c, ci) =>
    c[2].forEach(([nombre, precio]) => productos.push({ id: productos.length + 1, nombre, categoriaId: ci + 1, precio, margen: c[1] })),
  );
  const mezcla = [...productos].sort(() => az() - 0.5); // el orden define cuáles se venden más
  const pesosProd = mezcla.map((_, i) => 1 / Math.pow(i + 1, 0.8));
  const totalProd = pesosProd.reduce((a, b) => a + b, 0);
  const DIAS = 1826; // 2022-01-01 a 2026-12-31
  const clientes = [];
  const clientesPorCiudad = new Map();
  for (const c of ciudades) {
    const n = Math.round(c.peso * 45);
    const lista = [];
    for (let i = 0; i < n; i++) {
      const id = clientes.length + 1;
      const r = az();
      const segmento = cat.segmentos[r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3];
      // Ciclo de vida: 40 % ya eran clientes antes de 2022; el resto se da de alta durante el periodo.
      const desde = az() < 0.4 ? -1 : Math.floor(az() * DIAS);
      // 14 % deja de comprar en algún momento.
      const hasta = az() < 0.14 ? Math.min(DIAS + 400, Math.max(desde, 0) + 120 + Math.floor(az() * 700)) : Infinity;
      clientes.push({ id, nombre: `${elegir(az, NOMBRES_PILA)} ${elegir(az, APELLIDOS)}`, segmento, desde, hasta });
      lista.push(clientes[clientes.length - 1]);
    }
    clientesPorCiudad.set(c.id, lista);
  }

  // Vendedores: reparten el territorio por región; cada uno con su ritmo y tendencia.
  const pesoRegion = {};
  for (const c of ciudades) pesoRegion[c.zona] = (pesoRegion[c.zona] || 0) + c.peso;
  const vendedores = [];
  const vendedoresPorRegion = new Map();
  for (const [region, peso] of Object.entries(pesoRegion)) {
    const lista = [];
    for (let i = 0; i < Math.max(1, Math.ceil(peso / 3.5)); i++) {
      const v = {
        id: vendedores.length + 1,
        nombre: `${NOMBRES_PILA[(vendedores.length * 7) % NOMBRES_PILA.length]} ${APELLIDOS[(vendedores.length * 5 + 3) % APELLIDOS.length]} ${APELLIDOS[(vendedores.length * 3 + 1) % APELLIDOS.length]}`,
        region,
        habilidad: 0.55 + az() * 0.95,
        tendencia: -0.08 + az() * 0.2,
      };
      vendedores.push(v);
      lista.push(v);
    }
    vendedoresPorRegion.set(region, lista);
  }
  const regionDeCiudad = new Map(ciudades.map((c) => [c.id, c.zona]));

  const fechas = [];
  const hechos = [];
  const pesosTiendas = tiendas.map((t) => t.peso);
  const K = 1.25;
  let orden = 100000;
  let diaN = -1;

  const mkt = esCategory ? mercado(tiendas) : null;
  if (esCategory) {
    // Fabricante: sus clientes son las sucursales y sus ventas son lo facturado en SAP.
    clientes.length = 0;
    for (const t of tiendas) {
      const opciones = cat.clientePorTipo[t.tipo];
      clientes.push({ id: t.id, nombre: t.nombre, segmento: distribuidores[opciones[t.id % opciones.length]].nombre });
    }
    const idProducto = new Map(productos.map((p) => [p.nombre, p.id]));
    const pedidos = new Map(); // una entrega = una sucursal en un día
    for (const linea of facturacion(tiendas, mkt.envios)) {
      // ~5 % de las líneas salen por comercio electrónico (último canal de la lista)
      const web = huella(`web|${linea.fecha}|${linea.tiendaId}|${linea.nombre}`) < 0.05;
      const clave = `${linea.fecha}|${linea.tiendaId}|${web}`;
      let pedido = pedidos.get(clave);
      if (!pedido) {
        const t = tiendas[linea.tiendaId - 1];
        const opciones = cat.clientePorTipo[t.tipo];
        const dist = distribuidores[web ? distribuidores.length - 1 : opciones[t.id % opciones.length]];
        const equipo = vendedoresPorRegion.get(t.zona);
        const pesosV = equipo.map((v) => v.habilidad * Math.max(0.2, 1 + v.tendencia * (Number(linea.fecha.slice(0, 4)) - 2022)));
        pedido = {
          orden: ++orden,
          clienteId: t.id,
          vendedorId: equipo[elegirPonderado(az, pesosV, pesosV.reduce((a, b) => a + b, 0))].id,
          distribuidorId: dist.id,
          canalId: dist.canalId,
        };
        pedidos.set(clave, pedido);
      }
      const { nombre, ...resto } = linea;
      hechos.push({ ...pedido, ...resto, productoId: idProducto.get(nombre) });
    }
    for (const anio of ANIOS) {
      for (let d = new Date(Date.UTC(anio, 0, 1)); d.getUTCFullYear() === anio; d.setUTCDate(d.getUTCDate() + 1)) {
        const mes = d.getUTCMonth();
        fechas.push({ iso: d.toISOString().slice(0, 10), anio, mes: mes + 1, nombreMes: MESES[mes], trimestre: Math.floor(mes / 3) + 1, dow: d.getUTCDay() });
      }
    }
  } else for (const anio of ANIOS) {
    const fin = new Date(Date.UTC(anio, 11, 31));
    for (let d = new Date(Date.UTC(anio, 0, 1)); d <= fin; d.setUTCDate(d.getUTCDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      diaN++;
      const mes = d.getUTCMonth();
      const dow = d.getUTCDay();
      fechas.push({ iso, anio, mes: mes + 1, nombreMes: MESES[mes], trimestre: Math.floor(mes / 3) + 1, dow });
      const factorDia = dow === 0 ? 0.8 : dow === 6 ? 1.25 : dow === 5 ? 1.1 : 1;
      for (const t of tiendas) {
        const lambda = (K * t.peso * cat.estacion(mes) * CRECIMIENTO[anio] * factorDia) / 2.2;
        const pedidos = poisson(az, lambda);
        for (let p = 0; p < pedidos; p++) {
          orden++;
          const dist = distribuidores[Math.floor(az() * distribuidores.length)];
          const lista = clientesPorCiudad.get(t.ciudadId);
          let cliente = lista[Math.floor(az() * lista.length)];
          for (let intento = 0; intento < 8 && !(cliente.desde <= diaN && cliente.hasta >= diaN); intento++) {
            cliente = lista[Math.floor(az() * lista.length)];
          }
          if (!(cliente.desde <= diaN && cliente.hasta >= diaN)) continue; // ningún cliente activo hoy
          const clienteId = cliente.id;
          const equipo = vendedoresPorRegion.get(regionDeCiudad.get(t.ciudadId));
          const pesosV = equipo.map((v) => v.habilidad * Math.max(0.2, 1 + v.tendencia * (anio - 2022)));
          const vendedor = equipo[elegirPonderado(az, pesosV, pesosV.reduce((a, b) => a + b, 0))];
          const lineas = 1 + Math.floor(az() * az() * 4);
          for (let l = 0; l < lineas; l++) {
            const prod = mezcla[elegirPonderado(az, pesosProd, totalProd)];
            const base = prod.precio < 100 ? 6 : prod.precio < 500 ? 3 : 1.6;
            const unidades = 1 + Math.floor(az() * az() * base * cat.ticket * 2);
            const descuento = [0, 0, 0.05, 0.1, 0.15][Math.floor(az() * 5)];
            const neto = redondear(unidades * prod.precio * (1 - descuento));
            const margenPct = redondear(Math.min(75, Math.max(8, prod.margen + (az() - 0.5) * 8 - descuento * 40)));
            hechos.push({
              orden,
              fecha: iso,
              tiendaId: t.id,
              clienteId,
              vendedorId: vendedor.id,
              distribuidorId: dist.id,
              canalId: dist.canalId,
              productoId: prod.id,
              unidades,
              neto,
              margen: redondear((neto * margenPct) / 100),
              margenPct,
            });
          }
        }
      }
    }
  }
  // Metas: ventas del mismo mes del año anterior con 7 % de crecimiento (en 2022, su propio nivel).
  const real = new Map();
  for (const h of hechos) {
    const k = `${h.vendedorId}-${h.fecha.slice(0, 4)}-${Number(h.fecha.slice(5, 7))}`;
    real.set(k, (real.get(k) || 0) + h.neto);
  }
  const metas = [];
  for (const v of vendedores) {
    for (const anio of ANIOS) {
      for (let m = 1; m <= 12; m++) {
        const base = anio === 2022 ? (real.get(`${v.id}-2022-${m}`) || 0) / 1.06 : real.get(`${v.id}-${anio - 1}-${m}`) || 0;
        metas.push({ vendedorId: v.id, anio, mes: m, meta: redondear(base * 1.07 * (0.97 + az() * 0.08)) });
      }
    }
  }
  // Rotación semanal por sucursal: lo que alimenta el planograma automático.
  const anaquel = esCategory ? tiendas.flatMap((t) => productosAnaquel.map((p) => [t.id, p.codigo, ventaSemanal(t, p.nombre)])) : null;
  return { ciudades, tiendas, canales, distribuidores, categorias, productos, clientes, vendedores, metas, fechas, hechos, anaquel, mercado: mkt, plan: esCategory ? plan(hechos, productos) : null, promo: esCategory ? promotoria(tiendas, mkt.visitas) : null };
}

// ---------- carga a Postgres ----------
async function cargar(schema, d) {
  if (!/^demo_[a-z_]+$/.test(schema)) throw new Error("Esquema no permitido");
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL (usa: node --env-file=.env.local ...)");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  const cli = await pool.connect();
  const lote = async (tabla, columnas, tipos, filas) => {
    for (let i = 0; i < filas.length; i += 5000) {
      const parte = filas.slice(i, i + 5000);
      const arrays = columnas.map((_, c) => parte.map((f) => f[c]));
      const params = tipos.map((_, c) => `$${c + 1}::${tipos[c]}[]`).join(", ");
      await cli.query(`INSERT INTO ${schema}.${tabla} (${columnas.join(", ")}) SELECT * FROM unnest(${params})`, arrays);
    }
  };
  try {
    await cli.query("BEGIN");
    await cli.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await cli.query(`CREATE SCHEMA ${schema}`);
    await cli.query(`
      CREATE TABLE ${schema}.dim_city (city_id int PRIMARY KEY, city_name text, region text, latitude numeric(9,6), longitude numeric(9,6), zone text);
      CREATE TABLE ${schema}.dim_store (store_id int PRIMARY KEY, store_name text, city_id int REFERENCES ${schema}.dim_city, store_manager text);
      CREATE TABLE ${schema}.dim_channel (channel_id int PRIMARY KEY, channel_group text);
      CREATE TABLE ${schema}.dim_distributor (distributor_id int PRIMARY KEY, distributor_name text, distributor_type text, commission_pct numeric(5,2));
      CREATE TABLE ${schema}.dim_category (category_id int PRIMARY KEY, category_name text);
      CREATE TABLE ${schema}.dim_product (product_id int PRIMARY KEY, product_name text, category_id int REFERENCES ${schema}.dim_category);
      CREATE TABLE ${schema}.dim_customer (customer_id int PRIMARY KEY, full_name text, customer_segment text);
      CREATE TABLE ${schema}.dim_salesperson (salesperson_id int PRIMARY KEY, full_name text, region text);
      CREATE TABLE ${schema}.fact_targets (salesperson_id int REFERENCES ${schema}.dim_salesperson, year int, month int, target_amount numeric(14,2));
      CREATE TABLE ${schema}.dim_date (date_id date PRIMARY KEY, year int, month int, month_name text, quarter int, day_of_week int);
      CREATE TABLE ${schema}.fact_orders (
        order_id bigint, order_date date, store_id int, customer_id int, salesperson_id int, distributor_id int,
        channel_id int, product_id int, units_sold int, net_amount numeric(12,2),
        margin_amount numeric(12,2), margin_pct numeric(5,2));
    `);
    await lote("dim_city", ["city_id", "city_name", "region", "latitude", "longitude", "zone"], ["int", "text", "text", "numeric", "numeric", "text"], d.ciudades.map((c) => [c.id, c.nombre, c.region, c.lat, c.lng, c.zona]));
    await lote("dim_store", ["store_id", "store_name", "city_id", "store_manager"], ["int", "text", "int", "text"], d.tiendas.map((t) => [t.id, t.nombre, t.ciudadId, t.gerente]));
    await lote("dim_channel", ["channel_id", "channel_group"], ["int", "text"], d.canales.map((c) => [c.id, c.grupo]));
    await lote("dim_distributor", ["distributor_id", "distributor_name", "distributor_type", "commission_pct"], ["int", "text", "text", "numeric"], d.distribuidores.map((x) => [x.id, x.nombre, x.tipo, x.comision]));
    await lote("dim_category", ["category_id", "category_name"], ["int", "text"], d.categorias.map((c) => [c.id, c.nombre]));
    await lote("dim_product", ["product_id", "product_name", "category_id"], ["int", "text", "int"], d.productos.map((p) => [p.id, p.nombre, p.categoriaId]));
    await lote("dim_customer", ["customer_id", "full_name", "customer_segment"], ["int", "text", "text"], d.clientes.map((c) => [c.id, c.nombre, c.segmento]));
    await lote("dim_salesperson", ["salesperson_id", "full_name", "region"], ["int", "text", "text"], d.vendedores.map((v) => [v.id, v.nombre, v.region]));
    await lote("fact_targets", ["salesperson_id", "year", "month", "target_amount"], ["int", "int", "int", "numeric"], d.metas.map((m) => [m.vendedorId, m.anio, m.mes, m.meta]));
    await lote("dim_date", ["date_id", "year", "month", "month_name", "quarter", "day_of_week"], ["date", "int", "int", "text", "int", "int"], d.fechas.map((f) => [f.iso, f.anio, f.mes, f.nombreMes, f.trimestre, f.dow]));
    await lote(
      "fact_orders",
      ["order_id", "order_date", "store_id", "customer_id", "salesperson_id", "distributor_id", "channel_id", "product_id", "units_sold", "net_amount", "margin_amount", "margin_pct"],
      ["bigint", "date", "int", "int", "int", "int", "int", "int", "int", "numeric", "numeric", "numeric"],
      d.hechos.map((h) => [h.orden, h.fecha, h.tiendaId, h.clienteId, h.vendedorId, h.distribuidorId, h.canalId, h.productoId, h.unidades, h.neto, h.margen, h.margenPct]),
    );
    if (d.anaquel) {
      await cli.query(`
        CREATE TABLE ${schema}.shelf_store (store_id int PRIMARY KEY, store_type text);
        CREATE TABLE ${schema}.shelf_sales (store_id int, product_code text, units_week numeric(10,1), PRIMARY KEY (store_id, product_code));
      `);
      await lote("shelf_store", ["store_id", "store_type"], ["int", "text"], d.tiendas.map((t) => [t.id, t.tipo]));
      await lote("shelf_sales", ["store_id", "product_code", "units_week"], ["int", "text", "numeric"], d.anaquel);
      await cli.query(`
        CREATE TABLE ${schema}.market_sales (month date, category text, zone text, segment text, manufacturer text, units int, amount numeric(14,2));
        CREATE TABLE ${schema}.erp_shipments (month date, category text, zone text, segment text, amount numeric(14,2), units int, invoice_amount numeric(14,2));
        CREATE TABLE ${schema}.crm_visits (visit_date date, store_id int, category text, compliance int, stockouts int, visitor text);
      `);
      await lote("market_sales", ["month", "category", "zone", "segment", "manufacturer", "units", "amount"], ["date", "text", "text", "text", "text", "int", "numeric"], d.mercado.ventas);
      await lote("erp_shipments", ["month", "category", "zone", "segment", "amount", "units", "invoice_amount"], ["date", "text", "text", "text", "numeric", "int", "numeric"], d.mercado.envios);
      await lote("crm_visits", ["visit_date", "store_id", "category", "compliance", "stockouts", "visitor"], ["date", "int", "text", "int", "int", "text"], d.mercado.visitas);
    }
    if (d.plan) {
      await cli.query(`
        CREATE TABLE ${schema}.product_brand (product_id int PRIMARY KEY, brand text);
        CREATE TABLE ${schema}.sales_plan (month date, distributor_id int, brand text, budget_units int, budget_amount numeric(14,2), forecast_units int, forecast_amount numeric(14,2));
      `);
      await lote("product_brand", ["product_id", "brand"], ["int", "text"], d.productos.map((p) => [p.id, marcaDe(p.nombre)]));
      await lote("sales_plan", ["month", "distributor_id", "brand", "budget_units", "budget_amount", "forecast_units", "forecast_amount"], ["date", "int", "text", "int", "numeric", "int", "numeric"], d.plan);
    }
    if (d.promo) {
      await cli.query(`
        CREATE TABLE ${schema}.promo_route (visit_date date, store_id int, visitor text, done boolean, minutes int);
        CREATE TABLE ${schema}.promo_stockout (store_id int, category text, product text, days int, lost_units int, lost_amount numeric(12,2));
        CREATE TABLE ${schema}.promo_expiry (store_id int, category text, product text, expires date, days_left int, units int, at_risk int);
      `);
      await lote("promo_route", ["visit_date", "store_id", "visitor", "done", "minutes"], ["date", "int", "text", "boolean", "int"], d.promo.rutas);
      await lote("promo_stockout", ["store_id", "category", "product", "days", "lost_units", "lost_amount"], ["int", "text", "text", "int", "int", "numeric"], d.promo.agotados);
      await lote("promo_expiry", ["store_id", "category", "product", "expires", "days_left", "units", "at_risk"], ["int", "text", "text", "date", "int", "int", "int"], d.promo.caducidad);
    }
    await cli.query(`
      CREATE INDEX ON ${schema}.fact_orders (order_date);
      CREATE INDEX ON ${schema}.fact_orders (store_id);
      CREATE INDEX ON ${schema}.fact_orders (product_id);
      CREATE INDEX ON ${schema}.fact_orders (customer_id);
      CREATE INDEX ON ${schema}.fact_orders (salesperson_id);
      ANALYZE ${schema}.fact_orders;
    `);
    await cli.query("COMMIT");
  } catch (e) {
    await cli.query("ROLLBACK");
    throw e;
  } finally {
    cli.release();
    await pool.end();
  }
}

// ---------- ejecución desde la terminal ----------
const args = process.argv.slice(2);
const giro = args.find((a) => !a.startsWith("--"));
const modo = args.includes("--cargar") ? "--cargar" : "";
if (giro) {
  const datos = generar(giro);
  const ventas = {};
  for (const h of datos.hechos) ventas[h.fecha.slice(0, 4)] = (ventas[h.fecha.slice(0, 4)] || 0) + h.neto;
  const total = datos.hechos.reduce((s, h) => s + h.neto, 0);
  const margen = datos.hechos.reduce((s, h) => s + h.margen, 0);
  console.log(`Giro: ${giro}`);
  console.log(`Líneas de venta: ${datos.hechos.length} | tiendas: ${datos.tiendas.length} | clientes: ${datos.clientes.length} | vendedores: ${datos.vendedores.length} | productos: ${datos.productos.length}`);
  console.log(`Ventas por año:`, Object.fromEntries(Object.entries(ventas).map(([a, v]) => [a, Math.round(v)])));
  console.log(`Margen global: ${((margen / total) * 100).toFixed(1)} %`);
  if (modo === "--cargar") {
    await cargar(SCHEMAS[giro], datos);
    console.log(`Cargado en el esquema ${SCHEMAS[giro]}`);
  } else {
    console.log("(solo prueba: no se tocó ninguna base de datos)");
  }
}
