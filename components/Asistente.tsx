"use client";

import { useEffect, useRef, useState } from "react";
import { Database, Send, Sparkles, X } from "lucide-react";
import { useGiro } from "@/context/GiroContext";

type Mensaje = { rol: "usuario" | "asistente"; texto: string; consultas?: string[]; error?: boolean };

const SUGERENCIAS = [
  "¿Cómo nos fue en ventas en 2026 comparado con 2025?",
  "¿Qué estados venden más?",
  "¿Cuáles son los 5 productos más vendidos?",
  "¿Qué vendedores no han llegado a su meta?",
];

const SUGERENCIAS_CATEGORY = [
  "¿Cómo vamos contra el presupuesto en noviembre?",
  "¿Dónde estamos perdiendo mercado?",
  "¿Qué sucursales debo visitar primero?",
  "¿Qué productos están por caducar?",
];

export default function Asistente() {
  const { giro } = useGiro();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes, pensando, abierto]);

  const enviar = async (pregunta: string) => {
    const p = pregunta.trim();
    if (!p || pensando) return;
    const historial = mensajes.filter((m) => !m.error).map((m) => ({ role: m.rol === "usuario" ? "user" : "assistant", content: m.texto }));
    setMensajes((m) => [...m, { rol: "usuario", texto: p }]);
    setTexto("");
    setPensando(true);
    try {
      const r = await fetch("/api/asistente", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pregunta: p, historial }) });
      const d = await r.json();
      if (!r.ok) setMensajes((m) => [...m, { rol: "asistente", texto: d.error ?? "No pude responder ahora. Intenta de nuevo.", error: true }]);
      else setMensajes((m) => [...m, { rol: "asistente", texto: d.respuesta, consultas: d.consultas }]);
    } catch {
      setMensajes((m) => [...m, { rol: "asistente", texto: "No pude conectarme. Revisa tu internet e intenta de nuevo.", error: true }]);
    } finally {
      setPensando(false);
    }
  };

  return (
    <>
      {!abierto && (
        <button
          onClick={() => setAbierto(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-300/50 transition hover:bg-indigo-700"
        >
          <Sparkles size={17} /> Pregúntale a la IA
        </button>
      )}
      {abierto && (
        <div className="fixed bottom-5 right-5 z-40 flex h-[min(620px,calc(100vh-40px))] w-[min(410px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-400/30">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-white/20 p-1.5">
                <Sparkles size={16} />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Asistente de datos</p>
                <p className="text-[11px] text-indigo-100">Responde con los datos de: {giro.nombre}</p>
              </div>
            </div>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="rounded-lg p-1.5 hover:bg-white/15">
              <X size={17} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {!mensajes.length && (
              <div>
                <p className="text-[13px] text-slate-600">Hola 👋 Pregúntame lo que quieras sobre este negocio y te respondo con los datos del tablero.</p>
                <div className="mt-3 flex flex-col gap-2">
                  {(giro.id === "category" ? SUGERENCIAS_CATEGORY : SUGERENCIAS).map((s) => (
                    <button key={s} onClick={() => enviar(s)} className="rounded-xl border border-indigo-100 bg-white px-3 py-2 text-left text-[12.5px] text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mensajes.map((m, i) => (
              <div key={i} className={`flex ${m.rol === "usuario" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.rol === "usuario" ? "rounded-br-md bg-indigo-600 text-white" : m.error ? "rounded-bl-md border border-rose-100 bg-rose-50 text-rose-700" : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {m.texto}
                  {!!m.consultas?.length && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
                      <Database size={11} className="text-slate-400" />
                      {m.consultas.map((c) => (
                        <span key={c} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] text-slate-500">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {pensando && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-indigo-400" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                  <span className="ml-1 text-[11.5px] text-slate-400">Consultando los datos…</span>
                </div>
              </div>
            )}
            <div ref={fin} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={400}
              placeholder="Escribe tu pregunta…"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] outline-none focus:border-indigo-400 focus:bg-white"
            />
            <button type="submit" disabled={pensando || !texto.trim()} className="rounded-xl bg-indigo-600 p-2.5 text-white transition hover:bg-indigo-700 disabled:opacity-40" aria-label="Enviar">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
