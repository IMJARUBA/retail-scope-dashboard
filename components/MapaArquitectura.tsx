"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

// Mapa de la plataforma completa: de los sistemas del cliente hasta lo que él ve,
// con recorridos animados que muestran cómo participan la base de datos y la IA.

type Nodo = { id: string; nombre: string; detalle: string; col: number; y: number; logo?: string; sigla?: string; color?: string; info: string };

const COL_X = [10, 262, 514, 766, 1010];
const ANCHO = 182;
const ALTO = 56;
const COLUMNAS = ["TUS SISTEMAS", "CONEXIÓN AUTOMÁTICA", "BASE DE DATOS", "INTELIGENCIA ARTIFICIAL", "LO QUE VE TU CLIENTE"];

const NODOS: Nodo[] = [
  { id: "sap", nombre: "SAP", detalle: "ERP", col: 0, y: 44, logo: "sap", info: "De aquí salen facturas, inventario y precios. Solo se lee: no se modifica nada en tu ERP." },
  { id: "salesforce", nombre: "Salesforce", detalle: "CRM", col: 0, y: 112, logo: "salesforce", info: "Clientes, oportunidades y seguimiento de ventas." },
  { id: "hubspot", nombre: "HubSpot", detalle: "CRM y marketing", col: 0, y: 180, logo: "hubspot", info: "Prospectos, campañas y atención a clientes." },
  { id: "meli", nombre: "Mercado Libre", detalle: "Marketplace", col: 0, y: 248, sigla: "ML", color: "#facc15", info: "Pedidos, comisiones y envíos de tu tienda en el marketplace." },
  { id: "amazon", nombre: "Amazon", detalle: "Marketplace", col: 0, y: 316, logo: "amazon", info: "Ventas, devoluciones y existencias en Amazon." },
  { id: "shopify", nombre: "Shopify", detalle: "Tienda en línea", col: 0, y: 384, logo: "shopify", info: "Pedidos y clientes de tu propia tienda en línea." },
  { id: "excel", nombre: "Excel y CSV", detalle: "Archivos", col: 0, y: 452, logo: "excel", info: "Los archivos que te mandan proveedores, cadenas o tu propio equipo." },
  { id: "waIn", nombre: "WhatsApp", detalle: "Mensajes y preguntas", col: 0, y: 520, logo: "whatsapp", info: "Pedidos y preguntas que llegan por mensaje." },

  { id: "n8n", nombre: "n8n", detalle: "Flujos automáticos", col: 1, y: 150, logo: "n8n", info: "El mensajero: lleva la información de un sistema a otro sin que nadie la copie a mano." },
  { id: "make", nombre: "Make", detalle: "Flujos automáticos", col: 1, y: 286, logo: "make", info: "Otra herramienta para conectar aplicaciones y disparar avisos." },
  { id: "api", nombre: "Conectores", detalle: "APIs y archivos", col: 1, y: 422, sigla: "API", color: "#64748b", info: "Conexiones hechas a la medida para sistemas que no tienen una lista para usar." },

  { id: "pg", nombre: "PostgreSQL", detalle: "Todo en un solo lugar", col: 2, y: 218, logo: "postgresql", info: "Aquí se junta, limpia y ordena la información. Es la única versión de tus cifras." },
  { id: "sql", nombre: "SQL Server", detalle: "Si ya lo usas", col: 2, y: 354, sigla: "SQL", color: "#b91c1c", info: "Si tu empresa ya trabaja con SQL Server, la plataforma se apoya en él." },

  { id: "openai", nombre: "OpenAI", detalle: "Entiende y redacta", col: 3, y: 188, sigla: "AI", color: "#111827", info: "Entiende la pregunta y redacta la respuesta. Solo puede usar consultas aprobadas: no cambia tus datos." },
  { id: "claude", nombre: "Claude", detalle: "Analiza y resume", col: 3, y: 354, sigla: "C", color: "#d97757", info: "Alternativa de inteligencia artificial para análisis y resúmenes. Se elige según el caso." },

  { id: "tablero", nombre: "Tablero web", detalle: "En computadora y celular", col: 4, y: 76, logo: "tablero", info: "Indicadores, mapas y gráficas con permisos para cada persona." },
  { id: "powerbi", nombre: "Power BI y Excel", detalle: "Reportes", col: 4, y: 188, sigla: "BI", color: "#d97706", info: "Quien prefiera sus propias herramientas puede conectarse a los datos ya limpios." },
  { id: "waOut", nombre: "WhatsApp", detalle: "Respuestas y alertas", col: 4, y: 300, logo: "whatsapp", info: "Respuestas y avisos directo al teléfono de quien decide." },
  { id: "correo", nombre: "Correo", detalle: "Reportes programados", col: 4, y: 412, sigla: "@", color: "#4f46e5", info: "El resumen llega solo, el día y la hora que elijas." },
];

const MAPA_COMPLETO: [string, string][] = [
  ["sap", "api"], ["salesforce", "make"], ["hubspot", "make"], ["meli", "n8n"], ["amazon", "n8n"], ["shopify", "n8n"], ["excel", "api"], ["waIn", "n8n"],
  ["n8n", "pg"], ["make", "pg"], ["api", "pg"], ["api", "sql"],
  ["pg", "openai"], ["pg", "claude"], ["sql", "claude"],
  ["pg", "tablero"], ["sql", "powerbi"], ["openai", "tablero"], ["openai", "waOut"], ["claude", "correo"],
];

type Paso = { de: string; a: string; texto: string };
const RECORRIDOS: { id: string; nombre: string; pasos: Paso[] }[] = [
  { id: "todo", nombre: "Mapa completo", pasos: [] },
  {
    id: "venta",
    nombre: "Entra una venta en línea",
    pasos: [
      { de: "meli", a: "n8n", texto: "Un cliente compra en Mercado Libre. n8n se entera al momento." },
      { de: "n8n", a: "pg", texto: "La venta se limpia y se guarda en la base de datos junto con las de tus otros canales." },
      { de: "pg", a: "tablero", texto: "El tablero muestra la venta, el inventario y el margen actualizados. Nadie capturó nada." },
    ],
  },
  {
    id: "pregunta",
    nombre: "El gerente pregunta por WhatsApp",
    pasos: [
      { de: "waIn", a: "n8n", texto: "El gerente escribe: “¿Cómo va Jalisco este mes?”." },
      { de: "n8n", a: "openai", texto: "El flujo le pasa la pregunta a la inteligencia artificial." },
      { de: "openai", a: "pg", texto: "La IA pide a la base de datos solo la información que necesita, con una consulta aprobada." },
      { de: "pg", a: "openai", texto: "La base devuelve las cifras reales: ventas del mes, meta y comparación con el año anterior." },
      { de: "openai", a: "waOut", texto: "La IA redacta una respuesta clara y el gerente la recibe en su WhatsApp." },
    ],
  },
  {
    id: "reporte",
    nombre: "Reporte del lunes",
    pasos: [
      { de: "sap", a: "api", texto: "Cada madrugada se leen las ventas e inventarios de SAP." },
      { de: "api", a: "pg", texto: "Se unifican en la base de datos con el resto de la información." },
      { de: "pg", a: "claude", texto: "La inteligencia artificial analiza la semana: qué subió, qué bajó y qué meta va atrasada." },
      { de: "claude", a: "correo", texto: "Dirección recibe el resumen en su correo antes de empezar la semana." },
    ],
  },
  {
    id: "alerta",
    nombre: "Un cliente importante deja de comprar",
    pasos: [
      { de: "salesforce", a: "make", texto: "El CRM registra la actividad de cada cliente." },
      { de: "make", a: "pg", texto: "La información llega a la base de datos y se cruza con las compras reales." },
      { de: "pg", a: "openai", texto: "La IA detecta que un cliente grande lleva semanas sin comprar." },
      { de: "openai", a: "waOut", texto: "El vendedor recibe un aviso con el historial y una sugerencia para recuperarlo." },
    ],
  },
];

const nodo = (id: string) => NODOS.find((n) => n.id === id)!;

function ruta(de: string, a: string) {
  const o = nodo(de);
  const d = nodo(a);
  const adelante = d.col > o.col;
  const x1 = COL_X[o.col] + (adelante ? ANCHO : 0);
  const x2 = COL_X[d.col] + (adelante ? 0 : ANCHO);
  const y1 = o.y + ALTO / 2 + (adelante ? 0 : 12);
  const y2 = d.y + ALTO / 2 + (adelante ? 0 : 12);
  const c = (x2 - x1) * 0.5;
  return `M ${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}`;
}

export default function MapaArquitectura() {
  const [rec, setRec] = useState(0);
  const [paso, setPaso] = useState(0);
  const [reproduce, setReproduce] = useState(true);
  const [elegido, setElegido] = useState<string | null>(null);
  const recorrido = RECORRIDOS[rec];
  const total = recorrido.pasos.length;

  useEffect(() => {
    if (!reproduce || !total) return;
    const t = setInterval(() => setPaso((p) => (p + 1) % total), 3400);
    return () => clearInterval(t);
  }, [reproduce, total]);

  const actual = total ? recorrido.pasos[paso] : null;
  const enRecorrido = new Set(recorrido.pasos.flatMap((p) => [p.de, p.a]));
  const vecinos = elegido ? new Set(MAPA_COMPLETO.filter(([a, b]) => a === elegido || b === elegido).flat()) : null;

  const elegir = (i: number) => {
    setRec(i);
    setPaso(0);
    setElegido(null);
    setReproduce(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {RECORRIDOS.map((r, i) => (
          <button
            key={r.id}
            onClick={() => elegir(i)}
            className={`rounded-xl border px-4 py-2 text-[13px] font-medium transition ${i === rec ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-200" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"}`}
          >
            {r.nombre}
          </button>
        ))}
        {!!total && (
          <div className="ml-auto flex gap-2">
            <button onClick={() => setReproduce((r) => !r)} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:border-indigo-300">
              {reproduce ? <Pause size={13} /> : <Play size={13} />} {reproduce ? "Pausar" : "Reproducir"}
            </button>
            <button
              onClick={() => {
                setPaso(0);
                setReproduce(true);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:border-indigo-300"
            >
              <RotateCcw size={13} /> Reiniciar
            </button>
          </div>
        )}
      </div>

      {/* Explicación del paso o del sistema elegido */}
      <div className="flex min-h-[68px] items-center gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-5 py-3">
        {actual ? (
          <>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-[15px] font-semibold text-white">{paso + 1}</span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">
                Paso {paso + 1} de {total}
              </p>
              <p className="text-[15px] text-slate-700">{actual.texto}</p>
            </div>
          </>
        ) : (
          <p className="text-[14px] text-slate-600">
            {elegido ? (
              <>
                <span className="font-semibold text-indigo-700">{nodo(elegido).nombre}: </span>
                {nodo(elegido).info}
              </>
            ) : (
              "Así se conecta todo. Toca cualquier sistema para ver qué hace, o elige arriba un recorrido para verlo funcionar."
            )}
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/70 border-t-[3px] border-t-indigo-500 bg-white p-4 shadow-sm">
        <svg viewBox="0 0 1202 590" className="w-full min-w-[980px]" role="img" aria-label="Mapa de la plataforma: sistemas, conexiones, base de datos, inteligencia artificial y entrega al cliente">
          {COLUMNAS.map((c, i) => (
            <g key={c}>
              <rect x={COL_X[i] - 8} y={28} width={ANCHO + 16} height={560} rx={16} fill={i === 3 ? "#f5f3ff" : "#f8fafc"} />
              <text x={COL_X[i] + ANCHO / 2} y={16} textAnchor="middle" fontSize={11} fontWeight={600} letterSpacing={1} fill={i === 3 ? "#7c3aed" : "#64748b"}>
                {c}
              </text>
            </g>
          ))}

          {/* Conexiones */}
          {!total &&
            MAPA_COMPLETO.map(([a, b]) => {
              const activa = elegido ? a === elegido || b === elegido : false;
              return <path key={`${a}-${b}`} d={ruta(a, b)} fill="none" stroke={activa ? "#4f46e5" : "#a5b4fc"} strokeWidth={activa ? 2.8 : 1.6} strokeDasharray="6 6" opacity={elegido && !activa ? 0.2 : 0.85} className="flujo-linea" />;
            })}
          {!!total &&
            recorrido.pasos.map((p, i) => {
              const d = ruta(p.de, p.a);
              const hecho = i < paso;
              const activo = i === paso;
              return (
                <g key={`${p.de}-${p.a}`}>
                  <path d={d} fill="none" stroke={activo ? "#4f46e5" : hecho ? "#818cf8" : "#cbd5e1"} strokeWidth={activo ? 3 : 2} strokeDasharray={hecho ? undefined : "6 6"} className={activo ? "flujo-linea" : undefined} />
                  {activo && (
                    <circle key={`${rec}-${paso}`} r="7" fill="#f59e0b" stroke="#fff" strokeWidth={2}>
                      <animateMotion dur="1.3s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}

          {/* Sistemas */}
          {NODOS.map((n) => {
            const activo = actual ? actual.de === n.id || actual.a === n.id : elegido === n.id;
            const apagado = total ? !enRecorrido.has(n.id) : vecinos ? !vecinos.has(n.id) : false;
            return (
              <g
                key={n.id}
                transform={`translate(${COL_X[n.col]}, ${n.y})`}
                opacity={apagado ? 0.32 : 1}
                style={{ cursor: total ? "default" : "pointer", transition: "opacity .3s" }}
                onClick={() => !total && setElegido((e) => (e === n.id ? null : n.id))}
              >
                {activo && <rect x={-5} y={-5} width={ANCHO + 10} height={ALTO + 10} rx={17} fill="none" stroke="#4f46e5" strokeWidth={2} className="flujo-pulso" />}
                <rect width={ANCHO} height={ALTO} rx={13} fill="#fff" stroke={activo ? "#4f46e5" : "#e2e8f0"} strokeWidth={activo ? 2.2 : 1.3} />
                {n.logo ? (
                  <image href={`/logos/${n.logo}.png`} x={11} y={11} width={34} height={34} />
                ) : (
                  <>
                    <rect x={11} y={11} width={34} height={34} rx={9} fill={n.color} />
                    <text x={28} y={33} textAnchor="middle" fontSize={n.sigla && n.sigla.length > 2 ? 11 : 14} fontWeight={600} fill="#fff">
                      {n.sigla}
                    </text>
                  </>
                )}
                <text x={54} y={26} fontSize={13.5} fontWeight={500} fill="#1e293b">
                  {n.nombre}
                </text>
                <text x={54} y={42} fontSize={10} fill="#94a3b8">
                  {n.detalle}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="text-[12px] text-slate-400">Ejemplo de arquitectura: cada integración se confirma en el diagnóstico según los accesos que ofrece cada sistema. Marcas de sus respectivos propietarios, sin afiliación.</p>
    </div>
  );
}
