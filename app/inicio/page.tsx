"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarCheck, CalendarClock, ClipboardCheck, Gauge, ListChecks, MapPinned, PackageX, PieChart, Scale, ShoppingCart, Target } from "lucide-react";
import { Esqueleto, Kpi, Pagina, Tarjeta } from "@/components/ui";
import { CATEGORIAS } from "@/lib/anaquel";
import { dinero, numero, porcentaje } from "@/lib/formato";
import { porCiudad, promedio, semaforo, suma, type DatosPromotoria } from "@/lib/promotoria";

const MapaPuntos = dynamic(() => import("@/components/MapaPuntos"), { ssr: false, loading: () => <Esqueleto className="h-full w-full" /> });

type Plan = { filas: { mes: number; canal: string; actual_piezas: number; ppto_piezas: number }[] };
type Mercado = { ventas: { mes: string; categoria: string; zona: string; segmento: string; fabricante: string; piezas: number }[] };

const leer = async (ruta: string) => {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(ruta);
  return r.json();
};

/** Participación de nuestras marcas en los últimos 3 meses y en los 3 anteriores. */
function participacion(ventas: Mercado["ventas"]) {
  const meses = [...new Set(ventas.map((v) => v.mes))].sort();
  const parte = (periodo: string[], filtro: (v: Mercado["ventas"][number]) => boolean) => {
    const del = ventas.filter((v) => periodo.includes(v.mes) && filtro(v));
    const nuestras = del.filter((v) => CATEGORIAS.some((c) => c.id === v.categoria && c.nuestro === v.fabricante));
    const total = suma(del, (v) => v.piezas);
    return total ? (100 * suma(nuestras, (v) => v.piezas)) / total : 0;
  };
  return (filtro: (v: Mercado["ventas"][number]) => boolean) => ({ hoy: parte(meses.slice(-3), filtro), antes: parte(meses.slice(-6, -3), filtro) });
}

export default function Inicio() {
  const [datos, setDatos] = useState<{ plan: Plan; mercado: Mercado; promo: DatosPromotoria } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([leer("/api/comercial"), leer("/api/mercado"), leer("/api/promotoria")])
      .then(([plan, mercado, promo]) => setDatos({ plan, mercado, promo }))
      .catch(() => setError(true));
  }, []);

  return (
    <Pagina titulo="Qué atender hoy" descripcion="Ventas, mercado y tienda en una sola vista. Cierre de noviembre 2026." etiqueta="Demostración · datos simulados">
      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">No se pudo leer la información.</p>}
      {!error && !datos && <Esqueleto className="h-[520px]" />}
      {datos && <Resumen {...datos} />}
    </Pagina>
  );
}

function Resumen({ plan, mercado, promo }: { plan: Plan; mercado: Mercado; promo: DatosPromotoria }) {
  const mes = plan.filas.filter((f) => f.mes === 11);
  const real = suma(mes, (f) => f.actual_piezas);
  const avance = (100 * real) / suma(mes, (f) => f.ppto_piezas);
  const canal = [...new Set(mes.map((f) => f.canal))]
    .map((c) => {
      const suyas = mes.filter((f) => f.canal === c);
      const a = suma(suyas, (f) => f.actual_piezas);
      const p = suma(suyas, (f) => f.ppto_piezas);
      return { canal: c, avance: (100 * a) / p, faltan: p - a };
    })
    .sort((a, b) => b.faltan - a.faltan)[0];

  const medir = participacion(mercado.ventas);
  const total = medir(() => true);
  const caida = CATEGORIAS.flatMap((c) =>
    [...new Set(mercado.ventas.map((v) => v.zona))].flatMap((zona) =>
      c.grupos.map((g) => {
        const p = medir((v) => v.categoria === c.id && v.zona === zona && v.segmento === g.id);
        return { zona, nombre: g.nombre, puntos: p.hoy - p.antes, hoy: p.hoy };
      }),
    ),
  )
    .filter((x) => x.hoy)
    .sort((a, b) => a.puntos - b.puntos)[0];

  const cumple = promedio(promo.tiendas, (t) => t.cumplimiento);
  const perdido = suma(promo.agotados, (a) => a.perdido);
  const peor = promo.tiendas
    .map((t) => {
      const suyos = promo.agotados.filter((a) => a.sucursal === t.id);
      return { ...t, perdido: suma(suyos, (a) => a.perdido), agotados: suyos.length, categoria: [...suyos].sort((a, b) => b.perdido - a.perdido)[0]?.categoria };
    })
    .sort((a, b) => b.perdido - a.perdido)[0];
  const riesgo = promo.caducidad.filter((l) => l.riesgo > 0 && l.dias <= 30);
  const faltaron = promo.rutas.filter((r) => !r.hecha);

  const acciones = [
    { icono: Target, titulo: `${canal.canal} va en ${porcentaje(canal.avance)} del presupuesto`, detalle: `Faltaron ${numero(canal.faltan)} piezas en noviembre`, ruta: "/comercial", boton: "Ver canales" },
    { icono: Scale, titulo: `${caida.nombre} pierde mercado en la zona ${caida.zona}`, detalle: `${Math.abs(caida.puntos).toFixed(1)} puntos menos que hace 3 meses`, ruta: "/mercado", boton: "Ver mercado" },
    { icono: PackageX, titulo: `${peor.nombre}: ${peor.agotados} productos agotados`, detalle: `${dinero(peor.perdido)} de venta perdida`, ruta: `/anaquel?categoria=${peor.categoria}&sucursal=${peor.id}`, boton: "Ver planograma" },
    { icono: CalendarClock, titulo: `${riesgo.length} lotes por caducar en 30 días`, detalle: `${numero(suma(riesgo, (l) => l.riesgo))} piezas que no alcanzan a venderse`, ruta: "/promotoria?ver=caducidad", boton: "Ver lotes" },
    { icono: CalendarCheck, titulo: `${faltaron.length} visitas no se hicieron`, detalle: `En ${new Set(faltaron.map((r) => r.sucursal)).size} sucursales`, ruta: "/promotoria?ver=visitas", boton: "Ver ruta" },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Venta contra presupuesto" valor={porcentaje(avance)} nota={`${numero(real)} piezas en noviembre`} icono={Gauge} acento="naranja" />
        <Kpi titulo="Participación de mercado" valor={porcentaje(total.hoy)} nota={`${total.hoy >= total.antes ? "+" : ""}${(total.hoy - total.antes).toFixed(1)} puntos en 3 meses`} icono={PieChart} acento="violeta" />
        <Kpi titulo="Acomodo cumplido" valor={porcentaje(cumple, 0)} nota={`${promo.tiendas.filter((t) => t.cumplimiento < 72).length} sucursales en rojo`} icono={ClipboardCheck} acento="verde" />
        <Kpi titulo="Venta perdida por agotados" valor={dinero(perdido)} nota={`${promo.agotados.length} faltantes detectados`} icono={ShoppingCart} acento="rojo" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Tarjeta titulo="Prioridades" subtitulo="Toca una para ir al detalle" icono={ListChecks} acento="rojo">
          <ol className="space-y-2">
            {acciones.map((a, i) => (
              <li key={a.ruta}>
                <Link href={a.ruta} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><a.icono size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-slate-800">{i + 1}. {a.titulo}</span>
                    <span className="block text-[11px] text-slate-500">{a.detalle}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-indigo-600">{a.boton} <ArrowRight size={12} className="transition group-hover:translate-x-0.5" /></span>
                </Link>
              </li>
            ))}
          </ol>
        </Tarjeta>
        <Tarjeta titulo="Cómo están las tiendas" subtitulo="Acomodo por ciudad · verde: bien · ámbar: regular · rojo: hay que ir" icono={MapPinned} acento="turquesa" alto={390}>
          <MapaPuntos
            puntos={porCiudad(promo.tiendas, (g) => {
              const c = promedio(g, (t) => t.cumplimiento);
              return { valor: g.length, texto: `Acomodo cumplido: ${Math.round(c)} %`, color: semaforo(c) };
            })}
          />
        </Tarjeta>
      </div>
    </>
  );
}
