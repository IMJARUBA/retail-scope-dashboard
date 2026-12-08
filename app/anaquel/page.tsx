"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, ClipboardList, Download, Eye, ImagePlus, LayoutGrid, ListOrdered, Maximize2, Minus, Package, Plus, RotateCcw, Ruler, SlidersHorizontal, Store, X } from "lucide-react";
import { Pagina, Tarjeta } from "@/components/ui";
import PlanogramaPlano from "@/components/PlanogramaPlano";
import type { Vista } from "@/components/Anaquel3D";
import {
  CATEGORIAS, SIN_CAMBIOS, ZONAS, acomodar, ajustarMezcla, clasificar, diasInventario, mezclaSugerida, participacion, resumir, tiendaDeSucursal, unidades, venta,
  type Acomodo, type Cambios, type Categoria, type Escenario, type Medidas, type Mezcla, type Mueble, type Producto, type Sucursal,
} from "@/lib/anaquel";
import { dinero } from "@/lib/formato";

const Anaquel3D = dynamic(() => import("@/components/Anaquel3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />,
});

const pct = (n: number) => `${n.toLocaleString("es-MX", { maximumFractionDigits: 0 })} %`;
const nombreDe = (p: Producto) => (p.bebida ? p.nombre : `${p.marca} · ${p.nombre}`);

type Colorear = "etiqueta" | "fabricante" | "grupo" | "ventas" | "abc" | "inventario";
type Filtro = "fabricante" | "grupo" | "tamano" | "marca" | "variedad";
const CALOR = ["#94a3b8", "#38bdf8", "#22c55e", "#f59e0b", "#dc2626"]; // de menos a más venta
const ABC = { A: "#16a34a", B: "#f59e0b", C: "#dc2626" };
const INVENTARIO = [["#dc2626", "Se agota en menos de 3 días"], ["#f59e0b", "De 3 a 5 días"], ["#16a34a", "Más de 5 días"]];
const SELECT = "h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700 outline-none hover:border-indigo-300 focus:border-indigo-400";
const BOTON = "flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] text-slate-600 hover:border-indigo-300 hover:text-indigo-600";

function Opciones<T extends string>({ valor, opciones, onCambio }: { valor: T; opciones: [T, string][]; onCambio: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
      {opciones.map(([v, nombre]) => (
        <button key={v} onClick={() => onCambio(v)} aria-pressed={valor === v} className={`rounded-lg px-3 py-1 text-[12px] font-medium transition ${valor === v ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

/** Botón que abre un panel; se cierra al tocar fuera. */
function Desplegable({ etiqueta, activos = 0, icono, children }: { etiqueta: string; activos?: number; icono?: React.ReactNode; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);
  return (
    <div ref={caja} className="relative">
      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className={`${BOTON} ${activos ? "!border-indigo-500 !text-indigo-700" : ""}`}>
        {icono}
        {etiqueta}
        {activos > 0 && <b className="rounded-full bg-indigo-600 px-1.5 text-[10px] text-white">{activos}</b>}
        <ChevronDown size={13} className={abierto ? "rotate-180" : ""} />
      </button>
      {abierto && <div className="absolute left-0 top-10 z-30 max-h-80 min-w-[220px] overflow-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">{children}</div>}
    </div>
  );
}

/** Guía de acomodo: qué va en cada repisa, de izquierda a derecha. */
function filasGuia(tienda: string, c: Categoria, a: Acomodo): string[][] {
  const filas: string[][] = [];
  [...a.repisas].map((r, nivel) => ({ r, nivel })).reverse().forEach(({ r, nivel }, i) => {
    const fila = a.columnas.filter((x) => x.nivel === nivel).sort((x, y) => x.x - y.x);
    let posicion = 1;
    for (let k = 0; k < fila.length; ) {
      let j = k;
      while (j + 1 < fila.length && fila[j + 1].p.id === fila[k].p.id) j++;
      const { p, apilado } = fila[k];
      const frentes = j - k + 1;
      const fondo = a.profundidad(p);
      filas.push([tienda, String(i + 1), ZONAS[r.zona].nombre, String(posicion++), c.fabricantes[p.fabricante].nombre, p.marca, p.nombre, String(frentes), String(apilado), String(fondo), String(frentes * apilado * fondo), p.precio.toFixed(2)]);
      k = j + 1;
    }
  });
  return filas;
}

function bajarCsv(nombre: string, filas: string[][]) {
  const titulos = ["Sucursal", "Repisa (de arriba abajo)", "Altura", "Posición", "Fabricante", "Marca", "Producto", "Frentes", "Apiladas", "De fondo", "Piezas", "Precio"];
  const csv = "﻿" + [titulos, ...filas].map((f) => f.map((x) => `"${x.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}

const conTemporada = (temporada: Escenario, base: Escenario): Escenario => ({ ...base, factor: (p) => temporada.factor(p) * base.factor(p) });

/** Planograma general de la cadena (según el tipo de tienda) y el propio de la sucursal. */
function calcular(c: Categoria, temporada: Escenario, s: Sucursal, medidas?: Medidas, ajuste?: Mezcla | null, cambios: Cambios = SIN_CAMBIOS) {
  const tipo = c.tiendas.find((t) => t.id === s.tipo)!;
  const cadena = conTemporada(temporada, tipo);
  const local = conTemporada(temporada, tiendaDeSucursal(c, s));
  const m = medidas ?? tipo.medidas;
  const sugerida = mezclaSugerida(c, local);
  const general = acomodar(c, cadena, mezclaSugerida(c, cadena), m);
  const propio = acomodar(c, local, ajuste ?? sugerida, m, cambios);
  return { tipo, local, sugerida, general, propio };
}

export default function PaginaAnaquel() {
  const [categoriaId, setCategoria] = useState(CATEGORIAS[0].id);
  const [seccion, setSeccion] = useState<"una" | "todas">("una");
  const [sucursales, setSucursales] = useState<Sucursal[] | null>(null);
  const [error, setError] = useState("");
  const [sucursalId, setSucursal] = useState(1);
  const [temporadaId, setTemporada] = useState("anual");
  const categoria = CATEGORIAS.find((c) => c.id === categoriaId)!;
  const temporada = categoria.escenarios.find((e) => e.id === temporadaId) ?? categoria.escenarios[0];

  // Se puede llegar con una sucursal ya elegida: /anaquel?categoria=refrescos&sucursal=3
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (CATEGORIAS.some((c) => c.id === q.get("categoria"))) setCategoria(q.get("categoria")!);
    if (Number(q.get("sucursal"))) setSucursal(Number(q.get("sucursal")));
  }, []);

  useEffect(() => {
    fetch("/api/anaquel")
      .then((r) => r.json())
      .then((d) => (d.sucursales ? setSucursales(d.sucursales) : setError(d.error ?? "No se pudieron leer las ventas")))
      .catch(() => setError("No se pudieron leer las ventas"));
  }, []);

  const sucursal = sucursales?.find((s) => s.id === sucursalId) ?? sucursales?.[0];

  return (
    <Pagina titulo="Planograma por sucursal" descripcion={categoria.descripcion} etiqueta="Demostración · datos y marcas ficticios">
      <div className="flex flex-wrap items-center gap-3">
        <Opciones valor={categoriaId} opciones={CATEGORIAS.map((c) => [c.id, c.nombre] as [string, string])} onCambio={(v) => { setCategoria(v); setTemporada("anual"); }} />
        <Opciones valor={seccion} opciones={[["una", "Una sucursal"], ["todas", "Todas las sucursales"]]} onCambio={setSeccion} />
        <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Temporada
          <select value={temporada.id} onChange={(e) => setTemporada(e.target.value)} className={`${SELECT} normal-case tracking-normal`}>
            {categoria.escenarios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </label>
      </div>

      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">{error}</p>}
      {!error && !sucursal && <div className="h-[520px] animate-pulse rounded-2xl bg-slate-100" />}
      {sucursales && sucursal && seccion === "una" && (
        <Planograma key={`${categoria.id}-${sucursal.id}`} categoria={categoria} temporada={temporada} sucursal={sucursal} sucursales={sucursales} onSucursal={setSucursal} />
      )}
      {sucursales && seccion === "todas" && (
        <Todas categoria={categoria} temporada={temporada} sucursales={sucursales} onAbrir={(id) => { setSucursal(id); setSeccion("una"); }} />
      )}
    </Pagina>
  );
}

function Planograma({ categoria: c, temporada, sucursal, sucursales, onSucursal }: { categoria: Categoria; temporada: Escenario; sucursal: Sucursal; sucursales: Sucursal[]; onSucursal: (id: number) => void }) {
  const [modo, setModo] = useState<"general" | "propio">("propio");
  const [dibujo, setDibujo] = useState<"plano" | "3d">("plano");
  const [ajuste, setAjuste] = useState<Mezcla | null>(null); // null = seguir las ventas
  const [medidasManual, setMedidas] = useState<Medidas | null>(null);
  const [puertas, setPuertas] = useState(true);
  const [cambios, setCambios] = useState<Cambios>(SIN_CAMBIOS);
  const [fotos, setFotos] = useState<Record<string, HTMLImageElement>>({});
  const [vista, setVista] = useState<Vista>("angulo");
  const [colorear, setColorear] = useState<Colorear>("etiqueta");
  const [filtros, setFiltros] = useState<Partial<Record<Filtro, string[]>>>({});
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const capturar = useRef<(() => string | Promise<string>) | null>(null);
  const visor = useRef<HTMLDivElement>(null);

  const { tipo, local, sugerida, general, propio } = useMemo(
    () => calcular(c, temporada, sucursal, medidasManual ?? undefined, ajuste, cambios),
    [c, temporada, sucursal, medidasManual, ajuste, cambios],
  );
  const medidas = medidasManual ?? tipo.medidas;
  const mezcla = ajuste ?? sugerida;
  const actual = modo === "general" ? general : propio;
  const r = resumir(actual, general, local);
  const base = resumir(general, general, local);
  const clases = useMemo(() => clasificar(c, local), [c, local]);
  const totalVenta = c.productos.reduce((a, p) => a + venta(p, local), 0);

  // ---------- Filtros: lo que cumple queda a color; lo demás, en gris ----------
  const rotulo = (f: Filtro, v: string) => (f === "fabricante" ? c.fabricantes[v].nombre : f === "grupo" ? c.grupos.find((g) => g.id === v)!.nombre : v);
  const listaFiltros: [Filtro, string][] = [["fabricante", "Fabricante"], ["grupo", c.nombreGrupo], ["variedad", c.id === "refrescos" ? "Sabor" : "Variedad"], ["marca", "Marca"], ["tamano", "Tamaño"]];
  const activos = Object.entries(filtros).filter(([, v]) => v.length) as [Filtro, string[]][];
  const filtrados = useMemo(
    () => c.productos.filter((p) => Object.entries(filtros).every(([f, vals]) => !vals.length || vals.includes(p[f as Filtro]))),
    [c, filtros],
  );
  const hayFiltro = activos.length > 0;
  const resaltar = useMemo(() => (seleccion ? new Set([seleccion]) : hayFiltro ? new Set(filtrados.map((p) => p.id)) : null), [seleccion, hayFiltro, filtrados]);
  const alternar = (f: Filtro, v: string) => {
    setSeleccion(null);
    setFiltros((x) => ({ ...x, [f]: x[f]?.includes(v) ? x[f].filter((y) => y !== v) : [...(x[f] ?? []), v] }));
  };

  // ---------- Ver por color ----------
  const tintes = useMemo(() => {
    if (colorear === "etiqueta") return null;
    const orden = [...c.productos].sort((a, b) => venta(a, local) - venta(b, local)).map((p) => p.id);
    return Object.fromEntries(
      c.productos.map((p) => {
        const dias = diasInventario(p, local, actual);
        const color =
          colorear === "fabricante" ? c.fabricantes[p.fabricante].color
          : colorear === "grupo" ? c.grupos.find((g) => g.id === p.grupo)!.color
          : colorear === "ventas" ? CALOR[Math.floor((orden.indexOf(p.id) / orden.length) * CALOR.length)]
          : colorear === "abc" ? ABC[clases[p.id]]
          : INVENTARIO[dias < 3 ? 0 : dias < 5 ? 1 : 2][0];
        return [p.id, color];
      }),
    );
  }, [c, colorear, local, actual, clases]);

  const leyenda: string[][] =
    colorear === "fabricante" ? Object.values(c.fabricantes).map((f) => [f.color, f.nombre])
    : colorear === "grupo" ? c.grupos.map((g) => [g.color, g.nombre])
    : colorear === "ventas" ? [[CALOR[0], "Vende poco"], [CALOR[2], "Intermedio"], [CALOR[4], "Vende mucho"]]
    : colorear === "abc" ? [[ABC.A, "A: 80 % de la venta"], [ABC.B, "B: 15 % de la venta"], [ABC.C, "C: 5 % de la venta"]]
    : colorear === "inventario" ? INVENTARIO
    : [];

  const foco = filtros.fabricante?.length === 1 ? filtros.fabricante[0] : c.nuestro;
  const parteFoco = participacion(actual, local, new Set(c.productos.filter((p) => p.fabricante === foco).map((p) => p.id)));
  const parte = resaltar ? participacion(actual, local, resaltar) : null;
  const elegido = c.productos.find((p) => p.id === seleccion);

  // ---------- Qué cambia contra el planograma general ----------
  const diferencias = c.productos
    .map((p) => ({ p, antes: general.frentes[p.id] ?? 0, despues: propio.frentes[p.id] ?? 0 }))
    .filter((d) => d.antes !== d.despues)
    .sort((a, b) => Math.abs(b.despues - b.antes) - Math.abs(a.despues - a.antes) || venta(b.p, local) - venta(a.p, local));
  const cambiosVista: [string, typeof diferencias, boolean][] = [
    ["Entran al surtido", diferencias.filter((d) => !d.antes), true],
    ["Salen del surtido", diferencias.filter((d) => !d.despues), false],
    ["Ganan espacio", diferencias.filter((d) => d.antes && d.despues > d.antes), true],
    ["Pierden espacio", diferencias.filter((d) => d.despues && d.despues < d.antes), false],
  ];

  const descargar = async () => {
    const url = await capturar.current?.();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `planograma-${sucursal.nombre}-${c.id}.png`;
    a.click();
  };
  const darEspacio = (id: string, paso: number) => {
    setCambios((x) => ({ ...x, espacio: { ...x.espacio, [id]: Math.max(-4, Math.min(5, (x.espacio[id] ?? 0) + paso)) } }));
    setModo("propio");
  };
  const alosOjos = (id: string) => {
    setCambios((x) => ({ ...x, aLosOjos: x.aLosOjos.includes(id) ? x.aLosOjos.filter((y) => y !== id) : [...x.aLosOjos, id] }));
    setModo("propio");
  };
  const subirEtiqueta = (marca: string, archivo?: File) => {
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      const img = new Image();
      img.onload = () => setFotos((x) => ({ ...x, [marca]: img }));
      img.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  };

  const estados = [...new Set(sucursales.map((s) => s.estado))].sort((a, b) => a.localeCompare(b));
  const mejora = (100 * (r.ventaSemana - base.ventaSemana)) / base.ventaSemana;
  const indicadores: [string, string, string][] = [
    ["Venta semanal", dinero(r.ventaSemana), modo === "propio" ? `${mejora >= 0 ? "+" : ""}${mejora.toFixed(1)} % vs. general` : "Planograma general"],
    ["Margen semanal", dinero(r.margenSemana), `${pct((100 * r.margenSemana) / r.ventaSemana)} de la venta`],
    ["Venta por metro de repisa", dinero(r.porMetro), `${actual.repisas.length} repisas de ${(medidas.ancho / 100).toFixed(2)} m`],
    ["Pueden agotarse", String(r.riesgo), `General: ${base.riesgo} · menos de 3 días`],
    ["Surtido", `${r.surtido} de ${c.productos.length}`, `${r.frentes} frentes · ${r.piezas.toLocaleString("es-MX")} piezas`],
    [c.fabricantes[foco].nombre, pct(parteFoco.anaquel), `del anaquel · ${pct(parteFoco.ventas)} de la venta`],
  ];

  return (
    <>
      <div ref={visor} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm [&:fullscreen]:overflow-auto">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-indigo-600">
            <Store size={15} />
            <select value={sucursal.id} onChange={(e) => onSucursal(Number(e.target.value))} aria-label="Sucursal" className={`${SELECT} !border-indigo-300 !bg-indigo-50/60 font-bold !text-indigo-700`}>
              {estados.map((estado) => (
                <optgroup key={estado} label={estado}>
                  {sucursales.filter((s) => s.estado === estado).map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre} · {c.tiendas.find((t) => t.id === s.tipo)!.nombre}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {listaFiltros.map(([f, titulo]) => (
            <Desplegable key={f} etiqueta={titulo} activos={filtros[f]?.length ?? 0}>
              {[...new Set(c.productos.map((p) => p[f]))].map((v) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-slate-700 hover:bg-slate-50">
                  <input type="checkbox" checked={filtros[f]?.includes(v) ?? false} onChange={() => alternar(f, v)} className="accent-indigo-600" />
                  {rotulo(f, v)}
                </label>
              ))}
            </Desplegable>
          ))}
          <select value={colorear} onChange={(e) => setColorear(e.target.value as Colorear)} aria-label="Ver por" className={SELECT}>
            <option value="etiqueta">Ver: etiquetas</option>
            <option value="fabricante">Ver: fabricante</option>
            <option value="grupo">Ver: segmento</option>
            <option value="ventas">Ver: ventas</option>
            <option value="abc">Ver: clasificación ABC</option>
            <option value="inventario">Ver: días de inventario</option>
          </select>
          <Desplegable etiqueta="Mueble" icono={<Ruler size={13} />} activos={medidasManual ? 1 : 0}>
            <div className="w-72 space-y-2 p-1 text-[11px] text-slate-500">
              <Opciones valor={medidas.mueble} opciones={[["gondola", "Góndola"], ["cabecera", "Cabecera"], ...(c.id === "refrescos" ? [["refrigerador", "Refrigerador"] as [Mueble, string]] : [])] as [Mueble, string][]}
                onCambio={(mueble) => setMedidas({ ...medidas, mueble, ancho: mueble === "cabecera" ? 120 : medidas.mueble === "cabecera" ? tipo.medidas.ancho : medidas.ancho })} />
              {([["ancho", "Ancho", 90, 480, 30], ["alto", "Alto", 120, 230, 5], ["fondo", "Fondo", 30, 70, 1], ["pisos", "Pisos", 2, 7, 1]] as const).map(([k, nombre, min, max, paso]) => (
                <label key={k} className="flex items-center gap-2">
                  <span className="w-10">{nombre}</span>
                  <input type="range" min={min} max={max} step={paso} value={medidas[k]} aria-label={nombre} onChange={(ev) => setMedidas({ ...medidas, [k]: Number(ev.target.value) })} className="flex-1 cursor-pointer accent-indigo-600" />
                  <b className="w-12 text-[12px] text-slate-700">{k === "pisos" ? medidas[k] : `${(medidas[k] / 100).toFixed(2)} m`}</b>
                </label>
              ))}
              {medidas.mueble === "refrigerador" && (
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={puertas} onChange={(ev) => setPuertas(ev.target.checked)} className="accent-indigo-600" /> Puertas de vidrio</label>
              )}
              {actual.repisas.length < medidas.pisos && <p className="text-amber-600">Con ese alto solo caben {actual.repisas.length} pisos.</p>}
              {medidasManual && <button onClick={() => setMedidas(null)} className="text-indigo-600">Volver al mueble de la sucursal</button>}
            </div>
          </Desplegable>
          {(hayFiltro || seleccion) && (
            <button onClick={() => { setFiltros({}); setSeleccion(null); }} className="flex h-9 items-center gap-1 rounded-xl px-2 text-[12px] text-rose-600 hover:bg-rose-50"><X size={13} /> Quitar filtros</button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Opciones valor={modo} opciones={[["general", "Planograma general"], ["propio", "El de esta sucursal"]]} onCambio={setModo} />
          <Opciones valor={dibujo} opciones={[["plano", "Planograma"], ["3d", "3D"]]} onCambio={setDibujo} />
          {dibujo === "3d" && <Opciones valor={vista} opciones={[["angulo", "En ángulo"], ["frente", "De frente"]]} onCambio={setVista} />}
          <div className="ml-auto flex gap-2">
            <button onClick={() => bajarCsv(`guia-${sucursal.nombre}-${c.id}.csv`, filasGuia(sucursal.nombre, c, actual))} className={BOTON}><ClipboardList size={14} /> Guía de acomodo</button>
            <button onClick={descargar} title="Descargar imagen" aria-label="Descargar imagen" className={BOTON}><Download size={15} /></button>
            <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : visor.current?.requestFullscreen())} title="Pantalla completa" aria-label="Pantalla completa" className={BOTON}><Maximize2 size={15} /></button>
          </div>
        </div>

        <div className="relative h-[max(480px,calc(100vh-200px))] rounded-xl bg-slate-50 [:fullscreen_&]:h-[calc(100vh-200px)]">
          {dibujo === "plano"
            ? <PlanogramaPlano acomodo={actual} resaltar={resaltar} tintes={tintes} fotos={fotos} onSeleccion={setSeleccion} capturar={capturar} />
            : <Anaquel3D acomodo={actual} vista={vista} puertas={puertas} resaltar={resaltar} tintes={tintes} fotos={fotos} onSeleccion={setSeleccion} capturar={capturar} />}
          {elegido && (
            <div className="absolute right-3 top-3 w-64 rounded-xl border border-slate-200 bg-white/95 p-3 text-[12px] text-slate-600 shadow-lg">
              <p className="text-[13px] font-bold text-slate-800">{nombreDe(elegido)}</p>
              <p style={{ color: c.fabricantes[elegido.fabricante].color }}>{c.fabricantes[elegido.fabricante].nombre}</p>
              <p className="mt-2">Precio {dinero(elegido.precio)} · clase {clases[elegido.id]}</p>
              <p>Vende {Math.round(unidades(elegido, local))} piezas por semana aquí</p>
              <p>Frentes: {actual.frentes[elegido.id] ?? 0} (general: {general.frentes[elegido.id] ?? 0})</p>
              <p>{actual.frentes[elegido.id] ? `Inventario para ${diasInventario(elegido, local, actual).toFixed(1)} días` : "No está en este planograma"}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2">
                <button onClick={() => darEspacio(elegido.id, 1)} className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 hover:border-indigo-300"><Plus size={12} /> Más espacio</button>
                <button onClick={() => darEspacio(elegido.id, -1)} className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 hover:border-indigo-300"><Minus size={12} /> Menos</button>
                <button onClick={() => alosOjos(elegido.id)} aria-pressed={cambios.aLosOjos.includes(elegido.id)} className={`col-span-2 flex items-center justify-center gap-1 rounded-lg border py-1.5 ${cambios.aLosOjos.includes(elegido.id) ? "border-amber-500 bg-amber-500 text-white" : "border-slate-200 hover:border-amber-400"}`}><Eye size={12} /> A la altura de los ojos</button>
                <label className="col-span-2 flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 py-1.5 hover:border-indigo-300">
                  <ImagePlus size={12} /> Cargar etiqueta de {elegido.marca}
                  <input type="file" accept="image/*" className="hidden" onChange={(ev) => subirEtiqueta(elegido.marca, ev.target.files?.[0])} />
                </label>
                {fotos[elegido.marca] && <button onClick={() => setFotos((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== elegido.marca)))} className="col-span-2 text-[11px] text-rose-600">Quitar la etiqueta cargada</button>}
              </div>
            </div>
          )}
          {parte && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-x-5 whitespace-nowrap rounded-2xl border border-slate-200 bg-white/95 px-5 py-2 text-[12px] text-slate-600 shadow-lg">
              <span><b className="text-[18px] text-indigo-700">{pct(parte.anaquel)}</b> del anaquel</span>
              <span><b className="text-[18px] text-emerald-600">{pct(parte.ventas)}</b> de las ventas</span>
              <span>{parte.repisas.length ? `Repisa ${parte.repisas.join(", ")}` : "Sin espacio en este anaquel"}</span>
            </div>
          )}
          {leyenda.length > 0 && (
            <div className="pointer-events-none absolute bottom-3 left-3 space-y-1 rounded-xl border border-slate-200 bg-white/95 p-2.5 text-[11px] text-slate-600 shadow">
              {leyenda.map(([color, nombre]) => (
                <p key={nombre} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />{nombre}</p>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 divide-slate-100 rounded-xl bg-slate-50 sm:grid-cols-3 xl:grid-cols-6 xl:divide-x">
          {indicadores.map(([titulo, valor, nota]) => (
            <div key={titulo} className="px-3 py-1.5">
              <p className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-400">{titulo}</p>
              <p className="text-[17px] leading-tight text-slate-800">{valor}</p>
              <p className="truncate text-[10px] text-slate-400">{nota}</p>
            </div>
          ))}
        </div>
      </div>

      <Tarjeta titulo={`Qué cambia en ${sucursal.nombre}`} subtitulo={`Contra el planograma general de ${tipo.nombre.toLowerCase()} · los números son frentes`} icono={Store} acento="verde">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cambiosVista.map(([titulo, lista, sube]) => (
            <div key={titulo} className="rounded-xl border border-slate-200 p-3">
              <p className={`mb-1.5 flex items-center gap-1 text-[12px] font-bold ${sube ? "text-emerald-700" : "text-rose-700"}`}>{sube ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{titulo} ({lista.length})</p>
              {lista.slice(0, 5).map((d) => (
                <button key={d.p.id} onClick={() => { setSeleccion(d.p.id); setModo(d.despues ? "propio" : "general"); visor.current?.scrollIntoView({ behavior: "smooth" }); }} className="flex w-full justify-between gap-2 rounded px-1 py-0.5 text-left text-[11px] text-slate-600 hover:bg-slate-50">
                  <span className="truncate">{nombreDe(d.p)}</span>
                  <b className="whitespace-nowrap text-slate-800">{d.antes} → {d.despues}</b>
                </button>
              ))}
              {!lista.length && <p className="text-[11px] text-slate-400">Sin cambios</p>}
            </div>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Cómo se arma el planograma" subtitulo="Las decisiones, en el orden en que las toma el comprador" icono={ListOrdered}>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Surtido", `Con las ventas de la sucursal se ordenan los productos en A, B y C. Aquí caben ${r.surtido} de ${c.productos.length}.`],
            ["Segmento", `Bloques de izquierda a derecha: ${c.grupos.map((g) => g.nombre.toLowerCase()).join(", ")}.`],
            ["Altura", "Cada repisa es un tamaño: lo pesado abajo y lo individual a la altura de los ojos."],
            ["Marca", "Cada producto tiene un solo lugar, junto a su sabor o variedad y su marca."],
            ["Frentes", "Primero, que nada se agote antes de 3 días; el espacio restante, según la venta."],
          ].map(([titulo, texto], i) => (
            <li key={titulo} className="rounded-xl bg-slate-50 p-3">
              <p className="flex items-center gap-2 text-[12px] font-bold text-slate-800"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] text-white">{i + 1}</span>{titulo}</p>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">{texto}</p>
            </li>
          ))}
        </ol>
      </Tarjeta>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Tarjeta titulo="Ajustar a mano" subtitulo="Espacio por segmento" icono={SlidersHorizontal} acento="naranja">
          <div className="space-y-4">
            {c.grupos.map((g) => (
              <label key={g.id} className="block">
                <span className="flex items-baseline justify-between text-[12px] text-slate-700">
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: g.color }} />{g.nombre}</span>
                  <b className="text-[14px]">{mezcla[g.id]} %</b>
                </span>
                <input type="range" min={0} max={100} value={mezcla[g.id]} aria-label={g.nombre} style={{ accentColor: g.color }} className="mt-1 w-full cursor-pointer" onChange={(ev) => { setAjuste(ajustarMezcla(mezcla, g.id, Number(ev.target.value))); setModo("propio"); }} />
                <span className="block text-[10px] text-slate-400">En ventas pesa {sugerida[g.id]} %</span>
              </label>
            ))}
            <button onClick={() => { setAjuste(null); setCambios(SIN_CAMBIOS); setModo("propio"); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2 text-[12px] font-medium text-white hover:bg-indigo-700">
              <RotateCcw size={14} /> Volver al cálculo automático
            </button>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Producto por producto" subtitulo={`${filtrados.length} productos · toca un renglón para ubicarlo`} icono={Package} acento="turquesa">
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[760px] text-[12px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-slate-400">
                  {["Producto", "ABC", "Piezas por semana", "Parte de la venta", "Frentes general", "Frentes aquí", "Días de inventario", "Qué hacer"].map((t) => <th key={t} className="px-2 py-2 font-bold">{t}</th>)}
                </tr>
              </thead>
              <tbody>
                {[...filtrados].sort((a, b) => venta(b, local) - venta(a, local)).map((p) => {
                  const aqui = propio.frentes[p.id] ?? 0;
                  const dias = diasInventario(p, local, propio);
                  const accion = !aqui ? ["Retirar de esta tienda", "text-rose-600"] : dias < 3 ? ["Surtir más seguido", "text-amber-600"] : clases[p.id] === "C" && dias > 14 ? ["Revisar si se queda", "text-slate-500"] : ["Mantener", "text-slate-400"];
                  return (
                    <tr key={p.id} onClick={() => setSeleccion(seleccion === p.id ? null : p.id)} className={`cursor-pointer border-b border-slate-100 ${seleccion === p.id ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                      <td className="px-2 py-2 text-slate-800">{nombreDe(p)}</td>
                      <td className="px-2 py-2 font-bold" style={{ color: ABC[clases[p.id]] }}>{clases[p.id]}</td>
                      <td className="px-2 py-2">{Math.round(unidades(p, local))}</td>
                      <td className="px-2 py-2">{((100 * venta(p, local)) / totalVenta).toFixed(1)} %</td>
                      <td className="px-2 py-2">{general.frentes[p.id] ?? 0}</td>
                      <td className="px-2 py-2 font-semibold">{aqui}</td>
                      <td className="px-2 py-2">{aqui ? dias.toFixed(1) : "—"}</td>
                      <td className={`px-2 py-2 font-medium ${accion[1]}`}>{accion[0]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">La venta estimada es una simulación para la demostración: considera el espacio asignado, la altura y la venta que se pierde cuando un producto se agota o no está.</p>
        </Tarjeta>
      </div>
    </>
  );
}

function Todas({ categoria: c, temporada, sucursales, onAbrir }: { categoria: Categoria; temporada: Escenario; sucursales: Sucursal[]; onAbrir: (id: number) => void }) {
  const [zona, setZona] = useState("");
  const [tipo, setTipo] = useState("");
  const filas = useMemo(
    () =>
      sucursales.map((s) => {
        const x = calcular(c, temporada, s);
        const antes = resumir(x.general, x.general, x.local);
        const despues = resumir(x.propio, x.general, x.local);
        const estrella = [...c.productos].sort((a, b) => venta(b, x.local) - venta(a, x.local))[0];
        const cambiados = c.productos.filter((p) => (x.general.frentes[p.id] ?? 0) !== (x.propio.frentes[p.id] ?? 0)).length;
        return { s, ...x, despues, estrella, cambiados, mejora: (100 * (despues.ventaSemana - antes.ventaSemana)) / antes.ventaSemana };
      }),
    [c, temporada, sucursales],
  );
  const visibles = filas.filter((f) => (!zona || f.s.zona === zona) && (!tipo || f.s.tipo === tipo));
  const total = visibles.reduce((a, f) => a + f.despues.ventaSemana, 0);
  const promedio = visibles.reduce((a, f) => a + f.mejora, 0) / Math.max(1, visibles.length);

  return (
    <Tarjeta titulo={`${visibles.length} sucursales, cada una con su planograma`} subtitulo={`Venta estimada ${dinero(total)} a la semana · ${promedio >= 0 ? "+" : ""}${promedio.toFixed(1)} % contra usar un planograma general`} icono={LayoutGrid}
      derecha={
        <div className="flex flex-wrap justify-end gap-2">
          <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Zona" className={SELECT}>
            <option value="">Todas las zonas</option>
            {[...new Set(sucursales.map((s) => s.zona))].map((z) => <option key={z}>{z}</option>)}
          </select>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo de tienda" className={SELECT}>
            <option value="">Todos los tipos</option>
            {c.tiendas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
          <button onClick={() => bajarCsv(`guias-${c.id}.csv`, visibles.flatMap((f) => filasGuia(f.s.nombre, c, f.propio)))} className={BOTON}><ClipboardList size={14} /> Descargar todas las guías</button>
        </div>
      }>
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full min-w-[900px] text-[12px]">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-slate-400">
              {["Sucursal", "Zona", "Tipo", "Reparto del anaquel", "Producto estrella", "Surtido", "Productos distintos al general", "Mejora estimada"].map((t) => <th key={t} className="px-2 py-2 font-bold">{t}</th>)}
            </tr>
          </thead>
          <tbody>
            {visibles.map((f) => (
              <tr key={f.s.id} onClick={() => onAbrir(f.s.id)} className="cursor-pointer border-b border-slate-100 hover:bg-indigo-50/60">
                <td className="px-2 py-2 font-medium text-indigo-700">{f.s.nombre}</td>
                <td className="px-2 py-2">{f.s.zona}</td>
                <td className="px-2 py-2">{f.tipo.nombre}</td>
                <td className="px-2 py-2">
                  <span className="flex h-3 w-44 overflow-hidden rounded">
                    {c.grupos.map((g) => <i key={g.id} title={`${g.nombre} ${f.sugerida[g.id]} %`} style={{ width: `${f.sugerida[g.id]}%`, background: g.color }} />)}
                  </span>
                </td>
                <td className="px-2 py-2">{nombreDe(f.estrella)}</td>
                <td className="px-2 py-2">{f.despues.surtido}</td>
                <td className="px-2 py-2">{f.cambiados}</td>
                <td className={`px-2 py-2 font-semibold ${f.mejora >= 0 ? "text-emerald-600" : "text-slate-500"}`}>{f.mejora >= 0 ? "+" : ""}{f.mejora.toFixed(1)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 text-[11px] text-slate-500">
        {c.grupos.map((g) => <span key={g.id} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: g.color }} />{g.nombre}</span>)}
      </p>
    </Tarjeta>
  );
}
