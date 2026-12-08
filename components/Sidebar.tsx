"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Boxes, Scale, Sparkles, Target, ListChecks, ClipboardCheck, ChevronsLeft, ChevronsRight, LayoutDashboard, MapPinned, Menu, Package, Trophy, Users, X } from "lucide-react";
import { useGiro } from "@/context/GiroContext";

// Solo para el giro de category management; va primero en su menú.
const CATEGORY = { titulo: "Category management", items: [{ nombre: "Qué atender hoy", ruta: "/inicio", icono: ListChecks }, { nombre: "Venta vs. presupuesto", ruta: "/comercial", icono: Target }, { nombre: "Mercado vs. ventas", ruta: "/mercado", icono: Scale }, { nombre: "Planogramas", ruta: "/anaquel", icono: Boxes }, { nombre: "Promotoría", ruta: "/promotoria", icono: ClipboardCheck }] };

const GRUPOS = [
  {
    titulo: "Ventas",
    items: [
      { nombre: "Resumen ejecutivo", ruta: "/executive", icono: LayoutDashboard },
      { nombre: "Ventas por producto", ruta: "/portafolio", icono: Package },
      { nombre: "Ventas por cliente", ruta: "/customer", icono: Users },
      { nombre: "Ventas por estado", ruta: "/zonas", icono: MapPinned },
    ],
  },
  { titulo: "Equipo comercial", items: [{ nombre: "Vendedores", ruta: "/fuerza", icono: Trophy }] },
  { titulo: "Análisis", items: [{ nombre: "Analítica avanzada", ruta: "/avanzada", icono: Activity }] },
  { titulo: "Inteligencia artificial", items: [{ nombre: "Cómo funciona la IA", ruta: "/flujo-ia", icono: Sparkles }] },
];

const CLAVE = "menu-contraido";

export default function Sidebar() {
  const pathname = usePathname();
  const { giro } = useGiro();
  const [contraido, setContraido] = useState(false);
  const [abiertoMovil, setAbiertoMovil] = useState(false);

  // Recuerda si el visitante prefirió el menú contraído.
  useEffect(() => {
    setContraido(localStorage.getItem(CLAVE) === "1");
  }, []);
  useEffect(() => setAbiertoMovil(false), [pathname]);

  const alternar = () => {
    setContraido((c) => {
      localStorage.setItem(CLAVE, c ? "0" : "1");
      return !c;
    });
    // Las gráficas y mapas se reajustan al nuevo ancho.
    setTimeout(() => window.dispatchEvent(new Event("resize")), 320);
  };

  // En el celular el menú siempre se muestra completo.
  const compacto = contraido && !abiertoMovil;

  return (
    <>
      <button
        onClick={() => setAbiertoMovil(true)}
        aria-label="Abrir menú"
        className="fixed left-3 top-3 z-[60] flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-md md:hidden"
      >
        <Menu size={20} />
      </button>
      {abiertoMovil && <button aria-label="Cerrar menú" onClick={() => setAbiertoMovil(false)} className="fixed inset-0 z-[70] cursor-default bg-slate-950/30 backdrop-blur-[1px] md:hidden" />}

      <aside
        className={`fixed inset-y-0 left-0 z-[80] flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-300 md:sticky md:top-0 md:z-30 ${
          abiertoMovil ? "w-[260px] translate-x-0" : "-translate-x-full md:translate-x-0"
        } ${compacto ? "md:w-[76px]" : "md:w-[260px]"}`}
      >
        <div className={`relative flex min-h-[88px] items-center border-b border-slate-100 ${compacto ? "justify-center px-2" : "gap-3 px-6"}`}>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 shadow-lg shadow-indigo-200">
            <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
          </div>
          {!compacto && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[18px] font-black tracking-tight text-slate-800">Retail Scope</div>
              <div className="truncate text-[10px] font-extrabold uppercase tracking-[0.14em] text-indigo-600">Analítica comercial</div>
            </div>
          )}
          {abiertoMovil && (
            <button onClick={() => setAbiertoMovil(false)} aria-label="Cerrar menú" className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden">
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-3 py-4">
          {(giro.id === "category" ? [CATEGORY, ...GRUPOS] : GRUPOS).map((g) => (
            <div key={g.titulo} className="space-y-1.5">
              {compacto ? (
                <div className="mx-auto my-1 h-px w-8 bg-slate-100" />
              ) : (
                <p className="px-3 text-[9px] font-bold uppercase tracking-widest text-slate-400">{g.titulo}</p>
              )}
              {g.items.map(({ nombre, ruta, icono: Icono }) => {
                const activa = pathname === ruta;
                return (
                  <Link
                    key={ruta}
                    href={ruta}
                    title={compacto ? nombre : undefined}
                    className={`group flex min-h-[44px] items-center rounded-2xl py-2.5 text-[13px] font-semibold transition-all ${compacto ? "justify-center px-0" : "gap-3 px-3"} ${
                      activa ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icono size={19} className={`shrink-0 ${activa ? "text-white" : "text-slate-400 group-hover:text-indigo-600"}`} />
                    {!compacto && <span className="truncate">{nombre}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-2 border-t border-slate-100 p-3">
          {!compacto ? (
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-black text-white shadow-lg shadow-indigo-200">RS</div>
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-slate-800">Demostración pública</p>
                <p className="truncate text-[10px] font-medium text-slate-400">{giro.nombre} · datos ficticios</p>
              </div>
            </div>
          ) : (
            <div title="Demostración pública · datos ficticios" className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-black text-white shadow-lg shadow-indigo-200">
              RS
            </div>
          )}
          <button
            onClick={alternar}
            title={contraido ? "Expandir menú" : "Contraer menú"}
            className="hidden h-9 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 md:flex"
          >
            {contraido ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            {!contraido && "Contraer menú"}
          </button>
        </div>
      </aside>
    </>
  );
}
