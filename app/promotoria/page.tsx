"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarCheck, CalendarClock, ClipboardCheck, Clock, MapPinned, Package, ShoppingCart, Store, Users } from "lucide-react";
import { Esqueleto, Etiqueta, Kpi, Pagina, Tabla, Tarjeta } from "@/components/ui";
import { BarrasHorizontales } from "@/components/graficas";
import { dinero, numero, porcentaje } from "@/lib/formato";
import { porCiudad, promedio, semaforo, suma, type DatosPromotoria, type Tienda } from "@/lib/promotoria";

const MapaPuntos = dynamic(() => import("@/components/MapaPuntos"), { ssr: false, loading: () => <Esqueleto className="h-full w-full" /> });

const PESTANAS = [["visitas", "Visitas y asistencia"], ["agotados", "Agotados"], ["caducidad", "Por caducar"]] as const;
type Pestana = (typeof PESTANAS)[number][0];
const fechaCorta = (f: string) => `${f.slice(8)}/${f.slice(5, 7)}`;
const verPlanograma = (categoria: string, sucursal: number) => (
  <Link href={`/anaquel?categoria=${categoria}&sucursal=${sucursal}`} className="text-[12px] font-semibold text-indigo-600 hover:underline">Ver planograma</Link>
);

export default function PaginaPromotoria() {
  const [datos, setDatos] = useState<DatosPromotoria | null>(null);
  const [error, setError] = useState("");
  const [pestana, setPestana] = useState<Pestana>("visitas");
  const [zona, setZona] = useState("");

  useEffect(() => {
    const ver = new URLSearchParams(window.location.search).get("ver");
    if (PESTANAS.some(([id]) => id === ver)) setPestana(ver as Pestana);
    fetch("/api/promotoria")
      .then((r) => r.json())
      .then((d) => (d.tiendas ? setDatos(d) : setError(d.error ?? "No se pudo leer la información")))
      .catch(() => setError("No se pudo leer la información"));
  }, []);

  return (
    <Pagina titulo="Promotoría" descripcion="Lo que pasa en la tienda: quién la visitó, qué está agotado y qué está por caducar. Cierre de noviembre 2026." etiqueta="Demostración · datos simulados">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {PESTANAS.map(([id, nombre]) => (
            <button key={id} onClick={() => setPestana(id)} aria-pressed={id === pestana} className={`rounded-lg px-3 py-1 text-[12px] font-medium ${id === pestana ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>
              {nombre}
            </button>
          ))}
        </div>
        <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Zona" className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700">
          <option value="">Todo el país</option>
          {[...new Set(datos?.tiendas.map((t) => t.zona) ?? [])].sort().map((z) => <option key={z}>{z}</option>)}
        </select>
      </div>
      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">{error}</p>}
      {!error && !datos && <Esqueleto className="h-[520px]" />}
      {datos && <Contenido key={`${pestana}-${zona}`} datos={datos} pestana={pestana} zona={zona} />}
    </Pagina>
  );
}

function Contenido({ datos, pestana, zona }: { datos: DatosPromotoria; pestana: Pestana; zona: string }) {
  const tiendas = datos.tiendas.filter((t) => !zona || t.zona === zona);
  const porId = new Map(tiendas.map((t) => [t.id, t]));
  const deZona = <T extends { sucursal: number }>(lista: T[]) => lista.filter((x) => porId.has(x.sucursal));
  const rutas = deZona(datos.rutas);
  const agotados = deZona(datos.agotados);
  const lotes = deZona(datos.caducidad);
  const nombre = (id: number) => porId.get(id)!.nombre;
  const mapa = (titulo: string, subtitulo: string, detalle: (g: Tienda[]) => { valor: number; texto: string; color: string }) => (
    <Tarjeta titulo={titulo} subtitulo={subtitulo} icono={MapPinned} acento="turquesa" alto={380}>
      <MapaPuntos puntos={porCiudad(tiendas, detalle)} />
    </Tarjeta>
  );

  if (pestana === "visitas") {
    const hechas = rutas.filter((r) => r.hecha);
    const promotores = [...new Set(rutas.map((r) => r.promotor))].map((p) => {
      const suyas = rutas.filter((r) => r.promotor === p);
      const listas = suyas.filter((r) => r.hecha);
      const sus = [...new Set(suyas.map((r) => r.sucursal))].map((id) => porId.get(id)!);
      return { promotor: p, planeadas: suyas.length, hechas: listas.length, avance: (100 * listas.length) / suyas.length, minutos: promedio(listas, (r) => r.minutos), cumple: promedio(sus, (t) => t.cumplimiento) };
    });
    return (
      <>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi titulo="Visitas realizadas" valor={porcentaje(rutas.length ? (100 * hechas.length) / rutas.length : 0, 0)} nota={`${hechas.length} de ${rutas.length} planeadas`} icono={CalendarCheck} acento="azul" />
          <Kpi titulo="Visitas pendientes" valor={numero(rutas.length - hechas.length)} nota="en noviembre" icono={AlertTriangle} acento="rojo" />
          <Kpi titulo="Acomodo cumplido" valor={porcentaje(promedio(tiendas, (t) => t.cumplimiento), 0)} nota={`${tiendas.length} sucursales`} icono={ClipboardCheck} acento="verde" />
          <Kpi titulo="Tiempo por visita" valor={`${Math.round(promedio(hechas, (r) => r.minutos))} min`} nota="promedio en tienda" icono={Clock} acento="violeta" />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {mapa("Acomodo por ciudad", "Verde: bien · ámbar: regular · rojo: hay que ir", (g) => {
            const cumple = promedio(g, (t) => t.cumplimiento);
            return { valor: g.length, texto: `Acomodo cumplido: ${Math.round(cumple)} %`, color: semaforo(cumple) };
          })}
          <Tarjeta titulo="Promotores" subtitulo="Haz clic en una columna para ordenar" icono={Users} acento="violeta">
            <Tabla
              filas={promotores}
              altoMax={380}
              ordenInicial={{ clave: "avance", desc: false }}
              columnas={[
                { clave: "promotor", titulo: "Promotor", valor: (p) => p.promotor, celda: (p) => p.promotor },
                { clave: "hechas", titulo: "Visitas", alinear: "der", valor: (p) => p.hechas, celda: (p) => `${p.hechas} / ${p.planeadas}` },
                { clave: "avance", titulo: "Avance", alinear: "der", valor: (p) => p.avance, celda: (p) => <Etiqueta texto={porcentaje(p.avance, 0)} color={p.avance >= 90 ? "#059669" : p.avance >= 80 ? "#d97706" : "#e11d48"} /> },
                { clave: "minutos", titulo: "Minutos", alinear: "der", valor: (p) => p.minutos, celda: (p) => Math.round(p.minutos) },
                { clave: "cumple", titulo: "Acomodo", alinear: "der", valor: (p) => p.cumple, celda: (p) => porcentaje(p.cumple, 0) },
              ]}
            />
          </Tarjeta>
        </div>
        <Tarjeta titulo="Visitas que faltaron" subtitulo="Planeadas en noviembre y no realizadas" icono={AlertTriangle} acento="rojo">
          <Tabla
            filas={rutas.filter((r) => !r.hecha)}
            altoMax={320}
            ordenInicial={{ clave: "fecha", desc: true }}
            columnas={[
              { clave: "fecha", titulo: "Fecha", valor: (r) => r.fecha, celda: (r) => fechaCorta(r.fecha) },
              { clave: "sucursal", titulo: "Sucursal", valor: (r) => nombre(r.sucursal), celda: (r) => nombre(r.sucursal) },
              { clave: "promotor", titulo: "Promotor", valor: (r) => r.promotor, celda: (r) => r.promotor },
              { clave: "cumple", titulo: "Acomodo", alinear: "der", valor: (r) => porId.get(r.sucursal)!.cumplimiento, celda: (r) => porcentaje(porId.get(r.sucursal)!.cumplimiento, 0) },
            ]}
          />
        </Tarjeta>
      </>
    );
  }

  if (pestana === "agotados") {
    const productos = [...new Set(agotados.map((a) => a.producto))]
      .map((p) => ({ nombre: p, valor: suma(agotados.filter((a) => a.producto === p), (a) => a.perdido), color: "#e11d48" }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 10);
    return (
      <>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi titulo="Venta perdida" valor={dinero(suma(agotados, (a) => a.perdido))} nota="por productos agotados" icono={ShoppingCart} acento="rojo" />
          <Kpi titulo="Piezas que no se vendieron" valor={numero(suma(agotados, (a) => a.piezas))} icono={Package} acento="naranja" />
          <Kpi titulo="Productos agotados" valor={numero(agotados.length)} nota="producto y sucursal" icono={AlertTriangle} acento="ambar" />
          <Kpi titulo="Sucursales afectadas" valor={`${new Set(agotados.map((a) => a.sucursal)).size} de ${tiendas.length}`} icono={Store} acento="violeta" />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {mapa("Dónde se pierde más venta", "El tamaño y el color indican el dinero perdido", (g) => {
            const ids = new Set(g.map((t) => t.id));
            const perdido = suma(agotados.filter((a) => ids.has(a.sucursal)), (a) => a.perdido);
            return { valor: perdido, texto: `Venta perdida: ${dinero(perdido)}`, color: perdido > 1500 ? "#e11d48" : perdido > 600 ? "#d97706" : "#059669" };
          })}
          <Tarjeta titulo="Productos que más venta pierden" subtitulo="Los 10 primeros" icono={Package} acento="naranja" alto={380}>
            <BarrasHorizontales datos={productos} anchoEtiquetas={210} />
          </Tarjeta>
        </div>
        <Tarjeta titulo="Qué surtir primero" subtitulo="Ordenado por venta perdida" icono={AlertTriangle} acento="rojo">
          <Tabla
            filas={agotados}
            altoMax={360}
            ordenInicial={{ clave: "perdido", desc: true }}
            columnas={[
              { clave: "sucursal", titulo: "Sucursal", valor: (a) => nombre(a.sucursal), celda: (a) => nombre(a.sucursal) },
              { clave: "producto", titulo: "Producto", valor: (a) => a.producto, celda: (a) => a.producto },
              { clave: "dias", titulo: "Días agotado", alinear: "der", valor: (a) => a.dias, celda: (a) => a.dias },
              { clave: "perdido", titulo: "Venta perdida", alinear: "der", valor: (a) => a.perdido, celda: (a) => dinero(a.perdido) },
              { clave: "plano", titulo: "", alinear: "der", celda: (a) => verPlanograma(a.categoria, a.sucursal) },
            ]}
          />
        </Tarjeta>
      </>
    );
  }

  const enRiesgo = lotes.filter((l) => l.riesgo > 0);
  const accion = (l: (typeof lotes)[number]) =>
    !l.riesgo ? { texto: "Se vende a tiempo", color: "#059669" } : l.dias <= 30 ? { texto: "Retirar o cambiar", color: "#e11d48" } : { texto: "Poner en promoción", color: "#d97706" };
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Piezas que no alcanzan a venderse" valor={numero(suma(enRiesgo, (l) => l.riesgo))} nota="antes de su caducidad" icono={AlertTriangle} acento="rojo" />
        <Kpi titulo="Lotes en riesgo" valor={numero(enRiesgo.length)} nota={`de ${lotes.length} revisados`} icono={Package} acento="naranja" />
        <Kpi titulo="Vencen en 30 días o menos" valor={numero(enRiesgo.filter((l) => l.dias <= 30).length)} nota="lotes en riesgo" icono={CalendarClock} acento="ambar" />
        <Kpi titulo="Sucursales con riesgo" valor={numero(new Set(enRiesgo.map((l) => l.sucursal)).size)} icono={Store} acento="violeta" />
      </div>
      <Tarjeta titulo="Qué hacer con cada lote" subtitulo="Primero lo que vence antes" icono={CalendarClock} acento="ambar">
        <Tabla
          filas={lotes}
          altoMax={520}
          ordenInicial={{ clave: "dias", desc: false }}
          columnas={[
            { clave: "sucursal", titulo: "Sucursal", valor: (l) => nombre(l.sucursal), celda: (l) => nombre(l.sucursal) },
            { clave: "producto", titulo: "Producto", valor: (l) => l.producto, celda: (l) => l.producto },
            { clave: "dias", titulo: "Vence", alinear: "der", valor: (l) => l.dias, celda: (l) => `${fechaCorta(l.vence)}/${l.vence.slice(2, 4)} · ${l.dias} días` },
            { clave: "piezas", titulo: "En tienda", alinear: "der", valor: (l) => l.piezas, celda: (l) => numero(l.piezas) },
            { clave: "riesgo", titulo: "Sobrarían", alinear: "der", valor: (l) => l.riesgo, celda: (l) => numero(l.riesgo) },
            { clave: "accion", titulo: "Qué hacer", valor: (l) => accion(l).texto, celda: (l) => <Etiqueta {...accion(l)} /> },
          ]}
        />
      </Tarjeta>
    </>
  );
}
