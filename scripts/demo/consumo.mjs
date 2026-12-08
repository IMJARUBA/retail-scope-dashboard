// Giro "Bebidas y enlatados": los mismos productos del planograma, con ventas distintas
// en cada sucursal según su tipo de tienda y la zona del país. Todo es ficticio.
import { CATEGORIAS } from "../../lib/anaquel.ts";

const nombreProducto = (p) => (p.bebida ? p.nombre : `${p.marca} ${p.nombre}`);
const fichas = CATEGORIAS.flatMap((c) => c.productos.map((p) => ({ c, p })));
const porNombre = new Map(fichas.map((f) => [nombreProducto(f.p), f]));

/** Tipo de tienda de cada sucursal: `numero` = 1, 2, 3 dentro de su ciudad. */
export function tipoDeTienda(pesoCiudad, numero) {
  if (numero === 1) return pesoCiudad >= 2.4 ? "hiper" : pesoCiudad >= 1.2 ? "super" : "barrio";
  if (numero === 2) return pesoCiudad > 5 ? "super" : "conveniencia";
  return "conveniencia";
}

// Hábitos de compra por zona (supuestos para la demostración)
const ZONAS = {
  Centro: (p) => (p.variedad === "Cola sin azúcar" ? 1.6 : p.grupo === "chiles" ? 1.15 : 1),
  Occidente: (p) => (p.variedad === "Toronja" ? 2.4 : p.grupo === "salsas" ? 1.35 : 1),
  Norte: (p) => (p.grupo === "energia" ? 1.8 : p.grupo === "cola" ? 1.25 : p.variedad.startsWith("Serrano") ? 0.6 : 1),
  Noroeste: (p) => (p.grupo === "energia" ? 1.5 : p.grupo === "agua" ? 1.35 : p.grupo === "salsas" ? 0.8 : 1),
  Sureste: (p) => (p.grupo === "agua" ? 1.6 : p.grupo === "sabor" ? 1.35 : p.grupo === "chiles" ? 0.8 : 1),
  Golfo: (p) => (p.variedad === "Manzana" || p.variedad === "Naranja" ? 1.7 : p.grupo === "agua" ? 1.3 : 1),
  Sur: (p) => (p.tamano === "3 L" ? 1.8 : p.grupo === "sabor" ? 1.3 : p.grupo === "energia" ? 0.5 : p.grupo === "te" ? 0.7 : 1),
};

/** Número repetible entre 0 y 1 a partir de un texto. */
function huella(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1540483477);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Piezas por semana de un producto en una sucursal. */
export function ventaSemanal(tienda, nombre) {
  const { c, p } = porNombre.get(nombre);
  const tipo = c.tiendas.find((t) => t.id === tienda.tipo);
  const gusto = 0.55 + huella(`${tienda.nombre}|${p.marca}`) * 0.9; // cada barrio prefiere marcas distintas
  const detalle = 0.8 + huella(`${tienda.nombre}|${p.id}`) * 0.4;
  const volumen = 0.85 + huella(tienda.nombre) * 0.3;
  return Math.max(0.5, Math.round(p.semana * tipo.factor(p) * ZONAS[tienda.zona](p) * gusto * detalle * volumen * 10) / 10);
}

export const productosAnaquel = fichas.map(({ p }) => ({ codigo: p.id, nombre: nombreProducto(p) }));

export const CONSUMO = {
  tiendaPrefijo: "Súper",
  distribuidores: [
    ["Autoservicios Nacionales", "Autoservicio", 3],
    ["Clubes de Precio", "Autoservicio", 3.5],
    ["Mayoreo del Centro", "Mayoreo", 3.5],
    ["Distribuidora de Abarrotes", "Distribuidor", 4.5],
    ["Cadena de Conveniencia", "Conveniencia", 4],
    ["Súper en Línea", "Digital", 2],
  ],
  categorias: CATEGORIAS.flatMap((c) =>
    c.grupos.map((g) => {
      const productos = c.productos.filter((p) => p.grupo === g.id);
      return [g.nombre, productos[0].margen, productos.map((p) => [nombreProducto(p), p.precio])];
    }),
  ),
  estacion: (m) => [0.9, 0.9, 0.98, 1.06, 1.14, 1.1, 1.02, 1.0, 1.04, 0.98, 1.04, 1.24][m],
  segmentos: ["Mayorista", "Minorista", "Autoservicio", "Cliente final"],
  ticket: 1,
  // Qué se vende más en cada sucursal (lo usa el generador de pedidos)
  peso: ventaSemanal,
};

// ---------- Mercado (tipo Nielsen), facturación (tipo SAP) y visitas (tipo Salesforce) ----------
// Todo es simulado. La historia que cuenta: donde el acomodo se cumple poco, la marca pierde participación.
const MESES = ["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
const PROMOTORES = ["Ana Torres", "Luis Peña", "María Soto", "Jorge Ruiz", "Paola Cruz", "Raúl Díaz", "Elena Vargas", "Diego Flores"];

function cumplimiento(tienda, categoria) {
  const castigo = (tienda.zona === "Occidente" && categoria === "enlatados") || (tienda.zona === "Norte" && categoria === "refrescos") ? 16 : tienda.zona === "Sur" ? 7 : 0;
  return Math.round(68 + huella(`${tienda.nombre}|${categoria}`) * 28 - castigo);
}

export function mercado(tiendas) {
  const ventas = [];
  const envios = [];
  const visitas = [];
  for (const c of CATEGORIAS) {
    for (const zona of [...new Set(tiendas.map((t) => t.zona))]) {
      const deZona = tiendas.filter((t) => t.zona === zona);
      const cumple = deZona.reduce((a, t) => a + cumplimiento(t, c.id), 0) / deZona.length;
      for (const g of c.grupos) {
        for (const fabricante of Object.keys(c.fabricantes)) {
          const productos = c.productos.filter((p) => p.grupo === g.id && p.fabricante === fabricante);
          if (!productos.length) continue;
          let piezas = 0;
          let pesos = 0;
          for (const t of deZona) {
            for (const p of productos) {
              const u = ventaSemanal(t, p.bebida ? p.nombre : `${p.marca} ${p.nombre}`) * 4.33;
              piezas += u;
              pesos += u * p.precio;
            }
          }
          const clave = `${c.id}|${zona}|${g.id}`;
          const propio = fabricante === c.nuestro;
          const tendencia = (propio ? (cumple - 79) * 0.0016 : 0) + (huella(`${clave}|${fabricante}`) - 0.5) * 0.012;
          const desajuste = 0.82 + huella(`sap|${clave}`) * 0.42; // lo facturado no siempre sigue a lo vendido
          MESES.forEach((mes, i) => {
            const factor = CONSUMO.estacion(Number(mes.slice(5)) - 1) * (1 + tendencia * (i - 5.5)) * (0.96 + huella(`${clave}|${fabricante}|${mes}`) * 0.08);
            const monto = Math.round(pesos * factor);
            ventas.push([`${mes}-01`, c.id, zona, g.id, fabricante, Math.round(piezas * factor), monto]);
            if (propio) {
              const razon = i >= 8 ? desajuste : 0.97 + huella(`sap|${clave}|${mes}`) * 0.06;
              // Se factura en piezas y a precio de fabricante (la tienda se queda un margen de ~30 %).
              // El primer importe (a precio al público) se conserva para la pantalla ya publicada.
              const facturadas = Math.round(piezas * factor * razon);
              envios.push([`${mes}-01`, c.id, zona, g.id, Math.round(monto * razon), facturadas, Math.round(monto * razon * 0.7)]);
            }
          });
        }
      }
    }
    // Seis visitas quincenales a cada sucursal
    for (const t of tiendas) {
      const base = cumplimiento(t, c.id);
      for (let v = 0; v < 6; v++) {
        const fecha = new Date(Date.UTC(2026, 8, 8 + v * 14 + Math.floor(huella(`${t.nombre}|dia|${v}`) * 5))).toISOString().slice(0, 10);
        const nota = Math.max(35, Math.min(100, Math.round(base + (huella(`${t.nombre}|${c.id}|${v}`) - 0.5) * 14)));
        const agotados = Math.max(0, Math.round((88 - nota) / 7 + huella(`${t.nombre}|ago|${c.id}|${v}`) * 2 - 0.5));
        visitas.push([fecha, t.id, c.id, nota, agotados, PROMOTORES[Math.floor(huella(`${t.nombre}|promotor`) * PROMOTORES.length)]]);
      }
    }
  }
  return { ventas, envios, visitas };
}
