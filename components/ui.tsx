"use client";

import { Fragment, useMemo, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Inbox } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { useGiro } from "@/context/GiroContext";

// ---------- Acentos de color (franja superior de cada tarjeta) ----------
type Acento = "azul" | "verde" | "ambar" | "violeta" | "turquesa" | "rojo" | "naranja" | "cielo";

const FRANJA: Record<Acento, string> = {
  azul: "border-t-indigo-500",
  verde: "border-t-emerald-500",
  ambar: "border-t-amber-500",
  violeta: "border-t-violet-500",
  turquesa: "border-t-teal-500",
  rojo: "border-t-rose-500",
  naranja: "border-t-orange-500",
  cielo: "border-t-sky-500",
};
const ICONO: Record<Acento, string> = {
  azul: "bg-indigo-50 text-indigo-600",
  verde: "bg-emerald-50 text-emerald-600",
  ambar: "bg-amber-50 text-amber-600",
  violeta: "bg-violet-50 text-violet-600",
  turquesa: "bg-teal-50 text-teal-600",
  rojo: "bg-rose-50 text-rose-600",
  naranja: "bg-orange-50 text-orange-600",
  cielo: "bg-sky-50 text-sky-600",
};
const HEX: Record<Acento, string> = {
  azul: "#6366f1",
  verde: "#10b981",
  ambar: "#f59e0b",
  violeta: "#8b5cf6",
  turquesa: "#14b8a6",
  rojo: "#f43f5e",
  naranja: "#f97316",
  cielo: "#0ea5e9",
};

// ---------- Encabezado de página ----------
export function Pagina({ titulo, descripcion, etiqueta, children }: { titulo: string; descripcion: string; etiqueta?: string; children: ReactNode }) {
  const { giro } = useGiro();
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-slate-800">{titulo}</h1>
          <p className="mt-1 text-[12px] font-semibold text-slate-500">{descripcion}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-indigo-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          {etiqueta ?? `Demostración · ${giro.nombre}`}
        </span>
      </header>
      {children}
    </div>
  );
}

// ---------- Estados: cargando, error, vacío ----------
type Estado = { cargando?: boolean; error?: boolean; vacio?: boolean; reintentar?: () => void };

export function Esqueleto({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-100 ${className}`} />;
}

function Mensaje({ estado }: { estado: Estado }) {
  if (estado.cargando)
    return (
      <div className="flex h-full min-h-[140px] w-full flex-col justify-center gap-3">
        <Esqueleto className="h-3.5 w-1/3" />
        <Esqueleto className="h-full min-h-[90px] w-full" />
      </div>
    );
  if (estado.error)
    return (
      <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="text-amber-500" size={26} />
        <p className="text-sm font-semibold text-slate-500">No se pudo cargar esta información.</p>
        {estado.reintentar && (
          <button onClick={estado.reintentar} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:text-indigo-600">
            Reintentar
          </button>
        )}
      </div>
    );
  return (
    <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-2 text-center">
      <Inbox className="text-slate-300" size={26} />
      <p className="text-sm font-semibold text-slate-400">No hay datos para esta selección.</p>
    </div>
  );
}

// ---------- Tarjeta con título (contenedor de gráficas y tablas) ----------
export function Tarjeta({
  titulo,
  subtitulo,
  alto,
  derecha,
  estado,
  acento = "azul",
  icono: Icono,
  className = "",
  children,
}: {
  titulo: string;
  subtitulo?: string;
  alto?: number;
  derecha?: ReactNode;
  estado?: Estado;
  acento?: Acento;
  icono?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  const sinContenido = estado && (estado.cargando || estado.error || estado.vacio);
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border border-slate-200/70 border-t-[3px] bg-white p-4 shadow-sm ${FRANJA[acento]} ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {Icono && (
            <span className={`mt-0.5 rounded-lg p-1.5 ${ICONO[acento]}`}>
              <Icono size={14} />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-[11px] font-black uppercase tracking-wider text-slate-800">{titulo}</h2>
            {subtitulo && <p className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-400">{subtitulo}</p>}
          </div>
        </div>
        {derecha}
      </div>
      {/* Con altura fija el bloque la respeta; sin ella, crece con el contenido. */}
      <div className={alto ? "shrink-0" : "min-h-0 flex-1"} style={alto ? { height: alto } : undefined}>
        {sinContenido ? <Mensaje estado={estado!} /> : children}
      </div>
    </section>
  );
}

// ---------- Indicador (KPI) ----------
export function Kpi({
  titulo,
  valor,
  variacion,
  anterior,
  nota,
  icono: Icono,
  acento = "azul",
  serie,
  cargando,
}: {
  titulo: string;
  valor?: string;
  variacion?: number | null;
  anterior?: string; // valor del periodo anterior, ya con formato
  nota?: string;
  icono: LucideIcon;
  acento?: Acento;
  serie?: number[]; // pequeña gráfica de tendencia
  cargando?: boolean;
}) {
  const hayVariacion = variacion !== undefined && variacion !== null && Number.isFinite(variacion);
  const sube = (variacion ?? 0) >= 0;
  const puntos = serie?.map((v, i) => ({ i, v }));
  return (
    <div className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/70 border-t-[3px] bg-white p-4 shadow-sm ${FRANJA[acento]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-[10px] font-black uppercase tracking-wider text-slate-400">{titulo}</p>
        <span className={`rounded-lg p-1.5 ${ICONO[acento]}`}>
          <Icono size={15} />
        </span>
      </div>
      {cargando ? (
        <>
          <Esqueleto className="mt-3 h-7 w-28" />
          <Esqueleto className="mt-3 h-4 w-24" />
        </>
      ) : (
        <>
          <div className={`mt-1.5 whitespace-nowrap text-[24px] font-black leading-tight tracking-tight text-slate-800`}>{valor ?? "—"}</div>
          <div className={`mt-1.5 flex items-center gap-2 ${puntos && puntos.length > 2 ? "max-w-[56%]" : ""}`}>
            {hayVariacion && (
              <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-black ${sube ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                {sube ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {Math.abs(variacion as number).toFixed(1)} %
              </span>
            )}
            <span className="truncate text-[11px] font-semibold text-slate-400">{nota ?? (hayVariacion && !anterior ? "vs año anterior" : "")}</span>
          </div>
          {hayVariacion && anterior && <div className="mt-1 text-[11px] font-medium text-slate-400">Comparado con <span className="font-semibold text-slate-500">{anterior}</span></div>}
          {puntos && puntos.length > 2 && (
            <div className="pointer-events-none absolute bottom-2 right-2 h-14 w-[40%] opacity-95">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={puntos} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id={`sp-${acento}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={HEX[acento]} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={HEX[acento]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area dataKey="v" stroke={HEX[acento]} strokeWidth={2} fill={`url(#sp-${acento})`} type="monotone" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------- Etiqueta de color (semáforo, categoría...) ----------
export function Etiqueta({ texto, color }: { texto: string; color: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `${color}1f`, color }}>
      {texto}
    </span>
  );
}

// ---------- Tabla ordenable ----------
export type Columna<T> = {
  clave: string;
  titulo: string;
  alinear?: "izq" | "der";
  ancho?: string;
  valor?: (fila: T) => number | string; // valor usado para ordenar
  celda: (fila: T) => ReactNode;
};

export function Tabla<T>({ columnas, filas, altoMax = 440, ordenInicial }: { columnas: Columna<T>[]; filas: T[]; altoMax?: number; ordenInicial?: { clave: string; desc?: boolean } }) {
  const [orden, setOrden] = useState(ordenInicial ?? null);
  const col = columnas.find((c) => c.clave === orden?.clave);
  const ordenadas = useMemo(() => {
    if (!col?.valor) return filas;
    const v = col.valor;
    const signo = orden?.desc ? -1 : 1;
    return [...filas].sort((a, b) => {
      const x = v(a);
      const y = v(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")) * signo;
    });
  }, [filas, col, orden]);

  return (
    <div className="overflow-auto rounded-xl border border-slate-100" style={{ maxHeight: altoMax }}>
      <table className="w-full border-separate border-spacing-0 text-[13px]">
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            {columnas.map((c) => (
              <th
                key={c.clave}
                style={{ width: c.ancho }}
                className={`border-b border-slate-200 px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400 ${c.alinear === "der" ? "text-right" : "text-left"} ${c.valor ? "cursor-pointer select-none hover:text-indigo-600" : ""}`}
                onClick={() => c.valor && setOrden({ clave: c.clave, desc: orden?.clave === c.clave ? !orden.desc : true })}
              >
                {c.titulo}
                {orden?.clave === c.clave && <span className="ml-1 text-indigo-600">{orden.desc ? "↓" : "↑"}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((fila, i) => (
            <tr key={i} className="transition hover:bg-indigo-50/40">
              {columnas.map((c) => (
                <td key={c.clave} className={`border-b border-slate-100 px-3 py-2.5 font-semibold tabular-nums text-slate-600 ${c.alinear === "der" ? "text-right" : "text-left"}`}>
                  {c.celda(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Mapa de calor (filas x columnas) ----------
export function MapaCalor({ filas, columnas, valores, formato, normalizar = "fila" }: { filas: string[]; columnas: string[]; valores: number[][]; formato: (n: number) => string; normalizar?: "fila" | "global" }) {
  const todos = valores.flat();
  const gMax = Math.max(...todos, 1);
  const gMin = Math.min(...todos, 0);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]" style={{ display: "grid", gridTemplateColumns: `150px repeat(${columnas.length}, minmax(0, 1fr))`, gap: 3 }}>
        <div />
        {columnas.map((c) => (
          <div key={c} className="pb-1 text-center text-[10px] font-black uppercase tracking-wider text-slate-400">
            {c}
          </div>
        ))}
        {filas.map((f, i) => {
          const max = normalizar === "global" ? gMax : Math.max(...valores[i], 1);
          const min = normalizar === "global" ? gMin : Math.min(...valores[i]);
          return (
            <Fragment key={f}>
              <div className="flex items-center pr-2 text-[12px] font-medium leading-tight text-slate-600">{f}</div>
              {valores[i].map((v, j) => {
                const t = max === min ? 0.5 : (v - min) / (max - min);
                return (
                  <div
                    key={j}
                    title={`${f} · ${columnas[j]}: ${formato(v)}`}
                    className={`flex items-center justify-center rounded-md text-[10.5px] font-semibold ${filas.length > 12 ? "h-6" : "h-9"}`}
                    style={{ background: `rgba(99,102,241,${0.07 + t * 0.78})`, color: t > 0.5 ? "#fff" : "#4338ca" }}
                  >
                    {formato(v)}
                  </div>
                );
              })}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
