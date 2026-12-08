// Configuración de cada giro de negocio de la demo.
// Cada giro vive en su propio esquema de la base de datos, con las mismas tablas.
// Para agregar un giro nuevo: súmalo aquí y genera sus datos (scripts/demo).

export type Giro = {
  id: string;
  nombre: string; // nombre mostrado en el selector
  marca: string; // nombre del producto en pantalla
  descripcion: string;
  schema: string; // esquema de Postgres (solo letras minúsculas y guion bajo)
  moneda: string; // prefijo mostrado en los importes
  mapa: { lat: number; lng: number; zoom: number };
};

export const GIROS: Giro[] = [
  {
    id: "category",
    nombre: "Category management",
    marca: "Retail Scope",
    descripcion: "Fabricante de chiles, salsas, vegetales enlatados y bebidas; las ventas son lo que factura a las sucursales de sus clientes",
    schema: "demo_category",
    moneda: "$",
    mapa: { lat: 23.2, lng: -102.2, zoom: 4.75 },
  },
  {
    id: "retail",
    nombre: "Retail y distribución",
    marca: "Retail Scope",
    descripcion: "Distribuidora de consumo con sucursales, mayoreo y venta en línea",
    schema: "demo_retail",
    moneda: "$",
    mapa: { lat: 23.2, lng: -102.2, zoom: 4.75 },
  },
  {
    id: "farmacia",
    nombre: "Farmacias",
    marca: "Retail Scope",
    descripcion: "Cadena de farmacias con medicamentos, cuidado personal y genéricos",
    schema: "demo_farmacia",
    moneda: "$",
    mapa: { lat: 23.2, lng: -102.2, zoom: 4.75 },
  },
  {
    id: "ferreteria",
    nombre: "Ferreterías",
    marca: "Retail Scope",
    descripcion: "Red de ferreterías con herramientas, construcción y electricidad",
    schema: "demo_ferreteria",
    moneda: "$",
    mapa: { lat: 23.2, lng: -102.2, zoom: 4.75 },
  },
  {
    id: "moda",
    nombre: "Moda y calzado",
    marca: "Retail Scope",
    descripcion: "Marca de ropa y calzado con tiendas físicas y venta en línea",
    schema: "demo_moda",
    moneda: "$",
    mapa: { lat: 23.2, lng: -102.2, zoom: 4.75 },
  },
];

export const GIRO_POR_DEFECTO = GIROS[0];
export const COOKIE_GIRO = "giro";

// Solo devuelve giros de la lista: nunca un valor que venga de fuera.
export function giroPorId(id?: string | null): Giro {
  return GIROS.find((g) => g.id === id) ?? GIRO_POR_DEFECTO;
}
