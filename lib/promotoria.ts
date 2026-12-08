// Tipos y cuentas que comparten la pantalla de inicio y la de promotoría.
export type Tienda = { id: number; nombre: string; ciudad: string; zona: string; lat: number; lng: number; cumplimiento: number };
export type Ruta = { fecha: string; sucursal: number; promotor: string; hecha: boolean; minutos: number };
export type Agotado = { sucursal: number; categoria: string; producto: string; dias: number; piezas: number; perdido: number };
export type Lote = { sucursal: number; categoria: string; producto: string; vence: string; dias: number; piezas: number; riesgo: number };
export type DatosPromotoria = { tiendas: Tienda[]; rutas: Ruta[]; agotados: Agotado[]; caducidad: Lote[] };

export const suma = <T,>(lista: T[], f: (x: T) => number) => lista.reduce((a, x) => a + f(x), 0);
export const promedio = <T,>(lista: T[], f: (x: T) => number) => (lista.length ? suma(lista, f) / lista.length : 0);

/** Verde, ámbar o rojo según qué tanto se cumple el acomodo. */
export const semaforo = (cumple: number) => (cumple >= 82 ? "#059669" : cumple >= 72 ? "#d97706" : "#e11d48");

/** Un punto por ciudad (varias sucursales comparten ubicación). */
export function porCiudad(tiendas: Tienda[], detalle: (grupo: Tienda[]) => { valor: number; texto: string; color: string }) {
  return [...new Set(tiendas.map((t) => t.ciudad))].map((ciudad) => {
    const grupo = tiendas.filter((t) => t.ciudad === ciudad);
    return { nombre: ciudad, lat: grupo[0].lat, lng: grupo[0].lng, ...detalle(grupo) };
  });
}
