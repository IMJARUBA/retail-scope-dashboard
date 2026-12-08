"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Building2, CalendarDays, MapPin, Store } from "lucide-react";
import { useFilters } from "@/context/FiltersContext";
import { useGiro } from "@/context/GiroContext";
import { GIROS } from "@/lib/giros";

type Opciones = { anios: string[]; regiones: string[]; distribuidores: string[] };

const SELECT =
  "h-9 min-w-[140px] cursor-pointer rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs font-bold text-slate-700 shadow-sm outline-none transition hover:border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20";

function Campo({ etiqueta, icono: Icono, children }: { etiqueta: string; icono: any; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">{etiqueta}</span>
      <span className="relative block">
        <Icono size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-indigo-500" />
        {children}
      </span>
    </label>
  );
}

export default function GlobalFilters() {
  const { filters, setFilters } = useFilters();
  const { giro, cambiarGiro } = useGiro();
  const pathname = usePathname();
  const [opciones, setOpciones] = useState<Opciones>({ anios: [], regiones: [], distribuidores: [] });

  useEffect(() => {
    fetch("/api/filtros")
      .then((res) => res.json())
      .then((d) => {
        if (d.anios) setOpciones(d);
      })
      .catch(() => {});
  }, [giro.id]);

  // Las pantallas de category management tienen sus propios controles.
  if (pathname === "/anaquel" || pathname === "/mercado" || ["/comercial", "/inicio", "/promotoria"].includes(pathname)) return null;

  return (
    <div className="sticky top-0 z-40 flex flex-wrap items-end gap-x-4 gap-y-2 border-b border-slate-200 bg-white/90 py-3 pl-16 pr-5 backdrop-blur-md md:px-8">
      <Campo etiqueta="Giro de negocio" icono={Store}>
        <select className={`${SELECT} !border-indigo-300 !bg-indigo-50/60 text-indigo-700`} value={giro.id} onChange={(e) => cambiarGiro(e.target.value)}>
          {GIROS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nombre}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Año" icono={CalendarDays}>
        <select className={SELECT} value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })}>
          <option value="ALL">Todos los años</option>
          {opciones.anios.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Estado" icono={MapPin}>
        <select className={SELECT} value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })}>
          <option value="ALL">Todos los estados</option>
          {opciones.regiones.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta={giro.id === "category" ? "Canal" : "Distribuidor"} icono={Building2}>
        <select className={`${SELECT} min-w-[190px]`} value={filters.distributor} onChange={(e) => setFilters({ ...filters, distributor: e.target.value })}>
          <option value="ALL">{giro.id === "category" ? "Todos los canales" : "Todos los distribuidores"}</option>
          {opciones.distribuidores.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </Campo>
    </div>
  );
}
