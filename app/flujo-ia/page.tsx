"use client";

import { useEffect, useState } from "react";
import { BarChart3, Bell, Brain, CalendarClock, Clock, Database, FileText, Mail, MessageSquare, Pause, Play, RotateCcw, Search, Send, type LucideIcon } from "lucide-react";
import { Pagina } from "@/components/ui";
import MapaArquitectura from "@/components/MapaArquitectura";

type Paso = { titulo: string; corto: string; icono: LucideIcon; explicacion: string; dato: string };
type Escenario = { id: string; nombre: string; descripcion: string; pasos: Paso[] };

const ESCENARIOS: Escenario[] = [
  {
    id: "preguntas",
    nombre: "Responder preguntas",
    descripcion: "Cualquier persona del equipo pregunta con sus palabras y recibe la respuesta con datos reales.",
    pasos: [
      { titulo: "Alguien hace una pregunta", corto: "Pregunta", icono: MessageSquare, explicacion: "Una persona escribe su duda como lo haría con un compañero. No necesita saber de tableros ni de filtros.", dato: "“¿Qué estados vendieron más este año?”" },
      { titulo: "La IA entiende qué se necesita", corto: "Entiende", icono: Brain, explicacion: "La inteligencia artificial lee la pregunta y decide qué información tiene que buscar para contestarla bien.", dato: "Necesito: ventas por estado · año 2026" },
      { titulo: "Busca en los datos del negocio", corto: "Consulta", icono: Database, explicacion: "Consulta la base de datos de la empresa. No inventa nada: solo usa lo que realmente está registrado.", dato: "CDMX $5.3 M · Nuevo León $3.3 M · Jalisco $3.1 M" },
      { titulo: "Redacta una respuesta clara", corto: "Explica", icono: FileText, explicacion: "Convierte los números en una explicación sencilla, con comparaciones y una recomendación cuando sirve.", dato: "“La CDMX lidera con 13 % de las ventas; Jalisco creció 9.5 %…”" },
      { titulo: "La entrega donde la necesites", corto: "Responde", icono: Send, explicacion: "La respuesta aparece en el chat del tablero, o puede llegar por WhatsApp, Telegram o correo.", dato: "Respuesta lista en unos segundos" },
    ],
  },
  {
    id: "alertas",
    nombre: "Alertas automáticas",
    descripcion: "El sistema vigila tus números todos los días y te avisa solo cuando algo importante cambia.",
    pasos: [
      { titulo: "Se activa solo, todos los días", corto: "Cada mañana", icono: Clock, explicacion: "No hay que acordarse de revisar nada. A la hora que elijas, el flujo arranca por sí solo.", dato: "Todos los días · 8:00 a. m." },
      { titulo: "Revisa los números de ayer", corto: "Revisa", icono: Database, explicacion: "Lee las ventas, los clientes y las metas más recientes directamente de tus sistemas.", dato: "45 tiendas · 26 vendedores · 32 estados" },
      { titulo: "Detecta lo que se salió de lo normal", corto: "Detecta", icono: Search, explicacion: "Compara contra la semana y el año anteriores. Si todo va normal, no te molesta.", dato: "Jalisco: ventas −18 % vs semana pasada" },
      { titulo: "La IA explica qué pasó", corto: "Explica", icono: Brain, explicacion: "En lugar de solo mostrar un número rojo, la IA propone posibles causas y qué revisar primero.", dato: "“Cayeron las herramientas eléctricas en 3 tiendas…”" },
      { titulo: "Te avisa por tu canal favorito", corto: "Avisa", icono: Bell, explicacion: "El mensaje llega a quien le toca actuar: gerente, dueño o el responsable de la zona.", dato: "WhatsApp al gerente regional" },
    ],
  },
  {
    id: "reporte",
    nombre: "Reporte semanal",
    descripcion: "Cada lunes llega a tu correo un resumen listo para leer en dos minutos, sin armarlo a mano.",
    pasos: [
      { titulo: "Llega el lunes", corto: "Cada lunes", icono: CalendarClock, explicacion: "El reporte se prepara solo cada semana. Se acabó juntar archivos de Excel a mano.", dato: "Lunes · 7:00 a. m." },
      { titulo: "Reúne la información", corto: "Reúne", icono: Database, explicacion: "Junta ventas, productos, vendedores y clientes de la semana en un solo lugar.", dato: "4 fuentes de datos en un solo paso" },
      { titulo: "Calcula y compara", corto: "Calcula", icono: BarChart3, explicacion: "Obtiene totales, crecimiento y cumplimiento de metas, y los compara contra periodos anteriores.", dato: "Ventas $40.7 M · +6.9 % vs 2025 · meta 98.7 %" },
      { titulo: "Escribe el resumen", corto: "Redacta", icono: FileText, explicacion: "La IA redacta lo más importante en lenguaje claro: qué subió, qué bajó y qué hacer.", dato: "“Esta semana destacó Herramientas eléctricas…”" },
      { titulo: "Lo envía por correo", corto: "Envía", icono: Mail, explicacion: "Llega a la bandeja de quien lo necesita, con el reporte bonito y el detalle adjunto.", dato: "Correo a dirección general y gerentes" },
    ],
  },
];

const N = 5;
const ANCHO_NODO = 140;
const CX = (i: number) => 100 + i * 215;
const CY = 112;

export default function FlujoIA() {
  const [vista, setVista] = useState<"mapa" | "pasos">("mapa");
  const [esc, setEsc] = useState(0);
  const [paso, setPaso] = useState(0);
  const [reproduce, setReproduce] = useState(true);
  const escenario = ESCENARIOS[esc];

  useEffect(() => {
    if (!reproduce) return;
    const t = setInterval(() => setPaso((p) => (p + 1) % N), 3200);
    return () => clearInterval(t);
  }, [reproduce]);

  const actual = escenario.pasos[paso];

  return (
    <Pagina titulo="Cómo funciona la inteligencia artificial" descripcion="Cómo se conectan tus sistemas, la base de datos y la inteligencia artificial, y qué recibe cada persona.">
      <div className="inline-flex rounded-xl bg-slate-100 p-1">
        {([["mapa", "Toda la plataforma"], ["pasos", "La IA paso por paso"]] as const).map(([id, nombre]) => (
          <button key={id} onClick={() => setVista(id)} className={`rounded-lg px-4 py-2 text-[13px] font-medium transition ${vista === id ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
            {nombre}
          </button>
        ))}
      </div>

      {vista === "mapa" && <MapaArquitectura />}

      {vista === "pasos" && (
        <>
      <div className="flex flex-wrap gap-2">
        {ESCENARIOS.map((e, i) => (
          <button
            key={e.id}
            onClick={() => {
              setEsc(i);
              setPaso(0);
              setReproduce(true);
            }}
            className={`rounded-xl border px-4 py-2 text-[13px] font-medium transition ${i === esc ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-200" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"}`}
          >
            {e.nombre}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/70 border-t-[3px] border-t-indigo-500 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-[13px] text-slate-500">{escenario.descripcion}</p>
          <div className="flex gap-2">
            <button onClick={() => setReproduce((r) => !r)} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600">
              {reproduce ? <Pause size={13} /> : <Play size={13} />} {reproduce ? "Pausar" : "Reproducir"}
            </button>
            <button
              onClick={() => {
                setPaso(0);
                setReproduce(true);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
            >
              <RotateCcw size={13} /> Reiniciar
            </button>
          </div>
        </div>

        {/* Lienzo con los pasos conectados */}
        <svg viewBox="0 0 1030 250" className="mt-4 w-full" role="img" aria-label="Flujo de la inteligencia artificial paso por paso">
          <defs>
            <pattern id="puntos" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="#e2e8f0" />
            </pattern>
            <filter id="sombra" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#6366f1" floodOpacity="0.28" />
            </filter>
          </defs>
          <rect width="1030" height="250" rx="14" fill="url(#puntos)" />

          {Array.from({ length: N - 1 }, (_, i) => {
            const x1 = CX(i) + ANCHO_NODO / 2;
            const x2 = CX(i + 1) - ANCHO_NODO / 2;
            const ruta = `M ${x1} ${CY} C ${x1 + 34} ${CY}, ${x2 - 34} ${CY}, ${x2} ${CY}`;
            const hecho = i < paso;
            const activo = i === paso - 1;
            return (
              <g key={i}>
                <path d={ruta} fill="none" stroke={hecho ? "#818cf8" : "#cbd5e1"} strokeWidth={hecho ? 2.5 : 2} strokeDasharray={hecho ? undefined : "6 6"} className={hecho ? undefined : "flujo-linea"} />
                {activo && (
                  <circle r="6" fill="#6366f1">
                    <animateMotion dur="0.9s" repeatCount="indefinite" path={ruta} />
                  </circle>
                )}
              </g>
            );
          })}

          {escenario.pasos.map((p, i) => {
            const activo = i === paso;
            const hecho = i < paso;
            const Icono = p.icono;
            return (
              <g
                key={i}
                transform={`translate(${CX(i) - ANCHO_NODO / 2}, ${CY - 50})`}
                onClick={() => {
                  setPaso(i);
                  setReproduce(false);
                }}
                style={{ cursor: "pointer" }}
              >
                {activo && <rect x={-6} y={-6} width={ANCHO_NODO + 12} height={112} rx={22} fill="none" stroke="#6366f1" strokeWidth={2} opacity={0.35} className="flujo-pulso" />}
                <rect width={ANCHO_NODO} height={100} rx={16} fill="#fff" stroke={activo ? "#6366f1" : hecho ? "#a5b4fc" : "#e2e8f0"} strokeWidth={activo ? 2.5 : 1.5} filter={activo ? "url(#sombra)" : undefined} />
                <circle cx={ANCHO_NODO / 2} cy={34} r={19} fill={activo ? "#4f46e5" : hecho ? "#e0e7ff" : "#f1f5f9"} />
                <g transform={`translate(${ANCHO_NODO / 2 - 10}, 24)`}>
                  <Icono width={20} height={20} color={activo ? "#fff" : hecho ? "#4f46e5" : "#94a3b8"} strokeWidth={1.8} />
                </g>
                <text x={ANCHO_NODO / 2} y={72} textAnchor="middle" fontSize={13} fontWeight={500} fill={activo ? "#312e81" : "#475569"}>
                  {p.corto}
                </text>
                <text x={ANCHO_NODO / 2} y={89} textAnchor="middle" fontSize={10} fill="#94a3b8">
                  Paso {i + 1}
                </text>
              </g>
            );
          })}

          {/* Globo con el dato que viaja en este paso */}
          <g transform={`translate(${Math.min(Math.max(CX(paso) - 190, 8), 1030 - 388)}, 196)`}>
            <rect width={380} height={40} rx={12} fill="#eef2ff" stroke="#c7d2fe" />
            <text x={190} y={25} textAnchor="middle" fontSize={12.5} fill="#3730a3">
              {actual.dato.length > 62 ? `${actual.dato.slice(0, 60)}…` : actual.dato}
            </text>
          </g>
        </svg>

        <div className="mt-2 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-[auto_1fr] md:items-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <actual.icono size={21} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">
              Paso {paso + 1} de {N}
            </p>
            <p className="mt-0.5 text-[16px] font-semibold text-slate-800">{actual.titulo}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500">{actual.explicacion}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { t: "Sin inventar", d: "La IA solo contesta con los datos reales de tu negocio. Si no lo sabe, lo dice." },
          { t: "Sin saber de tecnología", d: "Se pregunta como se habla. Nadie necesita aprender a usar un tablero." },
          { t: "Trabaja mientras tú trabajas", d: "Revisa tus números todos los días y te avisa solo cuando importa." },
        ].map((x) => (
          <div key={x.t} className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <p className="text-[14px] font-semibold text-slate-800">{x.t}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{x.d}</p>
          </div>
        ))}
      </div>
        </>
      )}
    </Pagina>
  );
}
