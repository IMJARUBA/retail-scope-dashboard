"use client";

import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { COLORES, EJE, REJILLA, TOOLTIP, color } from "@/lib/tema";
import { dinero, dineroCorto, numero, porcentaje } from "@/lib/formato";

// En los ejes se usa la versión corta del dinero para que quepan los números.
const eje = (f: (n: number) => string) => (f === dinero ? dineroCorto : f);

// Texto del eje en varias líneas, sin cortar palabras.
function TickMulti({ x, y, payload }: any) {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of String(payload.value).split(" ")) {
    if (actual && `${actual} ${palabra}`.length > 15) {
      lineas.push(actual);
      actual = palabra;
    } else actual = actual ? `${actual} ${palabra}` : palabra;
  }
  if (actual) lineas.push(actual);
  return (
    <g transform={`translate(${x},${y + 4})`}>
      {lineas.map((l, i) => (
        <text key={i} x={0} y={i * 13 + 9} textAnchor="middle" fill="#64748b" fontSize={11}>
          {l}
        </text>
      ))}
    </g>
  );
}

// ---------- Barras horizontales (rankings) ----------
export type Barra = { nombre: string; valor: number; color?: string; detalle?: string };

export function BarrasHorizontales({
  datos,
  formato = dinero,
  anchoEtiquetas = 150,
  etiquetaValor = true,
}: {
  datos: Barra[];
  formato?: (n: number) => string;
  anchoEtiquetas?: number;
  etiquetaValor?: boolean;
}) {
  const max = Math.max(...datos.map((d) => d.valor), 1);
  return (
    <div className="flex h-full flex-col justify-around gap-1 overflow-y-auto pr-1">
      {datos.map((d, i) => (
        <div key={`${d.nombre}-${i}`} className="flex min-h-[26px] items-center gap-3" title={`${d.nombre}: ${formato(d.valor)}`}>
          <div className="shrink-0 text-right text-[12px] font-medium leading-tight text-slate-600" style={{ width: anchoEtiquetas + 16 }}>
            {d.nombre}
          </div>
          <div className="h-3.5 flex-1 rounded-full bg-slate-100">
            <div className="h-full rounded-full" style={{ width: `${Math.max(1.5, (d.valor / max) * 100)}%`, background: d.color ?? color(0) }} />
          </div>
          {etiquetaValor && <div className="w-[118px] shrink-0 whitespace-nowrap text-[12px] font-semibold tabular-nums text-slate-700">{formato(d.valor)}</div>}
        </div>
      ))}
    </div>
  );
}

// ---------- Series en el tiempo (áreas, líneas y barras combinadas) ----------
export type Serie = { clave: string; nombre: string; color: string; tipo?: "area" | "linea" | "barra"; eje?: "izq" | "der"; formato?: (n: number) => string };

export function SerieTiempo({
  datos,
  x = "etiqueta",
  series,
  formato = dinero,
  formatoDer,
  apilado = false,
}: {
  datos: any[];
  x?: string;
  series: Serie[];
  formato?: (n: number) => string;
  formatoDer?: (n: number) => string;
  apilado?: boolean;
}) {
  const usaEjeDer = series.some((s) => s.eje === "der");
  const barras = series.filter((s) => s.tipo === "barra");
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={datos} margin={{ top: 8, right: usaEjeDer ? 4 : 12, bottom: 0, left: -4 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.clave} id={`g-${s.clave}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid {...REJILLA} />
        <XAxis dataKey={x} {...EJE} minTickGap={14} />
        <YAxis yAxisId="izq" {...EJE} width={64} tickFormatter={(v) => eje(formato)(Number(v))} />
        {usaEjeDer && <YAxis yAxisId="der" orientation="right" {...EJE} width={48} tickFormatter={(v) => eje(formatoDer ?? formato)(Number(v))} />}
        <Tooltip
          {...TOOLTIP}
          formatter={(v: any, nombre: any) => {
            const s = series.find((z) => z.nombre === nombre);
            return [(s?.formato ?? (s?.eje === "der" ? formatoDer : undefined) ?? formato)(Number(v)), nombre];
          }}
        />
        {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ color: COLORES.tenue, fontSize: 11, fontWeight: 700, paddingTop: 6 }} />}
        {series.map((s, idx) => {
          const yAxisId = s.eje === "der" ? "der" : "izq";
          const ultima = idx === series.length - 1;
          if (s.tipo === "barra")
            return (
              <Bar
                key={s.clave}
                yAxisId={yAxisId}
                dataKey={s.clave}
                name={s.nombre}
                fill={s.color}
                radius={apilado && !ultima ? 0 : [5, 5, 0, 0]}
                maxBarSize={apilado ? 34 : 22}
                stackId={apilado ? "a" : undefined}
              />
            );
          if (s.tipo === "linea")
            return <Line key={s.clave} yAxisId={yAxisId} dataKey={s.clave} name={s.nombre} stroke={s.color} strokeWidth={2.5} dot={{ r: 3, fill: "#fff", strokeWidth: 2 }} activeDot={{ r: 5 }} type="monotone" isAnimationActive={false} />;
          return (
            <Area
              key={s.clave}
              yAxisId={yAxisId}
              dataKey={s.clave}
              name={s.nombre}
              stroke={s.color}
              strokeWidth={2.5}
              fill={`url(#g-${s.clave})`}
              type="monotone"
              stackId={apilado ? "a" : undefined}
              activeDot={{ r: 5 }}
            />
          );
        })}
        {barras.length === 0 && null}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ---------- Dona con leyenda de porcentajes ----------
export function Dona({ datos, formato = dinero, colores, centro }: { datos: { nombre: string; valor: number }[]; formato?: (n: number) => string; colores?: string[]; centro?: { titulo: string; valor: string } }) {
  const col = (i: number) => (colores ? colores[i % colores.length] : color(i));
  const total = datos.reduce((s, d) => s + d.valor, 0) || 1;
  return (
    <div className="flex h-full min-h-[180px] items-center gap-3">
      <div className="relative h-full min-h-[170px] flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip {...TOOLTIP} formatter={(v: any, n: any) => [formato(Number(v)), n]} />
            <Pie data={datos} dataKey="valor" nameKey="nombre" innerRadius="64%" outerRadius="94%" paddingAngle={2} stroke="#ffffff" strokeWidth={2}>
              {datos.map((_, i) => (
                <Cell key={i} fill={col(i)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{centro?.titulo ?? "Total"}</span>
          <span className="px-2 text-[13px] font-semibold leading-tight text-slate-800">{centro?.valor ?? formato(total)}</span>
        </div>
      </div>
      <ul className="w-[52%] space-y-1.5 text-[12px]">
        {datos.map((d, i) => (
          <li key={d.nombre} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: col(i) }} />
            <span className="font-medium leading-tight text-slate-600" title={d.nombre}>
              {d.nombre}
            </span>
            <span className="ml-auto shrink-0 font-black tabular-nums text-slate-800">{porcentaje((d.valor / total) * 100, 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Barra de progreso para tablas ----------
export function BarraProgreso({ valor, maximo = 100, color: c = COLORES.azul }: { valor: number; maximo?: number; color?: string }) {
  const ancho = Math.max(0, Math.min(100, (valor / maximo) * 100));
  return (
    <div className="h-2 w-full rounded-full bg-slate-100">
      <div className="h-2 rounded-full" style={{ width: `${ancho}%`, background: c }} />
    </div>
  );
}

// ---------- Pareto: porcentaje acumulado con la línea del 80 % ----------
export function Pareto({ datos, etiquetaX = "Posición" }: { datos: { etiqueta: string | number; acumulado: number }[]; etiquetaX?: string }) {
  const maximo = Math.max(...datos.map((d) => d.acumulado), 1);
  const llegaAl80 = maximo >= 60; // si la curva no llega, la línea del 80 % no aporta
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={datos} margin={{ top: 8, right: 12, bottom: 18, left: -4 }}>
        <defs>
          <linearGradient id="g-pareto" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORES.violeta} stopOpacity={0.3} />
            <stop offset="100%" stopColor={COLORES.violeta} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid {...REJILLA} />
        <XAxis dataKey="etiqueta" {...EJE} label={{ value: etiquetaX, position: "insideBottom", offset: -10, fill: COLORES.suave, fontSize: 11, fontWeight: 700 }} />
        <YAxis {...EJE} width={44} domain={llegaAl80 ? [0, 100] : [0, Math.ceil(maximo / 5) * 5]} tickFormatter={(v) => `${v}%`} />
        <Tooltip {...TOOLTIP} formatter={(v: any) => [`${Number(v).toFixed(1)} %`, "Acumulado"]} labelFormatter={(l) => `${etiquetaX}: ${l}`} />
        {llegaAl80 && <ReferenceLine y={80} stroke={COLORES.ambar} strokeDasharray="5 5" label={{ value: "80 %", fill: COLORES.ambar, fontSize: 11, fontWeight: 800, position: "insideTopRight" }} />}
        <Area dataKey="acumulado" stroke={COLORES.violeta} strokeWidth={2.5} fill="url(#g-pareto)" type="monotone" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ---------- Histograma: cuántas compras caen en cada rango de monto ----------
export type Rango = { desde: number; hasta: number; n: number };

export function Histograma({ rangos, mediana, promedio, formato = dinero }: { rangos: Rango[]; mediana?: number; promedio?: number; formato?: (n: number) => string }) {
  const datos = rangos.map((r) => ({ ...r, etiqueta: formato(r.desde) }));
  const dentro = (v?: number) => (v === undefined ? undefined : datos.find((d, i) => v >= d.desde && (v < d.hasta || i === datos.length - 1))?.etiqueta);
  const xMed = dentro(mediana);
  const xProm = dentro(promedio);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={datos} margin={{ top: 22, right: 12, bottom: 0, left: -4 }} barCategoryGap={2}>
        <CartesianGrid {...REJILLA} vertical={false} />
        <XAxis dataKey="etiqueta" {...EJE} interval={Math.ceil(datos.length / 8) - 1} />
        <YAxis {...EJE} width={52} tickFormatter={(v) => numero(Number(v))} />
        <Tooltip
          {...TOOLTIP}
          cursor={{ fill: "rgba(99,102,241,.08)" }}
          formatter={(v: any) => [`${numero(Number(v))} compras`, ""]}
          labelFormatter={(_, p: any) => (p?.[0] ? `${formato(p[0].payload.desde)} a ${formato(p[0].payload.hasta)}` : "")}
          separator=""
        />
        <Bar dataKey="n" radius={[5, 5, 0, 0]}>
          {datos.map((d, i) => (
            <Cell key={i} fill={d.etiqueta === xMed ? COLORES.primario : "#a5b4fc"} />
          ))}
        </Bar>
        {xMed && <ReferenceLine x={xMed} stroke={COLORES.primario} strokeWidth={2} label={{ value: `Mediana ${formato(mediana!)}`, position: "top", fill: COLORES.primario, fontSize: 11, fontWeight: 800 }} />}
        {xProm && xProm !== xMed && <ReferenceLine x={xProm} stroke={COLORES.ambar} strokeDasharray="5 4" strokeWidth={2} label={{ value: `Promedio ${formato(promedio!)}`, position: "insideTopRight", fill: COLORES.ambar, fontSize: 11, fontWeight: 800 }} />}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ---------- Diagrama de caja: la mitad de los casos está dentro de la caja ----------
export type Caja = { nombre: string; p5: number; p25: number; p50: number; p75: number; p95: number; n?: number; color?: string };

export function DiagramaCaja({ datos, formato = dinero }: { datos: Caja[]; formato?: (n: number) => string }) {
  const max = Math.max(...datos.map((d) => d.p95), 1) * 1.05;
  const pos = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  const marcas = [0, 0.5, 1].map((t) => max * t);
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex flex-1 flex-col justify-around">
        {datos.map((d, i) => {
          const c = d.color ?? color(i);
          return (
            <div key={d.nombre} className="flex items-center gap-3" title={`${d.nombre}\nTípico (mediana): ${formato(d.p50)}\nLa mitad de los casos: ${formato(d.p25)} a ${formato(d.p75)}\nCasi todos: ${formato(d.p5)} a ${formato(d.p95)}`}>
              <div className="w-40 shrink-0 text-right text-[12px] font-medium leading-tight text-slate-600">{d.nombre}</div>
              <div className="relative h-8 flex-1">
                <div className="absolute top-1/2 h-px w-full bg-slate-100" />
                <div className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded" style={{ left: pos(d.p5), width: `calc(${pos(d.p95)} - ${pos(d.p5)})`, background: c, opacity: 0.55 }} />
                <div className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2" style={{ left: pos(d.p5), background: c }} />
                <div className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2" style={{ left: pos(d.p95), background: c }} />
                <div className="absolute top-1/2 h-6 -translate-y-1/2 rounded-md border-2" style={{ left: pos(d.p25), width: `calc(${pos(d.p75)} - ${pos(d.p25)})`, borderColor: c, background: `${c}33` }} />
                <div className="absolute top-1/2 h-6 w-[3px] -translate-y-1/2 rounded bg-slate-800" style={{ left: pos(d.p50) }} />
              </div>
              <div className="w-28 shrink-0 whitespace-nowrap text-[12px] font-semibold tabular-nums text-slate-800">{formato(d.p50)}</div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <div className="w-40 shrink-0" />
        <div className="relative h-4 flex-1 border-t border-slate-200">
          {marcas.map((m, i) => (
            <span key={i} className="absolute top-0.5 -translate-x-1/2 text-[10px] font-bold text-slate-400" style={{ left: pos(m), transform: i === 0 ? "none" : i === marcas.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}>
              {eje(formato)(m)}
            </span>
          ))}
        </div>
        <div className="w-28 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Típico</div>
      </div>
    </div>
  );
}

// ---------- Dispersión con cuadrantes (estrellas, vacas, interrogantes...) ----------
export type Punto = { nombre: string; grupo: string; x: number; y: number; z: number; detalle?: string };

export function DispersionCuadrantes({
  puntos,
  grupos,
  refX,
  refY,
  etiquetaX,
  etiquetaY,
  formatoX = dinero,
  formatoY = (n) => `${Math.round(n)}%`,
  cuadrantes,
  nombreZ = "Tamaño",
  formatoZ = numero,
}: {
  puntos: Punto[];
  grupos: { nombre: string; color: string }[];
  refX: number;
  refY: number;
  etiquetaX: string;
  etiquetaY: string;
  formatoX?: (n: number) => string;
  formatoY?: (n: number) => string;
  cuadrantes: { arribaDer: string; arribaIzq: string; abajoDer: string; abajoIzq: string };
  nombreZ?: string;
  formatoZ?: (n: number) => string;
}) {
  const rotulo = "pointer-events-none absolute rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm";
  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 20, bottom: 26, left: 0 }}>
            <CartesianGrid {...REJILLA} vertical />
            <XAxis type="number" dataKey="x" name={etiquetaX} {...EJE} tickFormatter={(v) => eje(formatoX)(Number(v))} label={{ value: etiquetaX, position: "insideBottom", offset: -14, fill: COLORES.tenue, fontSize: 11, fontWeight: 700 }} />
            <YAxis type="number" dataKey="y" name={etiquetaY} {...EJE} width={52} tickFormatter={(v) => formatoY(Number(v))} domain={["auto", "auto"]} />
            <ZAxis type="number" dataKey="z" range={[60, 480]} />
            <ReferenceLine x={refX} stroke="#94a3b8" strokeDasharray="5 4" />
            <ReferenceLine y={refY} stroke="#94a3b8" strokeDasharray="5 4" />
            <Tooltip
              cursor={{ strokeDasharray: "3 3", stroke: "#cbd5e1" }}
              content={({ active, payload }: any) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as Punto;
                return (
                  <div style={TOOLTIP.contentStyle} className="px-3 py-2">
                    <div className="font-bold text-slate-800">{p.nombre}</div>
                    <div className="text-xs text-slate-400">{p.grupo}</div>
                    <div className="mt-1.5 space-y-0.5 text-[12px] font-semibold text-slate-600">
                      <div>
                        {etiquetaX}: {formatoX(p.x)}
                      </div>
                      <div>
                        {etiquetaY}: {formatoY(p.y)}
                      </div>
                      <div>
                        {nombreZ}: {formatoZ(p.z)}
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            {grupos.map((g) => (
              <Scatter key={g.nombre} name={g.nombre} data={puntos.filter((p) => p.grupo === g.nombre)} fill={g.color} fillOpacity={0.72} stroke="#fff" />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
        <span className={`${rotulo} left-14 top-2 text-sky-600`}>{cuadrantes.arribaIzq}</span>
        <span className={`${rotulo} right-5 top-2 text-emerald-600`}>{cuadrantes.arribaDer}</span>
        <span className={`${rotulo} bottom-12 left-14 text-rose-500`}>{cuadrantes.abajoIzq}</span>
        <span className={`${rotulo} bottom-12 right-5 text-amber-600`}>{cuadrantes.abajoDer}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5">
        {grupos.map((g) => (
          <span key={g.nombre} className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
            {g.nombre}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------- Cascada: de dónde viene el cambio entre un año y otro ----------
export function Cascada({ inicio, fin, pasos, etiquetaInicio, etiquetaFin }: { inicio: number; fin: number; pasos: { nombre: string; cambio: number }[]; etiquetaInicio: string; etiquetaFin: string }) {
  let acum = inicio;
  const filas: any[] = [{ nombre: etiquetaInicio, base: 0, total: inicio, valor: inicio }];
  for (const p of pasos) {
    const siguiente = acum + p.cambio;
    filas.push({ nombre: p.nombre, base: Math.min(acum, siguiente), sube: p.cambio >= 0 ? Math.abs(p.cambio) : 0, baja: p.cambio < 0 ? Math.abs(p.cambio) : 0, valor: p.cambio });
    acum = siguiente;
  }
  filas.push({ nombre: etiquetaFin, base: 0, total: fin, valor: fin });
  const minimo = Math.min(...filas.map((f) => (f.total !== undefined ? f.total : f.base)));
  const piso = Math.max(0, Math.floor((minimo * 0.85) / 1e5) * 1e5);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={filas} margin={{ top: 22, right: 12, bottom: 0, left: -4 }}>
        <CartesianGrid {...REJILLA} vertical={false} />
        <XAxis dataKey="nombre" interval={0} height={56} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} tick={<TickMulti />} />
        <YAxis {...EJE} width={64} domain={[piso, "auto"]} allowDataOverflow tickFormatter={(v) => dineroCorto(Number(v))} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(99,102,241,.06)" }} formatter={(_: any, __: any, item: any) => [`${item.payload.total !== undefined ? "" : item.payload.valor >= 0 ? "+" : "−"}${dinero(Math.abs(item.payload.valor))}`, ""]} separator="" />
        <Bar dataKey="base" stackId="c" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="total" stackId="c" fill={COLORES.primario} radius={[6, 6, 0, 0]}>
          <LabelList dataKey="total" position="top" formatter={(v: any) => (v ? dinero(Number(v)) : "")} fill="#334155" fontSize={11} fontWeight={550} />
        </Bar>
        <Bar dataKey="sube" stackId="c" fill={COLORES.verde} radius={[6, 6, 0, 0]}>
          <LabelList dataKey="sube" position="top" formatter={(v: any) => (v ? `+${dinero(Number(v))}` : "")} fill={COLORES.verde} fontSize={11} fontWeight={550} />
        </Bar>
        <Bar dataKey="baja" stackId="c" fill={COLORES.rojo} radius={[6, 6, 0, 0]}>
          <LabelList dataKey="baja" position="top" formatter={(v: any) => (v ? `−${dinero(Number(v))}` : "")} fill={COLORES.rojo} fontSize={11} fontWeight={550} />
        </Bar>
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ---------- Medidor semicircular (cumplimiento de meta) ----------
export function Medidor({ valor, maximo = 130, etiqueta = "de la meta", meta = 100 }: { valor: number; maximo?: number; etiqueta?: string; meta?: number }) {
  const R = 80;
  const cx = 100;
  const cy = 100;
  const punto = (v: number) => {
    const a = Math.PI * (1 - Math.min(Math.max(v, 0), maximo) / maximo);
    return [cx + R * Math.cos(a), cy - R * Math.sin(a)];
  };
  const [x1, y1] = punto(valor);
  const [xm1, ym1] = punto(meta);
  const arco = (v: number) => {
    const [x, y] = punto(v);
    return `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${x} ${y}`;
  };
  const col = valor >= 100 ? COLORES.verde : valor >= 90 ? COLORES.ambar : COLORES.rojo;
  return (
    <div className="flex h-full flex-col items-center justify-center">
      <svg viewBox="0 0 200 120" className="w-full max-w-[320px]">
        <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`} fill="none" stroke="#f1f5f9" strokeWidth={18} strokeLinecap="round" />
        <path d={arco(valor)} fill="none" stroke={col} strokeWidth={18} strokeLinecap="round" />
        <circle cx={xm1} cy={ym1} r={4} fill="#fff" stroke="#334155" strokeWidth={2} />
        <circle cx={x1} cy={y1} r={0} />
        <text x={cx} y={cy - 18} textAnchor="middle" fontSize={30} fontWeight={550} fill="#0f172a">
          {Math.round(valor)}%
        </text>
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize={10} fontWeight={500} fill="#94a3b8">
          {etiqueta}
        </text>
        <text x={cx - R} y={cy + 14} textAnchor="middle" fontSize={9} fontWeight={500} fill="#94a3b8">0%</text>
        <text x={cx + R} y={cy + 14} textAnchor="middle" fontSize={9} fontWeight={500} fill="#94a3b8">{maximo}%</text>
      </svg>
      <div className="-mt-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
        <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-700 bg-white" /> Punto de la meta (100 %)
      </div>
    </div>
  );
}
