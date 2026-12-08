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
