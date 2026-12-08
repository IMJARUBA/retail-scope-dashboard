// Giro "Category management": un fabricante de bebidas y enlatados. Los productos son los del
// planograma, con ventas distintas en cada sucursal según su tipo y zona. Todo es ficticio.
import { CATEGORIAS } from "../../lib/anaquel.ts";

const nombreProducto = (p) => (p.bebida ? p.nombre : `${p.marca} ${p.nombre}`);
// La tienda se queda un margen de ~30 % sobre el precio al público
const precioFabricante = (p) => Math.round(p.precio * 0.7 * 100) / 100;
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
export function huella(texto) {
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

const estacion = (m) => [0.9, 0.9, 0.98, 1.06, 1.14, 1.1, 1.02, 1.0, 1.04, 0.98, 1.04, 1.24][m];

export const CATEGORY = {
  tiendaPrefijo: "Súper",
  // Canales de venta del fabricante (se guardan en la tabla de distribuidores)
  distribuidores: [
    ["Autoservicio", "Autoservicio", 3],
    ["Clubes de precio", "Club", 3.5],
    ["Mayoreo", "Mayoreo", 3.5],
    ["Distribuidores", "Distribuidor", 4.5],
    ["Conveniencia", "Conveniencia", 4],
    ["Comercio electrónico", "Digital", 2],
  ],
  // Qué canal atiende a cada tipo de sucursal (posición en la lista de arriba)
  clientePorTipo: { hiper: [0, 1], super: [0], conveniencia: [4], barrio: [3, 2] },
  // Solo nuestras marcas: la competencia aparece en Mercado y en el planograma.
  categorias: CATEGORIAS.flatMap((c) =>
    c.grupos.flatMap((g) => {
      const productos = c.productos.filter((p) => p.grupo === g.id && p.fabricante === c.nuestro);
      return productos.length ? [[g.nombre, productos[0].margen, productos.map((p) => [nombreProducto(p), precioFabricante(p)])]] : [];
    }),
  ),
  segmentos: ["Autoservicio", "Mayoreo", "Conveniencia", "Distribuidores"],
  ticket: 1,
};

/**
 * Las ventas del fabricante, entrega por entrega. De dic 2025 a nov 2026 suman exactamente las piezas
 * facturadas que muestra "Mercado vs. ventas"; el resto es historia (y dic 2026 estimado).
 */
// Algunas sucursales se empezaron a surtir después de 2022 (son los "clientes nuevos").
const ALTAS = ["2023-06", "2024-04", "2025-03", "2026-03", "2026-07"];

export function facturacion(tiendas, envios) {
  const alta = new Map(tiendas.filter((t) => t.tipo === "conveniencia").slice(0, ALTAS.length).map((t, i) => [t.id, ALTAS[i]]));
  const enSap = new Map(envios.map((e) => [`${e[0].slice(0, 7)}|${e[1]}|${e[2]}|${e[3]}`, e]));
  const lineas = [];
  for (const c of CATEGORIAS) {
    for (const zona of [...new Set(tiendas.map((t) => t.zona))]) {
      for (const g of c.grupos) {
        const productos = c.productos.filter((p) => p.grupo === g.id && p.fabricante === c.nuestro);
        const partes = tiendas.filter((t) => t.zona === zona).flatMap((t) => productos.map((p) => ({ t, p, peso: ventaSemanal(t, nombreProducto(p)) })));
        if (!partes.length) continue;
        for (let anio = 2022; anio <= 2026; anio++) {
          for (let m = 0; m < 12; m++) {
            const mes = `${anio}-${String(m + 1).padStart(2, "0")}`;
            const clave = `${mes}|${c.id}|${zona}|${g.id}`;
            const activas = partes.filter(({ t }) => (alta.get(t.id) ?? "") <= mes);
            const total = activas.reduce((a, x) => a + x.peso, 0);
            const sap = enSap.get(clave);
            const piezas = sap?.[5] ?? Math.round(total * 4.33 * estacion(m) * 0.93 ** (2026 - anio) * (0.95 + huella(clave) * 0.1));
            let acumulado = 0;
            let repartido = 0;
            const desde = lineas.length;
            for (const { t, p, peso } of activas) {
              acumulado += (piezas * peso) / total;
              const u = Math.round(acumulado) - repartido;
              repartido += u;
              // Se entrega en una o dos veces al mes (más veces en temporada alta)
              const dosVeces = huella(`${t.id}|${p.id}|${mes}`) < estacion(m) - 0.35;
              (dosVeces ? [Math.ceil(u / 2), Math.floor(u / 2)] : [u]).forEach((unidades, mitad) => {
                if (!unidades) return;
                const semana = (huella(`${t.id}|${p.id}`) < 0.5 ? 0 : 1) + mitad * 2;
                const dia = 1 + semana * 7 + Math.floor(huella(`${t.id}|${mes}|${semana}`) * 7);
                const neto = Math.round(unidades * precioFabricante(p) * 100) / 100;
                const margenPct = Math.round((p.margen + (huella(`${clave}|${p.id}`) - 0.5) * 6) * 100) / 100;
                lineas.push({ fecha: `${mes}-${String(dia).padStart(2, "0")}`, tiendaId: t.id, nombre: nombreProducto(p), unidades, neto, margen: Math.round(neto * margenPct) / 100, margenPct });
              });
            }
            // El importe facturado en SAP es la suma de estas mismas entregas
            if (sap) sap[6] = Math.round(lineas.slice(desde).reduce((t, x) => t + x.neto, 0) * 100) / 100;
          }
        }
      }
    }
  }
  return lineas;
}

// ---------- Presupuesto y forecast ----------
const marcaPorNombre = new Map(fichas.map(({ p }) => [nombreProducto(p), p.marca]));
export const marcaDe = (nombre) => marcaPorNombre.get(nombre);

/** Plan de 2026 por mes, canal y marca: presupuesto (fijado con el año anterior) y forecast (más cercano a lo real). */
export function plan(hechos, productos) {
  const marcas = new Map(productos.map((p) => [p.id, marcaDe(p.nombre)]));
  const suma = new Map(); // "mes|canal|marca" -> { aa, real } en piezas y pesos
  for (const h of hechos) {
    const anio = h.fecha.slice(0, 4);
    if (anio !== "2025" && anio !== "2026") continue;
    const clave = `${h.fecha.slice(5, 7)}|${h.distribuidorId}|${marcas.get(h.productoId)}`;
    const x = suma.get(clave) ?? { aa: [0, 0], real: [0, 0] };
    const destino = anio === "2025" ? x.aa : x.real;
    destino[0] += h.unidades;
    destino[1] += h.neto;
    suma.set(clave, x);
  }
  return [...suma].map(([clave, { aa, real }]) => {
    const [mes, canal, marca] = clave.split("|");
    const meta = 1.08 * (0.94 + huella(`ppto|${canal}|${marca}`) * 0.1) * (0.97 + huella(`ppto|${clave}`) * 0.06);
    const estimado = 0.93 + huella(`fcst|${canal}|${marca}`) * 0.12 + huella(`fcst|${clave}`) * 0.04;
    const base = [Math.max(aa[0], real[0] * 0.9), Math.max(aa[1], real[1] * 0.9)];
    return [`2026-${mes}-01`, Number(canal), marca, Math.round(base[0] * meta), Math.round(base[1] * meta), Math.round(real[0] * estimado), Math.round(real[1] * estimado)];
  });
}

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
              const u = ventaSemanal(t, nombreProducto(p)) * 4.33;
              piezas += u;
              pesos += u * p.precio;
            }
          }
          const clave = `${c.id}|${zona}|${g.id}`;
          const propio = fabricante === c.nuestro;
          const tendencia = (propio ? (cumple - 79) * 0.0016 : 0) + (huella(`${clave}|${fabricante}`) - 0.5) * 0.012;
          const desajuste = 0.82 + huella(`sap|${clave}`) * 0.42; // lo facturado no siempre sigue a lo vendido
          MESES.forEach((mes, i) => {
            const factor = estacion(Number(mes.slice(5)) - 1) * (1 + tendencia * (i - 5.5)) * (0.96 + huella(`${clave}|${fabricante}|${mes}`) * 0.08);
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

// ---------- Promotoría: ruta de noviembre, agotados y productos por caducar ----------
const CORTE = Date.UTC(2026, 10, 30); // cierre de noviembre 2026

export function promotoria(tiendas, visitas) {
  const rutas = [];
  const agotados = [];
  const caducidad = [];
  for (const t of tiendas) {
    const promotor = PROMOTORES[Math.floor(huella(`${t.nombre}|promotor`) * PROMOTORES.length)];
    // Una visita planeada por semana
    for (let semana = 0; semana < 4; semana++) {
      const fecha = `2026-11-${String(2 + semana * 7 + Math.floor(huella(`${t.nombre}|ruta|${semana}`) * 5)).padStart(2, "0")}`;
      const hecha = huella(`${t.nombre}|hecha|${semana}`) < 0.74 + huella(`asistencia|${promotor}`) * 0.25;
      rutas.push([fecha, t.id, promotor, hecha, hecha ? 35 + Math.floor(huella(`${t.nombre}|min|${semana}`) * 60) : 0]);
    }
    for (const c of CATEGORIAS) {
      const propios = c.productos.filter((p) => p.fabricante === c.nuestro);
      // Tantos agotados como vio el promotor en su última visita
      const ultima = visitas.filter((v) => v[1] === t.id && v[2] === c.id).sort((a, b) => b[0].localeCompare(a[0]))[0];
      [...propios].sort((a, b) => huella(`ago|${t.id}|${a.id}`) - huella(`ago|${t.id}|${b.id}`)).slice(0, ultima?.[4] ?? 0).forEach((p) => {
        const dias = 1 + Math.floor(huella(`dias|${t.id}|${p.id}`) * 8);
        const piezas = Math.max(1, Math.round((ventaSemanal(t, nombreProducto(p)) * dias) / 7));
        agotados.push([t.id, c.id, nombreProducto(p), dias, piezas, Math.round(piezas * precioFabricante(p) * 100) / 100]);
      });
      for (const p of propios) {
        if (huella(`cad|${t.id}|${p.id}`) >= 0.03) continue;
        const dias = 12 + Math.floor(huella(`vence|${t.id}|${p.id}`) * 74);
        const seVenden = Math.round((ventaSemanal(t, nombreProducto(p)) * dias) / 7);
        const piezas = Math.max(6, Math.round(seVenden * (0.6 + huella(`lote|${t.id}|${p.id}`) * 1.2)));
        const vence = new Date(CORTE + dias * 86400000).toISOString().slice(0, 10);
        caducidad.push([t.id, c.id, nombreProducto(p), vence, dias, piezas, Math.max(0, piezas - seVenden)]);
      }
    }
  }
  return { rutas, agotados, caducidad };
}
