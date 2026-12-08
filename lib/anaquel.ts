// Anaquel (planograma): catálogos ficticios y cálculo del acomodo.
// Las ventas imitan un reporte de mercado por tienda; no son datos reales ni marcas reales.
// El frente se reparte en bloques verticales (un bloque por grupo) y, dentro de cada repisa,
// cada producto recibe columnas según lo que vende.

export type Envase = "lata" | "botella";

export type Producto = {
  id: string;
  nombre: string;
  fabricante: string;
  marca: string;
  grupo: string; // bloque del anaquel
  variedad: string;
  tamano: string;
  envase: Envase;
  ancho: number; // diámetro, cm
  alto: number; // cm
  precio: number; // pesos
  semana: number; // piezas por tienda a la semana, promedio del año
  hoy: number; // peso con el que hoy recibe espacio
  color: string; // color de la etiqueta o del líquido
};

export type Grupo = { id: string; nombre: string; color: string };
export type Escenario = { id: string; nombre: string; factor: (p: Producto) => number };

export type Categoria = {
  id: string;
  nombre: string;
  descripcion: string;
  pieza: string; // cómo se llaman los envases en pantalla
  nombreGrupo: string;
  fabricantes: Record<string, { nombre: string; color: string }>;
  nuestro: string;
  grupos: Grupo[];
  mezclaHoy: Record<string, number>;
  productos: Producto[];
  escenarios: Escenario[];
  /** Si cada repisa es un tamaño (de abajo hacia arriba). */
  repisasPorTamano?: string[];
  anchos: number[]; // cm
  fondo: number; // piezas una detrás de otra
};

export type Mezcla = Record<string, number>;

// ---------------------------------------------------------------- Enlatados

const LATA: Record<string, [number, number]> = { "105 g": [6.6, 6], "220 g": [7.6, 9], "380 g": [8.6, 11.5], "400 g": [8.6, 11.5] };
const COLOR_MARCA: Record<string, string> = { "Cosecha Mayor": "#b91c1c", "Doña Pilar": "#9d174d", "Rancho Azul": "#1d4ed8", "Don Tello": "#15803d", "Súper Ahorro": "#6b7280" };
const FAB_LATA: Record<string, string> = { "Cosecha Mayor": "cosecha", "Doña Pilar": "cosecha", "Rancho Azul": "rancho", "Don Tello": "tello", "Súper Ahorro": "tienda" };

function lata(grupo: string, marca: string, variedad: string, tamano: string, precio: number, semana: number, hoy: number): Producto {
  const [ancho, alto] = LATA[tamano];
  return {
    id: `${grupo}|${marca}|${variedad}`, nombre: `${variedad} ${tamano}`, fabricante: FAB_LATA[marca], marca, grupo, variedad, tamano,
    envase: "lata", ancho, alto, precio, semana, hoy, color: COLOR_MARCA[marca],
  };
}

const ENLATADOS: Categoria = {
  id: "enlatados",
  nombre: "Chiles y vegetales",
  descripcion: "Enlatados: cuánto espacio merece cada producto según lo que compra el mercado.",
  pieza: "Latas",
  nombreGrupo: "Segmento",
  fabricantes: {
    cosecha: { nombre: "Grupo Cosecha", color: "#b91c1c" },
    rancho: { nombre: "Alimentos Rancho Azul", color: "#1d4ed8" },
    tello: { nombre: "Conservas Don Tello", color: "#15803d" },
    tienda: { nombre: "Marca de tienda", color: "#6b7280" },
  },
  nuestro: "cosecha",
  grupos: [
    { id: "ch105", nombre: "Chiles chicos", color: "#e11d48" },
    { id: "ch220", nombre: "Chiles medianos", color: "#f97316" },
    { id: "ch380", nombre: "Chiles grandes", color: "#d97706" },
    { id: "ve220", nombre: "Vegetales medianos", color: "#16a34a" },
    { id: "ve400", nombre: "Vegetales grandes", color: "#0d9488" },
  ],
  mezclaHoy: { ch105: 15, ch220: 22, ch380: 21, ve220: 22, ve400: 20 },
  anchos: [120, 240, 360],
  fondo: 3,
  productos: [
    lata("ch105", "Cosecha Mayor", "Jalapeños en rajas", "105 g", 11.5, 43, 2),
    lata("ch105", "Cosecha Mayor", "Chipotles adobados", "105 g", 16.9, 33, 1),
    lata("ch105", "Rancho Azul", "Jalapeños en rajas", "105 g", 10.9, 31, 3),
    lata("ch105", "Súper Ahorro", "Jalapeños en rajas", "105 g", 8.5, 18, 2),
    lata("ch220", "Cosecha Mayor", "Jalapeños enteros", "220 g", 19.9, 37, 2),
    lata("ch220", "Cosecha Mayor", "Jalapeños en rajas", "220 g", 19.9, 53, 2),
    lata("ch220", "Rancho Azul", "Jalapeños en rajas", "220 g", 18.5, 35, 3),
    lata("ch220", "Don Tello", "Serranos en escabeche", "220 g", 21, 18, 2),
    lata("ch380", "Cosecha Mayor", "Jalapeños enteros", "380 g", 31.5, 20, 1),
    lata("ch380", "Rancho Azul", "Jalapeños en rajas", "380 g", 29.9, 14, 2),
    lata("ch380", "Don Tello", "Chipotles adobados", "380 g", 36, 8, 2),
    lata("ve220", "Doña Pilar", "Granos de elote", "220 g", 15.5, 28, 2),
    lata("ve220", "Don Tello", "Chícharo con zanahoria", "220 g", 14.9, 15, 3),
    lata("ve220", "Súper Ahorro", "Granos de elote", "220 g", 11.9, 13, 2),
    lata("ve400", "Doña Pilar", "Ensalada de verduras", "400 g", 24.5, 9, 2),
    lata("ve400", "Don Tello", "Granos de elote", "400 g", 25.9, 8, 3),
    lata("ve400", "Rancho Azul", "Champiñones", "400 g", 33, 5, 2),
  ],
  escenarios: [
    { id: "anual", nombre: "Promedio del año", factor: () => 1 },
    { id: "patrias", nombre: "Fiestas patrias", factor: (p) => (p.grupo.startsWith("ch") ? 1.5 : 0.95) },
    { id: "cuaresma", nombre: "Cuaresma", factor: (p) => (p.grupo.startsWith("ve") ? 1.7 : p.variedad.startsWith("Chipotles") ? 1.3 : 0.9) },
    { id: "decembrina", nombre: "Temporada decembrina", factor: (p) => (p.variedad === "Ensalada de verduras" ? 3 : p.variedad === "Granos de elote" ? 1.6 : p.variedad.startsWith("Chipotles") ? 1.4 : 1) },
  ],
};

// ---------------------------------------------------------------- Refrescos

const BOTELLA: Record<string, { envase: Envase; ancho: number; alto: number; precio: number; capacidad: number }> = {
  "3 L": { envase: "botella", ancho: 12.4, alto: 35, precio: 46, capacidad: 54 },
  "2 L": { envase: "botella", ancho: 10.4, alto: 31, precio: 34, capacidad: 66 },
  "600 ml": { envase: "botella", ancho: 7, alto: 23, precio: 19, capacidad: 99 },
  "355 ml": { envase: "lata", ancho: 6.6, alto: 12.2, precio: 17, capacidad: 105 },
};

// marca, fabricante, sabor, color, preferencia del comprador, espacio que recibe hoy, tamaños
const MARCAS_REFRESCO: [string, string, string, string, number, number, string[]][] = [
  ["Aurora", "aurora", "cola", "#c81e1e", 40, 3, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Aurora Cero", "aurora", "cola", "#1f2937", 14, 2, ["2 L", "600 ml", "355 ml"]],
  ["Boreal", "boreal", "cola", "#1d4ed8", 17, 4, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Tres Ríos Cola", "rios", "cola", "#7c2d92", 6, 3, ["3 L", "2 L", "600 ml"]],
  ["Limbo", "aurora", "lima", "#16a34a", 7, 2, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Chispa", "boreal", "lima", "#65a30d", 4, 3, ["2 L", "600 ml", "355 ml"]],
  ["Naranjísima", "aurora", "naranja", "#f97316", 9, 2, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Solazo", "boreal", "naranja", "#ea580c", 4, 3, ["2 L", "600 ml", "355 ml"]],
  ["Citrina", "aurora", "toronja", "#e11d74", 5, 2, ["3 L", "2 L", "600 ml"]],
  ["Pomelo Río", "rios", "toronja", "#d4a017", 5, 3, ["2 L", "600 ml", "355 ml"]],
  ["Pomar", "aurora", "manzana", "#b45309", 6, 2, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Manzanares", "rios", "manzana", "#92700c", 4, 3, ["2 L", "600 ml"]],
];

const SABORES: Grupo[] = [
  { id: "cola", nombre: "Cola", color: "#b91c1c" },
  { id: "lima", nombre: "Lima-limón", color: "#16a34a" },
  { id: "naranja", nombre: "Naranja", color: "#f97316" },
  { id: "toronja", nombre: "Toronja", color: "#db2777" },
  { id: "manzana", nombre: "Manzana", color: "#a16207" },
];

function refrescos(): Producto[] {
  const out: Producto[] = [];
  for (const [tamano, t] of Object.entries(BOTELLA)) {
    const deEste = MARCAS_REFRESCO.filter((m) => m[6].includes(tamano));
    const total = deEste.reduce((a, m) => a + m[4], 0);
    for (const [marca, fabricante, sabor, color, gusto, hoy] of deEste) {
      out.push({
        id: `${marca}|${tamano}`, nombre: `${marca} ${tamano}`, fabricante, marca, grupo: sabor, variedad: SABORES.find((s) => s.id === sabor)!.nombre, tamano,
        envase: t.envase, ancho: t.ancho, alto: t.alto, precio: t.precio, color, hoy,
        // La repisa de cada tamaño vende a la semana cerca de 1.3 veces lo que le cabe
        semana: Math.max(1, Math.round((t.capacidad * 1.3 * gusto) / total)),
      });
    }
  }
  return out;
}

const REFRESCOS: Categoria = {
  id: "refrescos",
  nombre: "Refrescos",
  descripcion: "Colas y sabores en todos sus tamaños: quién ocupa el anaquel y quién vende.",
  pieza: "Envases",
  nombreGrupo: "Sabor",
  fabricantes: {
    aurora: { nombre: "Grupo Aurora", color: "#c81e1e" },
    boreal: { nombre: "Bebidas Boreal", color: "#1d4ed8" },
    rios: { nombre: "Tres Ríos", color: "#7c2d92" },
  },
  nuestro: "aurora",
  grupos: SABORES,
  mezclaHoy: { cola: 40, lima: 16, naranja: 17, toronja: 14, manzana: 13 },
  anchos: [240, 360, 480],
  fondo: 3,
  repisasPorTamano: ["3 L", "2 L", "600 ml", "355 ml"],
  productos: refrescos(),
  escenarios: [
    { id: "anual", nombre: "Promedio del año", factor: () => 1 },
    { id: "calor", nombre: "Temporada de calor", factor: (p) => (p.tamano === "600 ml" || p.tamano === "355 ml" ? 1.45 : 1) * (p.grupo === "toronja" || p.grupo === "lima" ? 1.5 : 1) },
    { id: "fiestas", nombre: "Fiestas y reuniones", factor: (p) => (p.tamano === "3 L" || p.tamano === "2 L" ? 1.6 : 0.85) * (p.grupo === "cola" ? 1.2 : 1) },
    { id: "salud", nombre: "Sube lo sin azúcar", factor: (p) => (p.marca === "Aurora Cero" ? 2.6 : p.grupo === "cola" ? 0.85 : 1) },
  ],
};

export const CATEGORIAS: Categoria[] = [REFRESCOS, ENLATADOS];

// ---------------------------------------------------------------- Cálculo

export const unidades = (p: Producto, e: Escenario) => p.semana * e.factor(p);
export const venta = (p: Producto, e: Escenario) => unidades(p, e) * p.precio;

/** Reparte `total` en enteros proporcionales a los pesos, sin desviarse por redondeo. */
function repartir(pesos: number[], total: number): number[] {
  const suma = pesos.reduce((a, b) => a + b, 0);
  const exactos = pesos.map((p) => (suma ? (total * p) / suma : total / pesos.length));
  const enteros = exactos.map(Math.floor);
  let falta = total - enteros.reduce((a, b) => a + b, 0);
  exactos
    .map((v, i) => [v - enteros[i], i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (falta-- > 0) enteros[i]++;
    });
  return enteros;
}

/** Participación de cada grupo en las ventas del mercado: es la mezcla sugerida. */
export function mezclaSugerida(c: Categoria, e: Escenario): Mezcla {
  const pct = repartir(c.grupos.map((g) => c.productos.filter((p) => p.grupo === g.id).reduce((a, p) => a + venta(p, e), 0)), 100);
  return Object.fromEntries(c.grupos.map((g, i) => [g.id, pct[i]]));
}

/** Cambia un grupo y reajusta los demás en proporción para que todo siga sumando 100. */
export function ajustarMezcla(mezcla: Mezcla, id: string, valor: number): Mezcla {
  const v = Math.max(0, Math.min(100, Math.round(valor)));
  const otros = Object.keys(mezcla).filter((k) => k !== id);
  const partes = repartir(otros.map((k) => mezcla[k]), 100 - v);
  const nueva: Mezcla = { ...mezcla, [id]: v };
  otros.forEach((k, i) => (nueva[k] = partes[i]));
  return nueva;
}

export type Columna = { p: Producto; x: number; nivel: number }; // x = centro, cm desde la izquierda
export type Bloque = { id: string; x: number; ancho: number };
export type Acomodo = {
  categoria: Categoria;
  columnas: Columna[];
  bloques: Bloque[];
  frentes: Record<string, number>;
  repisas: { y: number; alto: number; nombre?: string }[]; // de abajo hacia arriba, cm
  anchoCm: number;
};

const BASE = 12; // altura de la primera repisa, cm

export function acomodar(c: Categoria, e: Escenario, mezcla: Mezcla, anchoCm: number, niveles: number, criterio: "hoy" | "mercado"): Acomodo {
  const filas = c.repisasPorTamano
    ? c.repisasPorTamano.map((t) => ({ nombre: t as string | undefined, productos: c.productos.filter((p) => p.tamano === t) }))
    : Array.from({ length: niveles }, () => ({ nombre: undefined as string | undefined, productos: c.productos }));

  let y = BASE;
  const repisas = filas.map((f) => {
    const alto = c.repisasPorTamano ? Math.max(...f.productos.map((p) => p.alto)) + 5 : 19;
    const r = { y, alto, nombre: f.nombre };
    y += alto;
    return r;
  });

  const columnas: Columna[] = [];
  const bloques: Bloque[] = [];
  const frentes: Record<string, number> = {};
  const orden = Object.keys(c.fabricantes);
  let inicio = 0;

  for (const g of c.grupos) {
    const ancho = (anchoCm * (mezcla[g.id] ?? 0)) / 100;
    bloques.push({ id: g.id, x: inicio, ancho });
    filas.forEach((fila, nivel) => {
      const peso = (p: Producto) => (criterio === "mercado" ? venta(p, e) : p.hoy);
      const lista = fila.productos.filter((p) => p.grupo === g.id).sort((a, b) => peso(b) - peso(a));
      if (!lista.length) return;
      const paso = Math.max(...lista.map((p) => p.ancho)) + 0.4;
      const caben = Math.floor((ancho + 0.001) / paso);

      // Una columna para cada producto (los que más venden primero); las demás, en proporción a su peso.
      const cuantas: number[] = lista.map((_, i) => (i < caben ? 1 : 0));
      for (let libre = caben - cuantas.reduce((a, b) => a + b, 0); libre > 0; libre--) {
        let mejor = 0;
        lista.forEach((p, i) => {
          if (peso(p) / (cuantas[i] + 1) > peso(lista[mejor]) / (cuantas[mejor] + 1)) mejor = i;
        });
        cuantas[mejor]++;
      }

      // Bloque por fabricante y marca: quedan juntos y en el mismo orden en todas las repisas.
      const juntos = lista
        .map((p, i) => ({ p, n: cuantas[i] }))
        .sort((a, b) => orden.indexOf(a.p.fabricante) - orden.indexOf(b.p.fabricante) || a.p.marca.localeCompare(b.p.marca));
      const margen = (ancho - caben * paso) / 2;
      let col = 0;
      for (const { p, n } of juntos) {
        frentes[p.id] = (frentes[p.id] ?? 0) + n;
        for (let k = 0; k < n; k++, col++) columnas.push({ p, x: inicio + margen + col * paso + paso / 2, nivel });
      }
    });
    inicio += ancho;
  }
  return { categoria: c, columnas, bloques, frentes, repisas, anchoCm };
}

/** Días que dura el producto en anaquel antes de agotarse, con la venta promedio. */
export const diasInventario = (p: Producto, e: Escenario, frentes: number, fondo: number) => (frentes * fondo) / (unidades(p, e) / 7);

export type Resumen = { frentes: number; piezas: number; riesgo: number; ventaSemana: number };

/**
 * Indicadores del acomodo. La venta estimada es ilustrativa: supone que dar el doble de
 * frentes sube la venta cerca de 11 % y que un producto con menos de 3 días de inventario pierde parte de ella.
 */
export function resumir(a: Acomodo, referencia: Acomodo, e: Escenario): Resumen {
  const { fondo, productos } = a.categoria;
  let frentes = 0, riesgo = 0, total = 0;
  for (const p of productos) {
    const n = a.frentes[p.id] ?? 0;
    const base = referencia.frentes[p.id] ?? 0;
    frentes += n;
    if (diasInventario(p, e, n, fondo) < 3) riesgo++;
    if (!n) continue;
    const espacio = Math.pow(n / Math.max(1, base), 0.15);
    // Cuando se agota, 4 de cada 10 compradores no eligen otro producto: esa venta se pierde.
    const surtido = (x: number) => 1 - 0.4 * Math.max(0, 1 - diasInventario(p, e, x, fondo) / 3);
    total += venta(p, e) * espacio * (base ? surtido(n) / surtido(base) : surtido(n));
  }
  return { frentes, piezas: frentes * fondo, riesgo, ventaSemana: total };
}

/** Parte del frente (en ancho) y de las ventas que tiene un conjunto de productos. */
export function participacion(a: Acomodo, e: Escenario, ids: Set<string>) {
  const ancho = a.columnas.reduce((s, c) => s + c.p.ancho, 0);
  const propio = a.columnas.filter((c) => ids.has(c.p.id)).reduce((s, c) => s + c.p.ancho, 0);
  const total = a.categoria.productos.reduce((s, p) => s + venta(p, e), 0);
  const suyo = a.categoria.productos.filter((p) => ids.has(p.id)).reduce((s, p) => s + venta(p, e), 0);
  const repisas = [...new Set(a.columnas.filter((c) => ids.has(c.p.id)).map((c) => a.repisas.length - c.nivel))].sort();
  return { anaquel: ancho ? (100 * propio) / ancho : 0, ventas: total ? (100 * suyo) / total : 0, repisas };
}
