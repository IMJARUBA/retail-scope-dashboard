"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Gauge, History, ShoppingCart, Table2, TrendingUp } from "lucide-react";
import { Esqueleto, Kpi, Pagina, Tarjeta } from "@/components/ui";
import { SerieTiempo } from "@/components/graficas";
import { dinero, mesCorto, numero, porcentaje } from "@/lib/formato";

type Unidad = "piezas" | "pesos";
type Medida = "actual" | "ppto" | "fcst" | "aa";
type Fila = { mes: number; canal: string; marca: string } & Record<`${Medida}_${Unidad}`, number>;
type Totales = Record<Medida, number>;
type Eleccion = { por: "canal" | "marca"; nombre: string } | null;

const ULTIMO_MES = 11; // noviembre 2026: el último mes cerrado
const SERIES = [
  { clave: "actual", nombre: "Actual", color: "#4f46e5", tipo: "linea" as const },
  { clave: "ppto", nombre: "Presupuesto", color: "#e8710a", tipo: "linea" as const },
  { clave: "fcst", nombre: "Forecast", color: "#0d9488", tipo: "linea" as const },
  { clave: "aa", nombre: "Año anterior", color: "#94a3b8", tipo: "linea" as const },
];

const totales = (filas: Fila[], u: Unidad): Totales =>
  filas.reduce((t, f) => ({ actual: t.actual + f[`actual_${u}`], ppto: t.ppto + f[`ppto_${u}`], fcst: t.fcst + f[`fcst_${u}`], aa: t.aa + f[`aa_${u}`] }), { actual: 0, ppto: 0, fcst: 0, aa: 0 });
const avance = (real: number, contra: number) => (contra ? (100 * real) / contra : 0);
const tono = (p: number) => (p >= 100 ? "text-emerald-600" : p >= 95 ? "text-amber-600" : "text-rose-600");

function Opciones<T extends string>({ valor, opciones, onCambio }: { valor: T; opciones: [T, string][]; onCambio: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1">
      {opciones.map(([id, nombre]) => (
        <button key={id} onClick={() => onCambio(id)} aria-pressed={id === valor} className={`rounded-lg px-3 py-1 text-[12px] font-medium ${id === valor ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

export default function PaginaComercial() {
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [error, setError] = useState("");
  const [unidad, setUnidad] = useState<Unidad>("piezas");
  const [periodo, setPeriodo] = useState<"mes" | "acumulado">("mes");
  const [mes, setMes] = useState(ULTIMO_MES);
  const [eleccion, setEleccion] = useState<Eleccion>(null);

  useEffect(() => {
    fetch("/api/comercial")
      .then((r) => r.json())
      .then((d) => (d.filas ? setFilas(d.filas) : setError(d.error ?? "No se pudo leer la información")))
      .catch(() => setError("No se pudo leer la información"));
  }, []);

  const formato = unidad === "piezas" ? numero : dinero;
  const enPeriodo = (filas ?? []).filter((f) => (periodo === "mes" ? f.mes === mes : f.mes <= mes));
  const total = totales(enPeriodo, unidad);
  const elegidas = (filas ?? []).filter((f) => f.mes <= ULTIMO_MES && (!eleccion || f[eleccion.por] === eleccion.nombre));
  const serie = Array.from({ length: ULTIMO_MES }, (_, i) => ({ etiqueta: mesCorto(i + 1), ...totales(elegidas.filter((f) => f.mes === i + 1), unidad) }));
  const nota = (contra: number) => `${total.actual >= contra ? "+" : "−"}${formato(Math.abs(total.actual - contra))} contra ${formato(contra)}`;

  const tabla = (por: "canal" | "marca", titulo: string) => {
    const grupos = [...new Set(enPeriodo.map((f) => f[por]))]
      .map((nombre) => ({ nombre, ...totales(enPeriodo.filter((f) => f[por] === nombre), unidad) }))
      .sort((a, b) => b.actual - a.actual);
    const renglon = (nombre: string, t: Totales) => (
      <>
        <td className="px-2 py-2 font-medium text-slate-800">{nombre}</td>
        <td className="px-2 py-2 text-right tabular-nums">{formato(t.actual)}</td>
        {(["ppto", "fcst", "aa"] as const).flatMap((m) => [
          <td key={m} className="px-2 py-2 text-right tabular-nums text-slate-500">{formato(t[m])}</td>,
          <td key={`${m}-pct`} className={`px-2 py-2 text-right font-semibold tabular-nums ${tono(avance(t.actual, t[m]))}`}>{porcentaje(avance(t.actual, t[m]))}</td>,
        ])}
      </>
    );
    return (
      <Tarjeta titulo={titulo} subtitulo="Toca un renglón para ver su gráfica" icono={Table2} acento="cielo">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[12px]">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400">
                {[por === "canal" ? "Canal" : "Marca", "Actual", "Presupuesto", "% vs. ppto.", "Forecast", "% vs. fcst.", "Año anterior", "% vs. AA"].map((t, i) => (
                  <th key={t} className={`px-2 py-2 font-bold ${i ? "text-right" : "text-left"}`}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => {
                const activa = eleccion?.por === por && eleccion.nombre === g.nombre;
                return (
                  <tr key={g.nombre} onClick={() => setEleccion(activa ? null : { por, nombre: g.nombre })} aria-selected={activa} className={`cursor-pointer border-b border-slate-100 ${activa ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                    {renglon(g.nombre, g)}
                  </tr>
                );
              })}
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">{renglon("Total", total)}</tr>
            </tbody>
          </table>
        </div>
      </Tarjeta>
    );
  };

  return (
    <Pagina titulo="Venta contra presupuesto" descripcion="Cómo vamos contra el presupuesto, el forecast de ventas y el año anterior, por canal y por marca." etiqueta="Demostración · datos simulados">
      <div className="flex flex-wrap items-center gap-3">
        <Opciones valor={periodo} opciones={[["mes", "Del mes"], ["acumulado", "Acumulado del año"]]} onCambio={setPeriodo} />
        <select value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="Mes" className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700">
          {Array.from({ length: ULTIMO_MES }, (_, i) => <option key={i} value={i + 1}>{`${periodo === "mes" ? "" : "ene – "}${mesCorto(i + 1)} 2026`}</option>)}
        </select>
        <Opciones valor={unidad} opciones={[["piezas", "Piezas"], ["pesos", "Pesos"]]} onCambio={setUnidad} />
      </div>
      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">{error}</p>}
      {!error && !filas && <Esqueleto className="h-[520px]" />}
      {filas && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi titulo="Venta actual" valor={formato(total.actual)} nota={unidad === "piezas" ? "piezas facturadas" : "facturado"} icono={ShoppingCart} acento="azul" />
            <Kpi titulo="Contra presupuesto" valor={porcentaje(avance(total.actual, total.ppto))} nota={nota(total.ppto)} icono={Gauge} acento="naranja" />
            <Kpi titulo="Contra forecast" valor={porcentaje(avance(total.actual, total.fcst))} nota={nota(total.fcst)} icono={CalendarClock} acento="turquesa" />
            <Kpi titulo="Contra año anterior" valor={porcentaje(avance(total.actual, total.aa))} nota={nota(total.aa)} icono={History} acento="violeta" />
          </div>
          <Tarjeta titulo={`Mes a mes · ${eleccion?.nombre ?? "toda la venta"}`} subtitulo={`En ${unidad}`} icono={TrendingUp} alto={290}>
            <SerieTiempo formato={formato} datos={serie} series={SERIES} />
          </Tarjeta>
          {tabla("canal", "Por canal")}
          {tabla("marca", "Por marca")}
        </>
      )}
    </Pagina>
  );
}
