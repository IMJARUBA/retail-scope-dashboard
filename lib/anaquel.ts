// Anaquel (planograma): catálogo ficticio y cálculo automático del acomodo.
// Orden de las decisiones (árbol de decisión del comprador):
//   1. Segmento: bloques que corren de izquierda a derecha.
//   2. Formato: cada repisa es un tamaño; lo pesado abajo, lo individual a la altura de los ojos.
//   3. Sabor o variedad y marca: cada producto ocupa un solo lugar, junto a los suyos.
//   4. Frentes: según lo que vende en esa sucursal. Lo que no cabe sale de su surtido.
// El mismo catálogo alimenta las ventas por sucursal de la demo (scripts/demo).

export type Envase = "lata" | "botella";

export type Producto = {
  id: string;
  nombre: string;
  fabricante: string;
  marca: string;
  grupo: string; // segmento
  variedad: string; // sabor o variedad
  tamano: string;
  formato: string; // repisa a la que pertenece
  envase: Envase;
  bebida: boolean;
  liquido?: string; // color del contenido de una botella
  ancho: number; // diámetro, cm
  alto: number; // cm
  precio: number; // pesos
  margen: number; // % sobre el precio
  semana: number; // piezas a la semana en un supermercado promedio
  color: string;
};

export type Grupo = { id: string; nombre: string; color: string };
export type Escenario = { id: string; nombre: string; factor: (p: Producto) => number };
export type Tienda = Escenario & { medidas: Medidas };

/** Sucursal con sus ventas semanales por producto (como las entregaría el punto de venta). */
export type Sucursal = { id: number; nombre: string; ciudad: string; estado: string; zona: string; tipo: string; ventas: Record<string, number> };

export type Categoria = {
  id: string;
  nombre: string;
  descripcion: string;
  pieza: string; // cómo se llaman los envases en pantalla
  nombreGrupo: string;
  fabricantes: Record<string, { nombre: string; color: string }>;
  nuestro: string;
  grupos: Grupo[];
  productos: Producto[];
  escenarios: Escenario[];
  tiendas: Tienda[]; // formatos de tienda: tamaño de mueble y hábitos de compra
  formatos: string[]; // de abajo hacia arriba
};

export type Mezcla = Record<string, number>;
export type Mueble = "gondola" | "cabecera" | "refrigerador";
export type Medidas = { mueble: Mueble; ancho: number; alto: number; fondo: number; pisos: number }; // cm

type Base = Omit<Producto, "semana">;

/** Venta semanal base según lo que cabe en cada repisa y cuánto se mueve cada tamaño. */
function calibrar(lista: [Base, number][], m: Medidas, rota: Record<string, number>): Producto[] {
  return lista.map(([p, gusto]) => {
    const mismos = lista.filter(([q]) => q.formato === p.formato);
    const ancho = mismos.reduce((a, [q]) => a + q.ancho, 0) / mismos.length;
    const capacidad = Math.floor(m.ancho / ancho) * (p.envase === "lata" ? 2 : 1) * Math.min(8, Math.floor((m.fondo - 2) / ancho));
    const total = mismos.reduce((a, [, g]) => a + g, 0);
    return { ...p, semana: Math.max(1, Math.round((capacidad * rota[p.formato] * gusto) / total)) };
  });
}

// ---------------------------------------------------------------- Bebidas

const TAMANOS: Record<string, { formato: string; envase: Envase; ancho: number; alto: number; precio: number }> = {
  "3 L": { formato: "3 L", envase: "botella", ancho: 12.4, alto: 35, precio: 46 },
  "2 L": { formato: "1.5 y 2 L", envase: "botella", ancho: 10.4, alto: 31, precio: 34 },
  "1.5 L": { formato: "1.5 y 2 L", envase: "botella", ancho: 9, alto: 31, precio: 29 },
  "1 L": { formato: "1 L", envase: "botella", ancho: 8.4, alto: 28, precio: 24 },
  "600 ml": { formato: "600 ml", envase: "botella", ancho: 7, alto: 23, precio: 19 },
  "355 ml": { formato: "Lata", envase: "lata", ancho: 6.6, alto: 12.2, precio: 17 },
  "473 ml": { formato: "Lata", envase: "lata", ancho: 6.6, alto: 15.5, precio: 36 },
};

// marca, fabricante, segmento, sabor, color, líquido, preferencia, precio relativo, tamaños
const BEBIDAS: [string, string, string, string, string, string, number, number, string[]][] = [
  ["Aurora", "aurora", "cola", "Cola regular", "#c81e1e", "#33160c", 32, 1, ["3 L", "2 L", "1 L", "600 ml", "355 ml"]],
  ["Boreal", "boreal", "cola", "Cola regular", "#1d4ed8", "#33160c", 13, 0.94, ["3 L", "2 L", "1 L", "600 ml", "355 ml"]],
  ["Tres Ríos Cola", "rios", "cola", "Cola regular", "#7c2d92", "#33160c", 5, 0.8, ["3 L", "2 L", "600 ml"]],
  ["Aurora Cero", "aurora", "cola", "Cola sin azúcar", "#1f2937", "#33160c", 14, 1, ["2 L", "1 L", "600 ml", "355 ml"]],
  ["Boreal Black", "boreal", "cola", "Cola sin azúcar", "#111111", "#2a120a", 5, 0.94, ["600 ml", "355 ml"]],
  ["Naranjísima", "aurora", "sabor", "Naranja", "#f97316", "#f57c0c", 11, 0.95, ["3 L", "2 L", "1 L", "600 ml", "355 ml"]],
  ["Solazo", "boreal", "sabor", "Naranja", "#ea580c", "#fb8f1e", 4, 0.9, ["2 L", "600 ml", "355 ml"]],
  ["Limbo", "aurora", "sabor", "Lima-limón", "#16a34a", "#cfeab0", 9, 0.95, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Chispa", "boreal", "sabor", "Lima-limón", "#65a30d", "#d9f0c2", 4, 0.9, ["2 L", "600 ml"]],
  ["Citrina", "aurora", "sabor", "Toronja", "#e11d74", "#f492a8", 5, 0.95, ["2 L", "1 L", "600 ml"]],
  ["Pomelo Río", "rios", "sabor", "Toronja", "#d4a017", "#f6d9a0", 4, 0.85, ["3 L", "600 ml", "355 ml"]],
  ["Pomar", "aurora", "sabor", "Manzana", "#b45309", "#c98a1d", 6, 0.95, ["3 L", "2 L", "600 ml", "355 ml"]],
  ["Manzanares", "rios", "sabor", "Manzana", "#92700c", "#b98a2a", 3, 0.85, ["2 L", "600 ml"]],
  ["Brisa Durazno", "aurora", "te", "Té helado", "#d97706", "#a8561b", 8, 1.05, ["1.5 L", "1 L", "600 ml"]],
  ["Brisa Verde", "aurora", "te", "Té helado", "#4d7c0f", "#b7a640", 3, 1.05, ["1 L", "600 ml"]],
  ["Huerta Mango", "boreal", "te", "Néctar", "#ca8a04", "#f6a21c", 4, 1.15, ["1 L", "355 ml"]],
  ["Huerta Guayaba", "boreal", "te", "Néctar", "#db2777", "#f2958a", 2, 1.15, ["1 L", "355 ml"]],
  ["Voltio", "boreal", "energia", "Energética", "#0f172a", "#111827", 8, 1, ["473 ml"]],
  ["Voltio Cero", "boreal", "energia", "Energética", "#0369a1", "#111827", 3, 1, ["473 ml"]],
  ["Rayo", "rios", "energia", "Energética", "#15803d", "#111827", 3, 0.85, ["473 ml"]],
  ["Manantial", "aurora", "agua", "Agua natural", "#0284c7", "#dff3fd", 22, 0.55, ["1.5 L", "1 L", "600 ml"]],
  ["Nevada", "boreal", "agua", "Agua natural", "#2563eb", "#e5f2fd", 14, 0.52, ["1.5 L", "1 L", "600 ml"]],
  ["Burbuja Fina", "rios", "agua", "Agua mineral", "#0d9488", "#e0f6f2", 9, 0.8, ["1.5 L", "600 ml", "355 ml"]],
];

const MARGEN_BEBIDA: Record<string, number> = { cola: 22, sabor: 26, te: 31, energia: 38, agua: 34 };

const MEDIDAS_BEBIDAS: Medidas = { mueble: "gondola", ancho: 270, alto: 200, fondo: 42, pisos: 5 };

const bebidas: [Base, number][] = BEBIDAS.flatMap(([marca, fabricante, grupo, variedad, color, liquido, gusto, relativo, tamanos]) =>
  tamanos.map((tamano): [Base, number] => {
    const t = TAMANOS[tamano];
    return [
      {
        id: `${marca}|${tamano}`, nombre: `${marca} ${tamano}`, fabricante, marca, grupo, variedad, tamano, formato: t.formato,
        envase: t.envase, bebida: true, liquido, ancho: t.ancho, alto: t.alto, precio: Math.round(t.precio * relativo * 2) / 2,
        margen: MARGEN_BEBIDA[grupo], color,
      },
      gusto,
    ];
  }),
);

const REFRESCOS: Categoria = {
  id: "refrescos",
  nombre: "Bebidas",
  descripcion: "El planograma de cada sucursal se calcula solo a partir de sus ventas.",
  pieza: "Envases",
  nombreGrupo: "Segmento",
  fabricantes: {
    aurora: { nombre: "Grupo Aurora", color: "#c81e1e" },
    boreal: { nombre: "Bebidas Boreal", color: "#1d4ed8" },
    rios: { nombre: "Tres Ríos", color: "#7c2d92" },
  },
  nuestro: "aurora",
  grupos: [
    { id: "cola", nombre: "Colas", color: "#b91c1c" },
    { id: "sabor", nombre: "Sabores", color: "#f97316" },
    { id: "te", nombre: "Té y néctar", color: "#a16207" },
    { id: "energia", nombre: "Energéticas", color: "#334155" },
    { id: "agua", nombre: "Agua", color: "#0284c7" },
  ],
  formatos: ["3 L", "1.5 y 2 L", "1 L", "600 ml", "Lata"],
  productos: calibrar(bebidas, MEDIDAS_BEBIDAS, { "3 L": 0.9, "1.5 y 2 L": 1.25, "1 L": 0.8, "600 ml": 1.3, Lata: 0.7 }),
  escenarios: [
    { id: "anual", nombre: "Promedio del año", factor: () => 1 },
    { id: "calor", nombre: "Temporada de calor", factor: (p) => (p.tamano === "600 ml" || p.envase === "lata" ? 1.3 : 1) * (p.grupo === "agua" ? 1.6 : p.grupo === "te" ? 1.3 : 1) },
    { id: "fiestas", nombre: "Fiestas y reuniones", factor: (p) => (p.tamano === "3 L" || p.tamano === "2 L" ? 1.6 : 0.85) * (p.grupo === "cola" ? 1.2 : 1) },
    { id: "salud", nombre: "Sube lo sin azúcar", factor: (p) => (p.variedad === "Cola sin azúcar" ? 2.2 : p.grupo === "agua" ? 1.4 : p.variedad === "Cola regular" ? 0.85 : 1) },
  ],
  tiendas: [
    { id: "super", nombre: "Supermercado", factor: () => 1, medidas: MEDIDAS_BEBIDAS },
    { id: "hiper", nombre: "Hipermercado", factor: (p) => (p.tamano === "3 L" || p.tamano === "2 L" ? 1.7 : 1.3), medidas: { ...MEDIDAS_BEBIDAS, ancho: 360 } },
    { id: "conveniencia", nombre: "Tienda de conveniencia", factor: (p) => (p.tamano === "600 ml" || p.envase === "lata" ? 0.9 : 0.25) * (p.grupo === "energia" ? 1.8 : 1), medidas: { mueble: "refrigerador", ancho: 210, alto: 200, fondo: 45, pisos: 5 } },
    { id: "barrio", nombre: "Tienda de barrio", factor: (p) => (p.tamano === "3 L" ? 0.7 : p.grupo === "cola" ? 0.7 : 0.4), medidas: { mueble: "gondola", ancho: 180, alto: 180, fondo: 42, pisos: 4 } },
  ],
};

// ---------------------------------------------------------------- Enlatados

const LATA: Record<string, [string, number, number]> = {
  "105 g": ["105 g", 6.6, 6], "210 g": ["220 g", 7.6, 9], "220 g": ["220 g", 7.6, 9],
  "380 g": ["380 g", 8.6, 11.5], "400 g": ["380 g", 8.6, 11.5], "800 g": ["800 g", 10, 15],
};
const FAB_LATA: Record<string, string> = { "Cosecha Mayor": "cosecha", "Doña Pilar": "cosecha", "Rancho Azul": "rancho", "Don Tello": "tello", "Súper Ahorro": "tienda" };
const COLOR_MARCA: Record<string, string> = { "Cosecha Mayor": "#b91c1c", "Doña Pilar": "#9d174d", "Rancho Azul": "#1d4ed8", "Don Tello": "#15803d", "Súper Ahorro": "#6b7280" };

// segmento, marca, variedad, tamaño, precio, preferencia
const ENLATADOS_BASE: [string, string, string, string, number, number][] = [
  ["chiles", "Cosecha Mayor", "Jalapeños en rajas", "105 g", 11.5, 43],
  ["chiles", "Cosecha Mayor", "Chipotles adobados", "105 g", 16.9, 33],
  ["chiles", "Rancho Azul", "Jalapeños en rajas", "105 g", 10.9, 28],
  ["chiles", "Don Tello", "Chipotles adobados", "105 g", 15.9, 12],
  ["chiles", "Súper Ahorro", "Jalapeños en rajas", "105 g", 8.5, 15],
  ["chiles", "Cosecha Mayor", "Jalapeños enteros", "220 g", 19.9, 37],
  ["chiles", "Cosecha Mayor", "Jalapeños en rajas", "220 g", 19.9, 53],
  ["chiles", "Cosecha Mayor", "Chipotles adobados", "220 g", 28, 24],
  ["chiles", "Rancho Azul", "Jalapeños en rajas", "220 g", 18.5, 35],
  ["chiles", "Don Tello", "Serranos en escabeche", "220 g", 21, 14],
  ["chiles", "Cosecha Mayor", "Jalapeños enteros", "380 g", 31.5, 20],
  ["chiles", "Rancho Azul", "Jalapeños en rajas", "380 g", 29.9, 14],
  ["chiles", "Don Tello", "Chipotles adobados", "380 g", 36, 8],
  ["chiles", "Súper Ahorro", "Jalapeños enteros", "380 g", 23.5, 7],
  ["chiles", "Cosecha Mayor", "Jalapeños en rajas", "800 g", 58, 12],
  ["chiles", "Rancho Azul", "Jalapeños enteros", "800 g", 54, 7],
  ["salsas", "Doña Pilar", "Salsa casera", "210 g", 17.5, 54],
  ["salsas", "Doña Pilar", "Salsa verde", "210 g", 17.5, 46],
  ["salsas", "Rancho Azul", "Salsa casera", "210 g", 16.5, 26],
  ["salsas", "Don Tello", "Salsa ranchera", "210 g", 18, 16],
  ["salsas", "Doña Pilar", "Salsa casera", "380 g", 27, 19],
  ["salsas", "Doña Pilar", "Salsa verde", "380 g", 27, 16],
  ["salsas", "Súper Ahorro", "Salsa verde", "380 g", 19.5, 10],
  ["salsas", "Doña Pilar", "Salsa verde", "800 g", 46, 8],
  ["vegetales", "Doña Pilar", "Granos de elote", "220 g", 15.5, 45],
  ["vegetales", "Don Tello", "Chícharo con zanahoria", "220 g", 14.9, 21],
  ["vegetales", "Súper Ahorro", "Granos de elote", "220 g", 11.9, 19],
  ["vegetales", "Doña Pilar", "Champiñones", "220 g", 24, 14],
  ["vegetales", "Doña Pilar", "Ensalada de verduras", "400 g", 24.5, 14],
  ["vegetales", "Don Tello", "Granos de elote", "400 g", 25.9, 13],
  ["vegetales", "Rancho Azul", "Champiñones", "400 g", 33, 8],
  ["vegetales", "Doña Pilar", "Granos de elote", "800 g", 42, 6],
  ["vegetales", "Don Tello", "Ensalada de verduras", "800 g", 44, 5],
];

const MARGEN_LATA: Record<string, number> = { chiles: 29, salsas: 33, vegetales: 25 };

const MEDIDAS_LATAS: Medidas = { mueble: "gondola", ancho: 180, alto: 175, fondo: 35, pisos: 5 };

const latas: [Base, number][] = ENLATADOS_BASE.map(([grupo, marca, variedad, tamano, precio, gusto]) => {
  const [formato, ancho, alto] = LATA[tamano];
  return [
    {
      id: `${marca}|${variedad}|${tamano}`, nombre: `${variedad} ${tamano}`, fabricante: FAB_LATA[marca], marca, grupo, variedad, tamano, formato,
      envase: "lata", bebida: false, ancho, alto, precio, margen: MARGEN_LATA[grupo] + (marca === "Súper Ahorro" ? 6 : 0), color: COLOR_MARCA[marca],
    },
    gusto,
  ];
});

const ENLATADOS: Categoria = {
  id: "enlatados",
  nombre: "Chiles, salsas y vegetales",
  descripcion: "El planograma de cada sucursal se calcula solo a partir de sus ventas.",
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
    { id: "chiles", nombre: "Chiles", color: "#e11d48" },
    { id: "salsas", nombre: "Salsas", color: "#f97316" },
    { id: "vegetales", nombre: "Vegetales", color: "#16a34a" },
  ],
  formatos: ["800 g", "380 g", "220 g", "105 g"],
  productos: calibrar(latas, MEDIDAS_LATAS, { "800 g": 0.25, "380 g": 0.7, "220 g": 1.3, "105 g": 1.1 }),
  escenarios: [
    { id: "anual", nombre: "Promedio del año", factor: () => 1 },
    { id: "patrias", nombre: "Fiestas patrias", factor: (p) => (p.grupo === "chiles" ? 1.5 : p.grupo === "salsas" ? 1.3 : 0.95) },
    { id: "cuaresma", nombre: "Cuaresma", factor: (p) => (p.grupo === "vegetales" ? 1.7 : p.variedad.startsWith("Chipotles") ? 1.3 : 0.9) },
    { id: "decembrina", nombre: "Temporada decembrina", factor: (p) => (p.variedad === "Ensalada de verduras" ? 3 : p.variedad === "Granos de elote" ? 1.6 : p.variedad.startsWith("Chipotles") ? 1.4 : 1) },
  ],
  tiendas: [
    { id: "super", nombre: "Supermercado", factor: () => 1, medidas: MEDIDAS_LATAS },
    { id: "hiper", nombre: "Hipermercado", factor: (p) => (p.formato === "800 g" ? 2 : 1.35), medidas: { ...MEDIDAS_LATAS, ancho: 270, alto: 190 } },
    { id: "conveniencia", nombre: "Tienda de conveniencia", factor: (p) => (p.formato === "105 g" ? 0.6 : p.formato === "220 g" ? 0.35 : 0.08), medidas: { mueble: "gondola", ancho: 90, alto: 150, fondo: 35, pisos: 4 } },
    { id: "barrio", nombre: "Tienda de barrio", factor: (p) => (p.formato === "105 g" ? 0.7 : p.formato === "220 g" ? 0.5 : 0.2), medidas: { mueble: "gondola", ancho: 120, alto: 160, fondo: 35, pisos: 4 } },
  ],
};

export const CATEGORIAS: Categoria[] = [REFRESCOS, ENLATADOS];

/** Convierte las ventas de una sucursal en lo que usa el cálculo del planograma. */
export function tiendaDeSucursal(c: Categoria, s: Sucursal): Tienda {
  return {
    id: String(s.id),
    nombre: s.nombre,
    factor: (p) => (s.ventas[p.id] ?? 0) / p.semana,
    medidas: c.tiendas.find((t) => t.id === s.tipo)!.medidas,
  };
}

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

/** Mezcla sugerida: a cada segmento, espacio según su parte de la venta (pesos) y de la rotación (piezas). */
export function mezclaSugerida(c: Categoria, e: Escenario): Mezcla {
  const parte = (medida: (p: Producto) => number) => {
    const total = c.productos.reduce((a, p) => a + medida(p), 0);
    return c.grupos.map((g) => c.productos.filter((p) => p.grupo === g.id).reduce((a, p) => a + medida(p), 0) / total);
  };
  const pesos = parte((p) => venta(p, e));
  const piezas = parte((p) => unidades(p, e));
  const pct = repartir(pesos.map((v, i) => v + piezas[i]), 100);
  return Object.fromEntries(c.grupos.map((g, i) => [g.id, pct[i]]));
}

/** Cambia un segmento y reajusta los demás en proporción para que todo siga sumando 100. */
export function ajustarMezcla(mezcla: Mezcla, id: string, valor: number): Mezcla {
  const v = Math.max(0, Math.min(100, Math.round(valor)));
  const otros = Object.keys(mezcla).filter((k) => k !== id);
  const partes = repartir(otros.map((k) => mezcla[k]), 100 - v);
  const nueva: Mezcla = { ...mezcla, [id]: v };
  otros.forEach((k, i) => (nueva[k] = partes[i]));
  return nueva;
}

export type Cambios = { espacio: Record<string, number>; aLosOjos: string[] }; // ajustes hechos a mano
export const SIN_CAMBIOS: Cambios = { espacio: {}, aLosOjos: [] };

export type Zona = "ojos" | "manos" | "alto" | "piso";
export const ZONAS: Record<Zona, { nombre: string; efecto: number }> = {
  // efecto = cuánto ayuda a la venta estar en esa altura (supuesto de la demostración)
  ojos: { nombre: "Altura de los ojos", efecto: 1.12 },
  manos: { nombre: "Altura de las manos", efecto: 1.05 },
  alto: { nombre: "Parte alta", efecto: 0.94 },
  piso: { nombre: "Parte baja", efecto: 0.9 },
};
const OJOS = 140; // cm desde el piso

export type Columna = { p: Producto; x: number; nivel: number; apilado: number }; // x = centro, cm desde la izquierda
export type Bloque = { id: string; x: number; ancho: number };
export type Repisa = { y: number; alto: number; nombre: string; zona: Zona; bloques: Bloque[] };
export type Acomodo = {
  categoria: Categoria;
  medidas: Medidas;
  columnas: Columna[];
  bloques: Bloque[]; // ancho promedio de cada segmento
  frentes: Record<string, number>;
  piezas: Record<string, number>; // frentes × apilado × fondo
  repisas: Repisa[]; // de abajo hacia arriba
  profundidad: (p: Producto) => number;
};

export const BASE_MUEBLE = 12; // altura de la primera repisa, cm

/** Qué formatos van en cada repisa (de abajo hacia arriba): lo pesado abajo. */
function formatosPorRepisa(c: Categoria, e: Escenario, pisos: number): string[][] {
  const grupos = c.formatos.map((f) => ({ formatos: [f], venta: c.productos.filter((p) => p.formato === f).reduce((a, p) => a + venta(p, e), 0) }));
  // Con pocas repisas se juntan los formatos vecinos que menos venden
  while (grupos.length > pisos) {
    let i = 0;
    for (let k = 1; k < grupos.length - 1; k++) if (grupos[k].venta + grupos[k + 1].venta < grupos[i].venta + grupos[i + 1].venta) i = k;
    grupos.splice(i, 2, { formatos: [...grupos[i].formatos, ...grupos[i + 1].formatos], venta: grupos[i].venta + grupos[i + 1].venta });
  }
  // Con repisas de sobra, las extra son para lo que más vende (el formato más pesado se queda en una)
  const cuantas = grupos.map(() => 1);
  for (let libre = pisos - grupos.length; libre > 0; libre--) {
    let mejor = grupos.length > 1 ? 1 : 0;
    grupos.forEach((g, i) => {
      if (i && g.venta / (cuantas[i] + 1) > grupos[mejor].venta / (cuantas[mejor] + 1)) mejor = i;
    });
    cuantas[mejor]++;
  }
  return grupos.flatMap((g, i) => Array.from({ length: cuantas[i] }, () => g.formatos));
}

/** Reparte las repisas dentro del alto disponible; si no caben, usa menos. */
function repisasDe(c: Categoria, e: Escenario, m: Medidas): (Repisa & { formatos: string[] })[] {
  const util = m.alto - BASE_MUEBLE - (m.mueble === "refrigerador" ? 8 : 0);
  const suma = (x: number[]) => x.reduce((a, b) => a + b, 0);
  for (let n = Math.max(1, m.pisos); n >= 1; n--) {
    const formatos = formatosPorRepisa(c, e, n);
    const altos = (veces: (p: Producto) => number) => formatos.map((f) => Math.max(...c.productos.filter((p) => f.includes(p.formato)).map((p) => p.alto * veces(p))) + 4);
    // Las latas se apilan de dos en dos si el alto alcanza
    const holgado = altos((p) => (p.envase === "lata" ? 2 : 1));
    const minimos = suma(holgado) <= util ? holgado : altos(() => 1);
    if (suma(minimos) > util && n > 1) continue;
    const extra = Math.max(0, util - suma(minimos)) / n;
    let y = BASE_MUEBLE;
    return minimos.map((min, i) => {
      const alto = min + extra;
      const mira = y + min / 2;
      const zona: Zona = mira < 60 ? "piso" : mira < 108 ? "manos" : mira <= 168 ? "ojos" : "alto";
      const r = { y, alto, zona, nombre: formatos[i].join(" y "), formatos: formatos[i], bloques: [] as Bloque[] };
      y += alto;
      return r;
    });
  }
  return [];
}

/** Ancho de cada segmento en una repisa. Un segmento presente recibe al menos un frente. */
function repartirAncho(pesos: number[], minimos: number[], total: number): number[] {
  const fijo = pesos.map(() => false);
  for (;;) {
    const libre = total - minimos.reduce((a, v, i) => a + (fijo[i] ? v : 0), 0);
    const suma = pesos.reduce((a, v, i) => a + (fijo[i] ? 0 : v), 0);
    const anchos = pesos.map((v, i) => (fijo[i] ? minimos[i] : suma ? (libre * v) / suma : 0));
    if (libre < 0) {
      const t = pesos.reduce((a, b) => a + b, 0);
      return pesos.map((v) => (t ? (total * v) / t : 0));
    }
    const corto = anchos.findIndex((v, i) => v < minimos[i] - 0.001);
    if (corto < 0) return anchos;
    fijo[corto] = true;
  }
}

/**
 * Arma el planograma con las ventas que se le den (`e`): frentes según la venta,
 * lo más vendido a la altura de los ojos y cada marca junta.
 */
export function acomodar(c: Categoria, e: Escenario, mezcla: Mezcla, m: Medidas, cambios: Cambios = SIN_CAMBIOS): Acomodo {
  const filas = repisasDe(c, e, m);
  const profundidad = (p: Producto) => Math.max(1, Math.min(8, Math.floor((m.fondo - 2) / p.ancho)));
  const apilado = (p: Producto, alto: number) => (p.envase === "lata" && p.alto * 2 + 3 <= alto ? 2 : 1);
  // El doble de venta no pide el doble de frentes: así ningún producto acapara la repisa
  const peso = (p: Producto) => Math.sqrt(venta(p, e)) * Math.pow(1.6, cambios.espacio[p.id] ?? 0);
  const prioridad = (p: Producto) => (cambios.aLosOjos.includes(p.id) ? 1e12 : 0) + venta(p, e);
  const porAltura = filas.map((_, i) => i).sort((a, b) => Math.abs(filas[a].y + filas[a].alto / 2 - OJOS) - Math.abs(filas[b].y + filas[b].alto / 2 - OJOS));
  const fabricantes = Object.keys(c.fabricantes);
  const variedades = [...new Set(c.productos.map((p) => p.variedad))];
  const marcas = [...new Set(c.productos.map((p) => p.marca))];

  // 1. Cada producto se asigna a una repisa de su formato (o a la de los ojos si así se pidió)
  const enRepisa: Producto[][] = filas.map(() => []);
  const subidos = new Set<string>();
  for (const p of c.productos.filter((x) => cambios.aLosOjos.includes(x.id))) {
    const nivel = porAltura.find((i) => filas[i].alto >= p.alto + 3);
    if (nivel === undefined) continue;
    enRepisa[nivel].push(p);
    subidos.add(p.id);
  }
  const juegos = new Map<string, number[]>();
  porAltura.forEach((i) => juegos.set(filas[i].nombre, [...(juegos.get(filas[i].nombre) ?? []), i]));
  for (const niveles of juegos.values()) {
    for (const g of c.grupos) {
      const lista = c.productos.filter((p) => p.grupo === g.id && filas[niveles[0]].formatos.includes(p.formato) && !subidos.has(p.id)).sort((a, b) => prioridad(b) - prioridad(a));
      // Si el formato tiene dos repisas, lo que más vende va en la más cercana a los ojos
      lista.forEach((p, i) => enRepisa[niveles[i % niveles.length]].push(p));
      niveles.forEach((nivel, turno) => {
        if (lista.length && turno >= lista.length) enRepisa[nivel].push(lista[0]);
      });
    }
  }

  // 2. En cada repisa: ancho por segmento y, dentro de él, los frentes de cada producto
  const columnas: Columna[] = [];
  filas.forEach((fila, nivel) => {
    const porGrupo = c.grupos.map((g) => enRepisa[nivel].filter((p) => p.grupo === g.id).sort((a, b) => prioridad(b) - prioridad(a)));
    const anchos = repartirAncho(
      c.grupos.map((g, i) => (porGrupo[i].length ? Math.max(0.0001, mezcla[g.id] ?? 0) : 0)),
      porGrupo.map((l) => (l.length ? Math.max(...l.map((p) => p.ancho)) + 0.3 : 0)),
      m.ancho,
    );
    let inicio = 0;
    porGrupo.forEach((candidatos, i) => {
      const ancho = anchos[i];
      fila.bloques.push({ id: c.grupos[i].id, x: inicio, ancho });
      // Un frente para cada producto, empezando por el que más vende; lo que no cabe queda fuera
      const lista: Producto[] = [];
      let usado = 0;
      for (const p of candidatos) {
        if (usado + p.ancho + 0.3 > ancho + 0.001) continue;
        lista.push(p);
        usado += p.ancho + 0.3;
      }
      const cuantos = lista.map(() => 1);
      // Primero, que nada se agote antes de 3 días; después, el espacio sobrante según la venta
      const corto = (p: Producto, n: number) => n * apilado(p, fila.alto) * profundidad(p) < (unidades(p, e) * 3) / 7;
      for (;;) {
        let mejor = -1;
        let urgente = false;
        lista.forEach((p, k) => {
          if (usado + p.ancho + 0.3 > ancho + 0.001) return;
          const falta = corto(p, cuantos[k]);
          if (mejor < 0 || (falta && !urgente) || (falta === urgente && peso(p) / (cuantos[k] + 0.5) > peso(lista[mejor]) / (cuantos[mejor] + 0.5))) {
            mejor = k;
            urgente = falta;
          }
        });
        if (mejor < 0) break;
        cuantos[mejor]++;
        usado += lista[mejor].ancho + 0.3;
      }
      // Orden dentro del segmento: variedad, fabricante y marca
      const sabor = (p: Producto) => variedades.indexOf(p.variedad);
      const ordenados = lista
        .map((p, k) => ({ p, n: cuantos[k] }))
        .sort((a, b) => sabor(a.p) - sabor(b.p) || fabricantes.indexOf(a.p.fabricante) - fabricantes.indexOf(b.p.fabricante) || marcas.indexOf(a.p.marca) - marcas.indexOf(b.p.marca) || a.p.ancho - b.p.ancho);
      const frentes = ordenados.reduce((a, o) => a + o.n, 0);
      const holgura = frentes ? Math.max(0, ancho - usado) / frentes : 0;
      let x = inicio;
      for (const { p, n } of ordenados) {
        for (let k = 0; k < n; k++) {
          const paso = p.ancho + 0.3 + holgura;
          columnas.push({ p, x: x + paso / 2, nivel, apilado: apilado(p, fila.alto) });
          x += paso;
        }
      }
      inicio += ancho;
    });
  });

  let x = 0;
  const bloques: Bloque[] = c.grupos.map((g, i) => {
    const ancho = filas.reduce((a, f) => a + f.bloques[i].ancho, 0) / filas.length;
    const b = { id: g.id, x, ancho };
    x += ancho;
    return b;
  });

  const frentes: Record<string, number> = {};
  const piezas: Record<string, number> = {};
  for (const col of columnas) {
    frentes[col.p.id] = (frentes[col.p.id] ?? 0) + 1;
    piezas[col.p.id] = (piezas[col.p.id] ?? 0) + col.apilado * profundidad(col.p);
  }
  return { categoria: c, medidas: m, columnas, bloques, frentes, piezas, repisas: filas, profundidad };
}

export type Clase = "A" | "B" | "C";

/** Curva ABC: A = productos que juntos hacen el 80 % de la venta, B = el siguiente 15 %, C = el resto. */
export function clasificar(c: Categoria, e: Escenario): Record<string, Clase> {
  const total = c.productos.reduce((a, p) => a + venta(p, e), 0);
  let acumulado = 0;
  return Object.fromEntries(
    [...c.productos]
      .sort((a, b) => venta(b, e) - venta(a, e))
      .map((p): [string, Clase] => {
        const antes = acumulado / total;
        acumulado += venta(p, e);
        return [p.id, antes < 0.8 ? "A" : antes < 0.95 ? "B" : "C"];
      }),
  );
}

/** Días que dura el producto en anaquel antes de agotarse, con la venta promedio. */
export const diasInventario = (p: Producto, e: Escenario, a: Acomodo) => (a.piezas[p.id] ?? 0) / Math.max(0.001, unidades(p, e) / 7);

/** Efecto promedio de la altura a la que quedó un producto. */
function altura(a: Acomodo, id: string) {
  const suyas = a.columnas.filter((c) => c.p.id === id);
  return suyas.length ? suyas.reduce((s, c) => s + ZONAS[a.repisas[c.nivel].zona].efecto, 0) / suyas.length : 1;
}

export type Resumen = { frentes: number; piezas: number; riesgo: number; surtido: number; ventaSemana: number; margenSemana: number; porMetro: number };

/**
 * Indicadores del acomodo. La venta estimada es ilustrativa: considera cuántos frentes tiene
 * cada producto, a qué altura quedó y lo que se pierde si no alcanza para 3 días.
 */
export function resumir(a: Acomodo, referencia: Acomodo, e: Escenario): Resumen {
  let frentes = 0, piezas = 0, riesgo = 0, surtido = 0, total = 0, margen = 0;
  // Cuando se agota, 4 de cada 10 compradores no eligen otro producto: esa venta se pierde.
  const disponible = (p: Producto, x: Acomodo) => 1 - 0.4 * Math.max(0, 1 - diasInventario(p, e, x) / 3);
  for (const p of a.categoria.productos) {
    const n = a.frentes[p.id] ?? 0;
    if (!n) {
      // Si el producto no está, 6 de cada 10 compradores se llevan otro
      total += venta(p, e) * 0.6;
      margen += (venta(p, e) * 0.6 * p.margen) / 100;
      continue;
    }
    const base = referencia.frentes[p.id] ?? 0;
    frentes += n;
    piezas += a.piezas[p.id] ?? 0;
    surtido++;
    if (diasInventario(p, e, a) < 3) riesgo++;
    const espacio = Math.pow(n / Math.max(1, base), 0.15);
    const vista = base ? altura(a, p.id) / altura(referencia, p.id) : 1;
    const estimada = venta(p, e) * espacio * vista * (base ? disponible(p, a) / disponible(p, referencia) : disponible(p, a));
    total += estimada;
    margen += (estimada * p.margen) / 100;
  }
  const metros = (a.medidas.ancho / 100) * a.repisas.length;
  return { frentes, piezas, riesgo, surtido, ventaSemana: total, margenSemana: margen, porMetro: metros ? total / metros : 0 };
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
