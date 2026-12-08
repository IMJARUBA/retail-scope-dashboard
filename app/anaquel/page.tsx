"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Boxes, CheckCircle2, ClipboardList, Download, Eye, ImagePlus, LayoutGrid, Maximize2, Minus, Package, Plus, RotateCcw, Ruler, ShoppingCart, SlidersHorizontal, X } from "lucide-react";
import { Kpi, Pagina, Tarjeta } from "@/components/ui";
import type { Vista } from "@/components/Anaquel3D";
import { CATEGORIAS, SIN_CAMBIOS, ZONAS, acomodar, ajustarMezcla, diasInventario, mezclaSugerida, participacion, resumir, unidades, venta, type Cambios, type Categoria, type Medidas, type Mezcla, type Mueble, type Producto } from "@/lib/anaquel";
import { dinero } from "@/lib/formato";

const Anaquel3D = dynamic(() => import("@/components/Anaquel3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />,
});

const pct = (n: number) => `${n.toLocaleString("es-MX", { maximumFractionDigits: 0 })} %`;

type Colorear = "etiqueta" | "fabricante" | "grupo" | "ventas" | "inventario";
type Filtro = "fabricante" | "grupo" | "tamano" | "marca" | "variedad";
const CALOR = ["#94a3b8", "#38bdf8", "#22c55e", "#f59e0b", "#dc2626"]; // de menos a más venta
const INVENTARIO = [["#dc2626", "Se agota en menos de 3 días"], ["#f59e0b", "De 3 a 5 días"], ["#16a34a", "Más de 5 días"]];

function Opciones<T extends string | number>({ valor, opciones, onCambio }: { valor: T; opciones: [T, string][]; onCambio: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
      {opciones.map(([v, nombre]) => (
        <button key={v} onClick={() => onCambio(v)} aria-pressed={valor === v} className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition ${valor === v ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

export default function PaginaAnaquel() {
  const [id, setId] = useState(CATEGORIAS[0].id);
  const categoria = CATEGORIAS.find((c) => c.id === id)!;
  return (
    <Pagina titulo="Anaquel en 3D" descripcion={categoria.descripcion} etiqueta="Demostración · datos y marcas ficticios">
      <Opciones valor={id} opciones={CATEGORIAS.map((c) => [c.id, c.nombre] as [string, string])} onCambio={setId} />
      <Planograma key={id} categoria={categoria} />
    </Pagina>
  );
}

function Planograma({ categoria: c }: { categoria: Categoria }) {
  const [modo, setModo] = useState<"hoy" | "propuesta">("propuesta");
  const [escenarioId, setEscenario] = useState(c.escenarios[0].id);
  const [ajuste, setAjuste] = useState<Mezcla | null>(null); // null = seguir la sugerencia del mercado
  const [medidas, setMedidas] = useState<Medidas>(c.medidas);
  const [puertas, setPuertas] = useState(true);
  const [cambios, setCambios] = useState<Cambios>(SIN_CAMBIOS);
  const [fotos, setFotos] = useState<Record<string, HTMLImageElement>>({});
  const [vista, setVista] = useState<Vista>("angulo");
  const [colorear, setColorear] = useState<Colorear>("etiqueta");
  const [filtros, setFiltros] = useState<Partial<Record<Filtro, string[]>>>({});
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const capturar = useRef<(() => string) | null>(null);
  const visor = useRef<HTMLDivElement>(null);

  const escenario = c.escenarios.find((e) => e.id === escenarioId)!;
  const sugerida = useMemo(() => mezclaSugerida(c, escenario), [c, escenario]);
  const mezcla = ajuste ?? sugerida;
  const hoy = useMemo(() => acomodar(c, escenario, c.mezclaHoy, medidas, "hoy"), [c, escenario, medidas]);
  const propuesta = useMemo(() => acomodar(c, escenario, mezcla, medidas, "mercado", cambios), [c, escenario, mezcla, medidas, cambios]);
  const actual = modo === "hoy" ? hoy : propuesta;
  const r = resumir(actual, hoy, escenario);
  const base = resumir(hoy, hoy, escenario);

  // ---------- Filtros: lo que cumple queda a color; lo demás, en gris ----------
  const nombreDe = (f: Filtro, v: string) => (f === "fabricante" ? c.fabricantes[v].nombre : f === "grupo" ? c.grupos.find((g) => g.id === v)!.nombre : v);
  const listaFiltros: [Filtro, string][] = [
    ["fabricante", "Fabricante"],
    ["grupo", c.nombreGrupo],
    ["tamano", "Tamaño"],
    c.id === "refrescos" ? ["marca", "Marca"] : ["variedad", "Variedad"],
  ];
  const activos = Object.entries(filtros).filter(([, v]) => v.length) as [Filtro, string[]][];
  const cumple = (p: Producto) => activos.every(([f, vals]) => vals.includes(p[f]));
  const filtrados = useMemo(() => c.productos.filter(cumple), [c, filtros]); // eslint-disable-line react-hooks/exhaustive-deps
  const resaltar = useMemo(() => (seleccion ? new Set([seleccion]) : activos.length ? new Set(filtrados.map((p) => p.id)) : null), [seleccion, filtrados]); // eslint-disable-line react-hooks/exhaustive-deps
  const alternar = (f: Filtro, v: string) => {
    setSeleccion(null);
    setFiltros((x) => ({ ...x, [f]: x[f]?.includes(v) ? x[f].filter((y) => y !== v) : [...(x[f] ?? []), v] }));
  };

  // ---------- Ver por color ----------
  const tintes = useMemo(() => {
    if (colorear === "etiqueta") return null;
    const orden = [...c.productos].sort((a, b) => venta(a, escenario) - venta(b, escenario)).map((p) => p.id);
    return Object.fromEntries(
      c.productos.map((p) => {
        const dias = diasInventario(p, escenario, actual);
        const color =
          colorear === "fabricante" ? c.fabricantes[p.fabricante].color
          : colorear === "grupo" ? c.grupos.find((g) => g.id === p.grupo)!.color
          : colorear === "ventas" ? CALOR[Math.floor((orden.indexOf(p.id) / orden.length) * CALOR.length)]
          : INVENTARIO[dias < 3 ? 0 : dias < 5 ? 1 : 2][0];
        return [p.id, color];
      }),
    );
  }, [c, colorear, escenario, actual]);

  const leyenda: string[][] =
    colorear === "fabricante" ? Object.values(c.fabricantes).map((f) => [f.color, f.nombre])
    : colorear === "grupo" ? c.grupos.map((g) => [g.color, g.nombre])
    : colorear === "ventas" ? [[CALOR[0], "Vende poco"], [CALOR[2], "Intermedio"], [CALOR[4], "Vende mucho"]]
    : colorear === "inventario" ? INVENTARIO
    : [];

  // Fabricante en foco: el que se filtró o, si no, el nuestro
  const foco = filtros.fabricante?.length === 1 ? filtros.fabricante[0] : c.nuestro;
  const delFoco = new Set(c.productos.filter((p) => p.fabricante === foco).map((p) => p.id));
  const parteFoco = participacion(actual, escenario, delFoco);
  const parte = resaltar ? participacion(actual, escenario, resaltar) : null;
  const elegido = c.productos.find((p) => p.id === seleccion);
  const totalVenta = c.productos.reduce((a, p) => a + venta(p, escenario), 0);

  const descargar = () => {
    const url = capturar.current?.();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `anaquel-${c.id}.png`;
    a.click();
  };

  const darEspacio = (id: string, paso: number) => {
    setCambios((x) => ({ ...x, espacio: { ...x.espacio, [id]: Math.max(-4, Math.min(5, (x.espacio[id] ?? 0) + paso)) } }));
    setModo("propuesta");
  };
  const alosOjos = (id: string) => {
    setCambios((x) => ({ ...x, aLosOjos: x.aLosOjos.includes(id) ? x.aLosOjos.filter((y) => y !== id) : [...x.aLosOjos, id] }));
    setModo("propuesta");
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
  const cambiarMueble = (mueble: Mueble) =>
    setMedidas((m) => ({ ...m, mueble, ancho: mueble === "cabecera" ? 120 : m.mueble === "cabecera" ? c.medidas.ancho : m.ancho }));

  // Guía de acomodo para el personal de tienda: qué va en cada repisa, de izquierda a derecha
  const guia = () => {
    const filas = [["Repisa (de arriba abajo)", "Altura", "Posición", "Fabricante", "Marca", "Producto", "Frentes", "Apiladas", "De fondo", "Piezas", "Precio"]];
    [...actual.repisas].map((r, nivel) => ({ r, nivel })).reverse().forEach(({ r, nivel }, i) => {
      const fila = actual.columnas.filter((x) => x.nivel === nivel).sort((a, b) => a.x - b.x);
      let pos = 1;
      for (let k = 0; k < fila.length; ) {
        let j = k;
        while (j + 1 < fila.length && fila[j + 1].p.id === fila[k].p.id) j++;
        const { p, apilado } = fila[k];
        const n = j - k + 1;
        const fondo = actual.profundidad(p);
        filas.push([String(i + 1), ZONAS[r.zona].nombre, String(pos++), c.fabricantes[p.fabricante].nombre, p.marca, p.nombre, String(n), String(apilado), String(fondo), String(n * apilado * fondo), p.precio.toFixed(2)]);
        k = j + 1;
      }
    });
    const csv = "\ufeff" + filas.map((f) => f.map((x) => `"${x.replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `guia-de-acomodo-${c.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const ojosArriba = [...c.productos].sort((a, b) => venta(b, escenario) - venta(a, escenario))
    .find((p) => actual.columnas.some((x) => x.p.id === p.id && actual.repisas[x.nivel].zona === "ojos"));
  const reglas = [
    ["Visibilidad estratégica", ojosArriba ? `${ojosArriba.nombre} está a la altura de los ojos.` : "Este mueble no llega a la altura de los ojos."],
    ["Etiquetado claro", "Precio y nombre en el filo, debajo de cada producto."],
    ["Accesibilidad", "Lo pesado va abajo y cada pieza se puede tomar sin mover otra."],
    ["Organización por categoría", `Bloques verticales por ${c.nombreGrupo.toLowerCase()} y, dentro, por marca.`],
    ["Orden e inventario", r.riesgo ? `${r.riesgo} producto(s) no alcanzan para 3 días: surtir más seguido.` : "Todos los productos alcanzan para 3 días o más."],
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo={`Anaquel de ${c.fabricantes[foco].nombre}`} valor={pct(parteFoco.anaquel)} nota={`En el mercado vende ${pct(parteFoco.ventas)}`} icono={LayoutGrid} acento="azul" />
        <Kpi titulo="Venta semanal por tienda" valor={dinero(r.ventaSemana)} variacion={modo === "propuesta" ? (100 * (r.ventaSemana - base.ventaSemana)) / base.ventaSemana : undefined} nota={modo === "propuesta" ? `Hoy: ${dinero(base.ventaSemana)}` : "Anaquel actual"} icono={ShoppingCart} acento="verde" />
        <Kpi titulo="Pueden agotarse" valor={String(r.riesgo)} nota={modo === "propuesta" ? `Hoy: ${base.riesgo} · menos de 3 días` : "Menos de 3 días de inventario"} icono={AlertTriangle} acento="ambar" />
        <Kpi titulo={`${c.pieza} en el anaquel`} valor={r.piezas.toLocaleString("es-MX")} nota={`${r.frentes} frentes`} icono={Boxes} acento="violeta" />
      </div>

      <div ref={visor} className="overflow-y-auto [&:fullscreen]:bg-slate-50 [&:fullscreen]:p-4">
        <Tarjeta titulo="Anaquel" subtitulo="Arrastra para girar, acerca con la rueda y toca un producto para ver su detalle" icono={Package}
          derecha={
            <div className="flex flex-wrap justify-end gap-2">
              <Opciones valor={modo} opciones={[["hoy", "Como está hoy"], ["propuesta", "Propuesta"]]} onCambio={setModo} />
              <Opciones valor={vista} opciones={[["angulo", "En ángulo"], ["frente", "De frente"]]} onCambio={setVista} />
              <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : visor.current?.requestFullscreen())} title="Pantalla completa" aria-label="Pantalla completa" className="rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:border-indigo-200 hover:text-indigo-600">
                <Maximize2 size={15} />
              </button>
              <button onClick={guia} className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[12px] text-slate-600 hover:border-indigo-200 hover:text-indigo-600">
                <ClipboardList size={14} /> Guía de acomodo
              </button>
              <button onClick={descargar} title="Descargar imagen" aria-label="Descargar imagen" className="rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:border-indigo-200 hover:text-indigo-600">
                <Download size={15} />
              </button>
            </div>
          }>
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-slate-400"><Ruler size={13} /> Mueble</span>
            <Opciones valor={medidas.mueble} opciones={[["gondola", "Góndola"], ["cabecera", "Cabecera"], ...(c.id === "refrescos" ? [["refrigerador", "Refrigerador"] as [Mueble, string]] : [])] as [Mueble, string][]} onCambio={cambiarMueble} />
            {([["ancho", "Ancho", 90, 480, 30], ["alto", "Alto", 120, 230, 5], ["fondo", "Fondo", 30, 70, 2], ["pisos", "Pisos", 2, 7, 1]] as const).map(([k, nombre, min, max, paso]) => (
              <label key={k} className="flex items-center gap-2">
                {nombre}
                <input type="range" min={min} max={max} step={paso} value={medidas[k]} aria-label={nombre} onChange={(ev) => setMedidas((m) => ({ ...m, [k]: Number(ev.target.value) }))} className="w-24 cursor-pointer accent-indigo-600" />
                <b className="w-12 text-[12px] text-slate-700">{k === "pisos" ? medidas[k] : `${(medidas[k] / 100).toFixed(2)} m`}</b>
              </label>
            ))}
            {medidas.mueble === "refrigerador" && (
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={puertas} onChange={(ev) => setPuertas(ev.target.checked)} className="accent-indigo-600" /> Puertas</label>
            )}
            {actual.repisas.length < medidas.pisos && <span className="text-amber-600">Con ese alto solo caben {actual.repisas.length} pisos.</span>}
          </div>

          <div className="mb-3 space-y-1.5">
            {listaFiltros.map(([f, titulo]) => (
              <div key={f} className="flex flex-wrap items-center gap-1.5">
                <span className="w-20 text-[10px] font-bold uppercase tracking-wider text-slate-400">{titulo}</span>
                {[...new Set(c.productos.map((p) => p[f]))].map((v) => {
                  const on = filtros[f]?.includes(v);
                  const punto = f === "fabricante" ? c.fabricantes[v].color : f === "grupo" ? c.grupos.find((g) => g.id === v)!.color : null;
                  return (
                    <button key={v} onClick={() => alternar(f, v)} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 text-slate-600 hover:border-indigo-300"}`}>
                      {punto && <i className="h-2 w-2 rounded-full" style={{ background: punto }} />}
                      {nombreDe(f, v)}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="w-20 text-[10px] font-bold uppercase tracking-wider text-slate-400">Ver por</span>
              <Opciones valor={colorear} opciones={[["etiqueta", "Etiqueta"], ["fabricante", "Fabricante"], ["grupo", c.nombreGrupo], ["ventas", "Ventas"], ["inventario", "Inventario"]]} onCambio={setColorear} />
              <span className="ml-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Temporada</span>
              <select value={escenarioId} onChange={(e) => { setEscenario(e.target.value); setAjuste(null); }} className="h-8 rounded-xl border border-indigo-200 bg-indigo-50/60 px-2 text-[12px] text-indigo-700">
                {c.escenarios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
              {(activos.length > 0 || seleccion) && (
                <button onClick={() => { setFiltros({}); setSeleccion(null); }} className="ml-auto flex items-center gap-1 rounded-full border border-rose-200 px-2.5 py-1 text-[11px] text-rose-600 hover:bg-rose-50">
                  <X size={12} /> Quitar filtros
                </button>
              )}
            </div>
          </div>

          <div className="relative h-[clamp(420px,68vh,640px)] [:fullscreen_&]:h-[calc(100vh-280px)]">
            <Anaquel3D acomodo={actual} vista={vista} puertas={puertas} resaltar={resaltar} tintes={tintes} fotos={fotos} onSeleccion={setSeleccion} capturar={capturar} />
            {elegido && (
              <div className="absolute left-3 top-3 w-64 rounded-xl border border-slate-200 bg-white/95 p-3 text-[12px] text-slate-600 shadow-lg">
                <p className="text-[13px] font-bold text-slate-800">{c.id === "refrescos" ? elegido.nombre : `${elegido.marca} · ${elegido.nombre}`}</p>
                <p style={{ color: c.fabricantes[elegido.fabricante].color }}>{c.fabricantes[elegido.fabricante].nombre}</p>
                <p className="mt-2">Precio: {dinero(elegido.precio)}</p>
                <p>Vende {Math.round(unidades(elegido, escenario))} piezas por semana</p>
                <p>Frentes: {actual.frentes[elegido.id] ?? 0}</p>
                <p>Inventario para {diasInventario(elegido, escenario, actual).toFixed(1)} días ({actual.piezas[elegido.id] ?? 0} piezas)</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2">
                  <button onClick={() => darEspacio(elegido.id, 1)} className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 hover:border-indigo-300"><Plus size={12} /> Más espacio</button>
                  <button onClick={() => darEspacio(elegido.id, -1)} className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 hover:border-indigo-300"><Minus size={12} /> Menos</button>
                  <button onClick={() => alosOjos(elegido.id)} aria-pressed={cambios.aLosOjos.includes(elegido.id)} className={`col-span-2 flex items-center justify-center gap-1 rounded-lg border py-1.5 ${cambios.aLosOjos.includes(elegido.id) ? "border-amber-500 bg-amber-500 text-white" : "border-slate-200 hover:border-amber-400"}`}><Eye size={12} /> A la altura de los ojos</button>
                  <label className="col-span-2 flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 py-1.5 hover:border-indigo-300">
                    <ImagePlus size={12} /> Cargar etiqueta de {elegido.marca}
                    <input type="file" accept="image/*" className="hidden" onChange={(ev) => subirEtiqueta(elegido.marca, ev.target.files?.[0])} />
                  </label>
                  {fotos[elegido.marca] && <button onClick={() => setFotos(({ [elegido.marca]: _, ...x }) => x)} className="col-span-2 text-[11px] text-rose-600">Quitar la etiqueta cargada</button>}
                </div>
              </div>
            )}
            {parte && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-x-5 gap-y-1 whitespace-nowrap rounded-2xl border border-slate-200 bg-white/95 px-5 py-2.5 text-[12px] text-slate-600 shadow-lg">
                <span><b className="text-[18px] text-indigo-700">{pct(parte.anaquel)}</b> del anaquel</span>
                <span><b className="text-[18px] text-emerald-600">{pct(parte.ventas)}</b> de las ventas</span>
                <span>{parte.repisas.length ? `Repisa ${parte.repisas.join(", ")} (de arriba abajo)` : "Sin espacio en este anaquel"}</span>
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
        </Tarjeta>
      </div>

      <Tarjeta titulo="Reglas de una exhibición que vende" subtitulo={modo === "propuesta" ? "Así las cumple la propuesta" : "Cambia a «Propuesta» para ver cómo se cumplen"} icono={CheckCircle2} acento="verde">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {reglas.map(([titulo, texto]) => (
            <div key={titulo} className={`rounded-xl border p-3 ${modo === "propuesta" ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200 opacity-60"}`}>
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-slate-800"><CheckCircle2 size={14} className={modo === "propuesta" ? "text-emerald-600" : "text-slate-300"} />{titulo}</p>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">{modo === "propuesta" ? texto : "Hoy no se toma en cuenta de forma sistemática."}</p>
            </div>
          ))}
        </div>
      </Tarjeta>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Tarjeta titulo="Arma tu propuesta" subtitulo="Reparte el frente del anaquel" icono={SlidersHorizontal} acento="naranja">
          <div className="space-y-4">
            {c.grupos.map((g) => (
              <label key={g.id} className="block">
                <span className="flex items-baseline justify-between text-[12px] text-slate-700">
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: g.color }} />{g.nombre}</span>
                  <b className="text-[14px]">{mezcla[g.id]} %</b>
                </span>
                <input type="range" min={0} max={100} value={mezcla[g.id]} aria-label={g.nombre} style={{ accentColor: g.color }} className="mt-1 w-full cursor-pointer"
                  onChange={(ev) => { setAjuste(ajustarMezcla(mezcla, g.id, Number(ev.target.value))); setModo("propuesta"); }} />
                <span className="block text-[10px] text-slate-400">Hoy {c.mezclaHoy[g.id]} % · el mercado sugiere {sugerida[g.id]} %</span>
              </label>
            ))}
            <button onClick={() => { setAjuste(null); setCambios(SIN_CAMBIOS); setModo("propuesta"); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2 text-[12px] font-medium text-white hover:bg-indigo-700">
              <RotateCcw size={14} /> Usar la sugerencia del mercado
            </button>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Producto por producto" subtitulo={`${filtrados.length} productos · toca un renglón para ubicarlo en el anaquel`} icono={LayoutGrid} acento="turquesa">
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[720px] text-[12px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-slate-400">
                  {["Producto", "Fabricante", "Parte del mercado", "Frentes hoy", "Propuestos", "Días de inventario", "Qué hacer"].map((t) => <th key={t} className="px-2 py-2 font-bold">{t}</th>)}
                </tr>
              </thead>
              <tbody>
                {[...filtrados].sort((a, b) => venta(b, escenario) - venta(a, escenario)).map((p) => {
                  const antes = hoy.frentes[p.id] ?? 0;
                  const despues = propuesta.frentes[p.id] ?? 0;
                  const dias = diasInventario(p, escenario, propuesta);
                  const accion = !despues ? ["Sin espacio", "text-rose-600"] : dias < 3 ? ["Surtir más seguido", "text-amber-600"] : despues > antes ? ["Dar más espacio", "text-emerald-600"] : despues < antes ? ["Reducir espacio", "text-slate-500"] : ["Mantener", "text-slate-400"];
                  return (
                    <tr key={p.id} onClick={() => setSeleccion(seleccion === p.id ? null : p.id)} className={`cursor-pointer border-b border-slate-100 ${seleccion === p.id ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                      <td className="px-2 py-2 text-slate-800">{c.id === "refrescos" ? p.nombre : `${p.marca} · ${p.nombre}`}</td>
                      <td className="px-2 py-2" style={{ color: c.fabricantes[p.fabricante].color }}>{c.fabricantes[p.fabricante].nombre}</td>
                      <td className="px-2 py-2">{((100 * venta(p, escenario)) / totalVenta).toFixed(1)} %</td>
                      <td className="px-2 py-2">{antes}</td>
                      <td className="px-2 py-2 font-semibold">{despues}</td>
                      <td className="px-2 py-2">{dias.toFixed(1)}</td>
                      <td className={`px-2 py-2 font-medium ${accion[1]}`}>{accion[0]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">La venta estimada es una simulación para la demostración: considera el espacio asignado y la venta que se pierde cuando un producto se agota.</p>
        </Tarjeta>
      </div>
    </>
  );
}
