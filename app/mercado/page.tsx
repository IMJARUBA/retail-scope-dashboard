"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ClipboardCheck, PieChart, Receipt, ShoppingCart, Target, TrendingUp } from "lucide-react";
import { Esqueleto, Kpi, Pagina, Tarjeta } from "@/components/ui";
import { BarrasHorizontales, SerieTiempo } from "@/components/graficas";
import { CATEGORIAS, type Categoria } from "@/lib/anaquel";
import { dinero, mesConAnio, numero, porcentaje } from "@/lib/formato";

type Periodo = { mes: string; categoria: string; zona: string; segmento: string; piezas: number };
type Venta = Periodo & { fabricante: string; monto: number }; // monto a precio al público
type Envio = Periodo & { factura: number }; // importe a precio de fabricante
type Visita = { fecha: string; sucursal: number; nombre: string; zona: string; categoria: string; cumplimiento: number; agotados: number; promotor: string };
type Datos = { ventas: Venta[]; envios: Envio[]; visitas: Visita[] };

const COMPRADO = "#4f46e5"; // lo que compró la gente
const FACTURADO = "#e8710a"; // lo que se facturó a las tiendas

const suma = <T,>(lista: T[], f: (x: T) => number) => lista.reduce((a, x) => a + f(x), 0);
const promedio = <T,>(lista: T[], f: (x: T) => number) => (lista.length ? suma(lista, f) / lista.length : 0);
const puntos = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(1)} pts`;

type Accion = { texto: string; tono: string; urgencia: number };

/** Qué hacer con un segmento en una zona, según las tres fuentes. */
function recomendar(cambio: number, razon: number, cumple: number, vendido: number): Accion {
  const peso = vendido * (Math.abs(cambio) / 20 + Math.abs(razon - 1));
  if (cambio < -0.8 && cumple < 78) return { texto: "Corregir el acomodo en tienda", tono: "bg-rose-50 text-rose-700", urgencia: peso * 3 };
  if (razon > 1.1) return { texto: "Se acumula inventario: frenar pedido o promover", tono: "bg-amber-50 text-amber-700", urgencia: peso * 2 };
  if (razon < 0.92) return { texto: "Riesgo de agotado: subir el pedido", tono: "bg-amber-50 text-amber-700", urgencia: peso * 2 };
  if (cambio < -0.8) return { texto: "Revisar precio y surtido frente a la competencia", tono: "bg-rose-50 text-rose-700", urgencia: peso * 2 };
  if (cambio > 0.8) return { texto: "Va ganando: negociar más espacio", tono: "bg-emerald-50 text-emerald-700", urgencia: peso };
  return { texto: "Mantener", tono: "bg-slate-100 text-slate-500", urgencia: 0 };
}

export default function PaginaMercado() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [categoriaId, setCategoria] = useState(CATEGORIAS[0].id);
  const [zona, setZona] = useState("");
  const categoria = CATEGORIAS.find((c) => c.id === categoriaId)!;

  useEffect(() => {
    fetch("/api/mercado")
      .then((r) => r.json())
      .then((d) => (d.ventas ? setDatos(d) : setError(d.error ?? "No se pudo leer la información")))
      .catch(() => setError("No se pudo leer la información"));
  }, []);

  return (
    <Pagina titulo="Mercado contra ventas" descripcion="Primero el mercado completo, luego nuestra parte y al final lo que facturamos. En piezas y en las mismas tiendas y fechas." etiqueta="Demostración · datos simulados">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {CATEGORIAS.map((c) => (
            <button key={c.id} onClick={() => setCategoria(c.id)} aria-pressed={c.id === categoriaId} className={`rounded-lg px-3 py-1 text-[12px] font-medium ${c.id === categoriaId ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>
              {c.nombre}
            </button>
          ))}
        </div>
        <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Zona" className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700">
          <option value="">Todo el país</option>
          {[...new Set(datos?.ventas.map((v) => v.zona) ?? [])].sort().map((z) => <option key={z}>{z}</option>)}
        </select>
        <p className="ml-auto text-[11px] text-slate-500">
          <b>Nielsen</b>: lo que compra la gente, de todas las marcas · <b>SAP</b>: lo que facturamos · <b>Salesforce</b>: visitas en tienda
        </p>
      </div>
      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">{error}</p>}
      {!error && !datos && <Esqueleto className="h-[520px]" />}
      {datos && <Comparativo key={`${categoriaId}-${zona}`} datos={datos} categoria={categoria} zona={zona} />}
    </Pagina>
  );
}

function Comparativo({ datos, categoria: c, zona }: { datos: Datos; categoria: Categoria; zona: string }) {
  const [elegida, setElegida] = useState<{ zona: string; segmento: string } | null>(null);
  const nosotros = c.fabricantes[c.nuestro].nombre;

  const r = useMemo(() => {
    const ventas = datos.ventas.filter((v) => v.categoria === c.id);
    const envios = datos.envios.filter((v) => v.categoria === c.id);
    const visitas = datos.visitas.filter((v) => v.categoria === c.id);
    const meses = [...new Set(ventas.map((v) => v.mes))].sort();
    const ahora = new Set(meses.slice(-3));
    const antes = new Set(meses.slice(-6, -3));

    const medir = (z: string, segmento = "") => {
      const en = <T extends Periodo>(x: T) => (!z || x.zona === z) && (!segmento || x.segmento === segmento);
      const mercado = ventas.filter(en);
      const parte = (periodo: Set<string>) => {
        const del = mercado.filter((v) => periodo.has(v.mes));
        const nuestras = del.filter((v) => v.fabricante === c.nuestro);
        const propio = suma(nuestras, (v) => v.piezas);
        const total = suma(del, (v) => v.piezas);
        const pesos = suma(del, (v) => v.monto);
        return { propio, total, participacion: total ? (100 * propio) / total : 0, enPesos: pesos ? (100 * suma(nuestras, (v) => v.monto)) / pesos : 0 };
      };
      const hoy = parte(ahora);
      const previo = parte(antes);
      const enviados = envios.filter((v) => en(v) && ahora.has(v.mes));
      const facturado = suma(enviados, (v) => v.piezas);
      return { hoy, previo, facturado, factura: suma(enviados, (v) => v.factura), razon: hoy.propio ? facturado / hoy.propio : 1 };
    };

    const visitasZona = visitas.filter((v) => !zona || v.zona === zona);
    const total = medir(zona);
    const fabricantes = Object.entries(c.fabricantes)
      .map(([id, f]) => ({
        nombre: f.nombre,
        color: id === c.nuestro ? COMPRADO : "#94a3b8",
        valor: total.hoy.total ? (100 * suma(ventas.filter((v) => v.fabricante === id && ahora.has(v.mes) && (!zona || v.zona === zona)), (v) => v.piezas)) / total.hoy.total : 0,
      }))
      .sort((a, b) => b.valor - a.valor);

    const zonas = zona ? [zona] : [...new Set(ventas.map((v) => v.zona))];
    const filas = zonas
      .flatMap((z) => {
        const cumple = promedio(visitas.filter((v) => v.zona === z), (v) => v.cumplimiento);
        return c.grupos.flatMap((g) => {
          const m = medir(z, g.id);
          if (!m.hoy.propio) return [];
          const cambio = m.hoy.participacion - m.previo.participacion;
          return [{ zona: z, segmento: g.id, nombre: g.nombre, ...m, cambio, cumple, accion: recomendar(cambio, m.razon, cumple, m.hoy.propio) }];
        });
      })
      .sort((a, b) => b.accion.urgencia - a.accion.urgencia);

    return { total, meses, ventas, envios, fabricantes, filas, visitas: visitasZona };
  }, [datos, c, zona]);

  const foco = r.filas.find((f) => f.zona === elegida?.zona && f.segmento === elegida.segmento) ?? r.filas[0];
  // La gráfica sigue al renglón elegido en "Dónde actuar"
  const serie = useMemo(() => r.meses.map((mes) => {
    const del = (x: Periodo) => x.mes === mes && x.zona === foco?.zona && x.segmento === foco.segmento;
    return {
      etiqueta: mesConAnio(`${mes}-01`),
      comprado: suma(r.ventas.filter((v) => del(v) && v.fabricante === c.nuestro), (v) => v.piezas),
      facturado: suma(r.envios.filter(del), (v) => v.piezas),
    };
  }), [r, c, foco]);
  const sucursales = useMemo(() => {
    const porSucursal = new Map<number, Visita[]>();
    for (const v of datos.visitas) if (v.categoria === c.id && v.zona === foco?.zona) porSucursal.set(v.sucursal, [...(porSucursal.get(v.sucursal) ?? []), v]);
    return [...porSucursal.values()]
      .map((lista) => {
        const ultima = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
        return { ...ultima, cumple: promedio(lista, (v) => v.cumplimiento), visitas: lista.length };
      })
      .sort((a, b) => a.cumple - b.cumple);
  }, [datos, c, foco?.zona]);

  const { total } = r;
  const cumple = promedio(r.visitas, (v) => v.cumplimiento);
  const crecimiento = total.previo.total ? (100 * (total.hoy.total - total.previo.total)) / total.previo.total : 0;
  const diferencia = total.facturado - total.hoy.propio; // positivo: se queda en las tiendas

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="1 · Mercado completo · Nielsen" valor={numero(total.hoy.total)} variacion={crecimiento} nota="piezas, todas las marcas, 3 meses" icono={PieChart} acento="violeta" />
        <Kpi titulo={`2 · ${nosotros} · Nielsen`} valor={numero(total.hoy.propio)} nota={`${porcentaje(total.hoy.participacion)} del mercado (${puntos(total.hoy.participacion - total.previo.participacion)}) · ${porcentaje(total.hoy.enPesos)} en pesos`} icono={ShoppingCart} acento="azul" />
        <Kpi titulo="3 · Facturamos · SAP" valor={numero(total.facturado)} nota={`${diferencia >= 0 ? "sobran" : "faltan"} ${numero(Math.abs(diferencia))} piezas · ${dinero(total.factura)} facturados`} icono={Receipt} acento="naranja" />
        <Kpi titulo="Acomodo cumplido · Salesforce" valor={porcentaje(cumple, 0)} nota={`${r.visitas.length} visitas · ${suma(r.visitas, (v) => v.agotados)} agotados vistos`} icono={ClipboardCheck} acento="verde" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Tarjeta titulo={`${foco?.nombre} en ${foco?.zona}: facturado contra comprado`} subtitulo={`Piezas de ${nosotros} · si lo facturado va por arriba, se queda inventario en las tiendas`} icono={TrendingUp} alto={290}>
          <SerieTiempo formato={numero} datos={serie} series={[{ clave: "comprado", nombre: "Compró la gente (Nielsen)", color: COMPRADO, tipo: "linea" }, { clave: "facturado", nombre: "Facturado (SAP)", color: FACTURADO, tipo: "linea" }]} />
        </Tarjeta>
        <Tarjeta titulo="Quién tiene el mercado" subtitulo="Participación en piezas, últimos 3 meses" icono={PieChart} acento="violeta" alto={290}>
          <BarrasHorizontales datos={r.fabricantes} formato={(n) => porcentaje(n)} anchoEtiquetas={110} />
        </Tarjeta>
      </div>

      <Tarjeta titulo="Dónde actuar" subtitulo="Ordenado por lo más urgente · toca un renglón para ver su gráfica y sus sucursales" icono={Target} acento="rojo">
        <div className="max-h-[360px] overflow-auto">
          <table className="w-full min-w-[960px] text-[12px]">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-slate-400">
                {["Zona", "Segmento", "Mercado total", "Nuestra parte", "Cambio", "Facturado", "Sobra o falta", "Acomodo cumplido", "Qué hacer"].map((t) => <th key={t} className="px-2 py-2 font-bold">{t}</th>)}
              </tr>
            </thead>
            <tbody>
              {r.filas.map((f) => {
                const activa = foco?.zona === f.zona && foco.segmento === f.segmento;
                return (
                  <tr key={`${f.zona}-${f.segmento}`} onClick={() => setElegida(f)} aria-selected={activa} className={`cursor-pointer border-b border-slate-100 ${activa ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                    <td className="px-2 py-2 font-medium text-slate-800">{f.zona}</td>
                    <td className="px-2 py-2">{f.nombre}</td>
                    <td className="px-2 py-2 tabular-nums">{numero(f.hoy.total)}</td>
                    <td className="px-2 py-2 tabular-nums">{numero(f.hoy.propio)} <span className="text-slate-400">· {porcentaje(f.hoy.participacion)}</span></td>
                    <td className={`px-2 py-2 tabular-nums ${f.cambio < -0.8 ? "text-rose-600" : f.cambio > 0.8 ? "text-emerald-600" : "text-slate-500"}`}>{puntos(f.cambio)}</td>
                    <td className="px-2 py-2 tabular-nums">{numero(f.facturado)}</td>
                    <td className="px-2 py-2 tabular-nums">{f.facturado >= f.hoy.propio ? "+" : "−"}{numero(Math.abs(f.facturado - f.hoy.propio))}</td>
                    <td className="px-2 py-2 tabular-nums">{porcentaje(f.cumple, 0)}</td>
                    <td className="px-2 py-2"><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${f.accion.tono}`}>{f.accion.texto}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      {foco && (
        <Tarjeta titulo={`Sucursales de la zona ${foco.zona}`} subtitulo="Visitas registradas en Salesforce, de la que menos cumple a la que más" icono={ClipboardCheck} acento="verde">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {sucursales.slice(0, 6).map((s) => (
              <Link key={s.sucursal} href={`/anaquel?categoria=${c.id}&sucursal=${s.sucursal}`} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:border-indigo-300">
                <b className={`w-12 text-[18px] ${s.cumple < 70 ? "text-rose-600" : s.cumple < 82 ? "text-amber-600" : "text-emerald-600"}`}>{Math.round(s.cumple)}%</b>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-slate-800">{s.nombre}</span>
                  <span className="block truncate text-[11px] text-slate-400">{s.agotados} agotados · visitó {s.promotor} el {s.fecha.slice(8)}/{s.fecha.slice(5, 7)}</span>
                </span>
                <span className="flex items-center gap-1 text-[11px] text-indigo-600">Ver planograma <ArrowRight size={12} className="transition group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </Tarjeta>
      )}
    </>
  );
}
