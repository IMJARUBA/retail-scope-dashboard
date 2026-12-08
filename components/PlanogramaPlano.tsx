"use client";

import { useEffect, useMemo, useRef } from "react";
import { dibujoPlano } from "@/components/envases3d";
import { BASE_MUEBLE, type Acomodo } from "@/lib/anaquel";

// Planograma de frente, como lo recibe la tienda. Unidades del dibujo = centímetros.

const IZQ = 24; // espacio para el número y el formato de cada repisa
const ARRIBA = 20; // letreros de segmento

export default function PlanogramaPlano({
  acomodo,
  resaltar,
  tintes,
  fotos,
  onSeleccion,
  capturar,
}: {
  acomodo: Acomodo;
  resaltar: Set<string> | null;
  tintes: Record<string, string> | null;
  fotos: Record<string, HTMLImageElement>;
  onSeleccion: (id: string | null) => void;
  capturar: React.RefObject<(() => string | Promise<string>) | null>;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const { categoria: c, medidas, repisas, columnas, bloques } = acomodo;
  const techo = repisas.length ? repisas[repisas.length - 1].y + repisas[repisas.length - 1].alto : medidas.alto;
  const alto = Math.max(medidas.alto, techo);
  const ancho = medidas.ancho;
  const y = (cm: number) => ARRIBA + alto - cm; // el piso queda abajo

  const imagenes = useMemo(() => {
    const salida: Record<string, string> = {};
    for (const col of columnas) {
      const p = col.p;
      if (salida[p.id]) continue;
      const tinte = tintes?.[p.id];
      salida[p.id] = dibujoPlano(p, tinte ?? p.color, resaltar !== null && !resaltar.has(p.id), tinte ? undefined : fotos[p.marca]);
    }
    return salida;
  }, [columnas, resaltar, tintes, fotos]);

  // Frentes contiguos de un mismo producto = una posición
  const posiciones = useMemo(() => {
    return repisas.map((_, nivel) => {
      const fila = columnas.filter((x) => x.nivel === nivel).sort((a, b) => a.x - b.x);
      const grupos: (typeof fila)[] = [];
      for (const col of fila) {
        const ultimo = grupos[grupos.length - 1];
        if (ultimo && ultimo[0].p.id === col.p.id) ultimo.push(col);
        else grupos.push([col]);
      }
      return grupos;
    });
  }, [columnas, repisas]);

  useEffect(() => {
    // Imagen descargable del planograma
    capturar.current = () =>
      new Promise<string>((listo, falla) => {
        const copia = svg.current!.cloneNode(true) as SVGSVGElement;
        const w = (ancho + IZQ + 6) * 6;
        const h = (alto + ARRIBA + 6) * 6;
        copia.setAttribute("width", String(w));
        copia.setAttribute("height", String(h));
        const img = new Image();
        img.onload = () => {
          const lienzo = document.createElement("canvas");
          lienzo.width = w;
          lienzo.height = h;
          const d = lienzo.getContext("2d")!;
          d.fillStyle = "#ffffff";
          d.fillRect(0, 0, w, h);
          d.drawImage(img, 0, 0);
          listo(lienzo.toDataURL("image/png"));
        };
        img.onerror = falla;
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`;
      });
  }, [capturar, ancho, alto]);

  let posicion = 0;
  return (
    <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${ancho + IZQ + 6} ${alto + ARRIBA + 6}`} className="h-full w-full select-none" style={{ fontFamily: "Arial, sans-serif" }} onClick={() => onSeleccion(null)} role="img" aria-label="Planograma de frente">
      {/* Segmentos */}
      {bloques.map((b) => {
        const g = c.grupos.find((x) => x.id === b.id)!;
        if (b.ancho < 4) return null;
        return (
          <g key={b.id}>
            <title>{`${g.nombre}: ${Math.round((100 * b.ancho) / ancho)} % del anaquel`}</title>
            <rect x={IZQ + b.x + 0.4} y={2} width={b.ancho - 0.8} height={13} rx={2} fill={g.color} />
            <text x={IZQ + b.x + b.ancho / 2} y={8} fontSize={Math.min(5.2, (b.ancho / g.nombre.length) * 1.6)} fontWeight="bold" fill="#fff" textAnchor="middle">{g.nombre}</text>
            <text x={IZQ + b.x + b.ancho / 2} y={13.2} fontSize={Math.min(3.8, b.ancho / 3.4)} fill="#fff" textAnchor="middle">{Math.round((100 * b.ancho) / ancho)} %</text>
          </g>
        );
      })}
      <rect x={IZQ} y={y(alto)} width={ancho} height={alto} fill="#ffffff" stroke="#94a3b8" strokeWidth={0.5} />
      <rect x={IZQ} y={y(BASE_MUEBLE)} width={ancho} height={BASE_MUEBLE} fill="#64748b" />

      {repisas.map((r, nivel) => (
        <g key={nivel}>
          {r.zona === "ojos" && <rect x={IZQ + ancho + 1.5} y={y(r.y + r.alto) + 0.5} width={2.5} height={r.alto - 1} rx={1} fill="#f59e0b"><title>A la altura de los ojos</title></rect>}
          <rect x={IZQ - 8} y={y(r.y) - 6} width={6.5} height={6.5} fill="#fff" stroke="#475569" strokeWidth={0.4} />
          <text x={IZQ - 4.75} y={y(r.y) - 1.2} fontSize={4.6} fontWeight="bold" textAnchor="middle" fill="#1e293b">{repisas.length - nivel}</text>
          <text x={IZQ - 2} y={y(r.y) - 9} fontSize={4} textAnchor="end" fill="#64748b">{r.nombre}</text>

          {posiciones[nivel].map((grupo) => {
            const p = grupo[0].p;
            const paso = grupo.length > 1 ? grupo[1].x - grupo[0].x : p.ancho + 0.3;
            const desde = grupo[0].x - paso / 2;
            const w = paso * grupo.length;
            const apagado = resaltar !== null && !resaltar.has(p.id);
            const resaltado = resaltar !== null && !apagado;
            const altoPila = p.alto * grupo[0].apilado;
            const nombre = p.bebida ? p.nombre : `${p.marca} ${p.nombre}`;
            posicion++;
            return (
              <g key={`${p.id}-${posicion}`} className="cursor-pointer [&:hover>rect:first-child]:fill-indigo-100" onClick={(ev) => { ev.stopPropagation(); onSeleccion(p.id); }}>
                <rect x={IZQ + desde} y={y(r.y + altoPila) - 0.6} width={w} height={altoPila + 0.6} fill={resaltado ? "#eef2ff" : "transparent"} stroke={resaltado ? "#4f46e5" : "#cbd5e1"} strokeWidth={resaltado ? 0.9 : 0.25} />
                {grupo.flatMap((col, k) =>
                  Array.from({ length: col.apilado }, (_, piso) => <image key={`${k}-${piso}`} href={imagenes[p.id]} x={IZQ + col.x - p.ancho / 2} y={y(r.y + p.alto * (piso + 1))} width={p.ancho} height={p.alto} preserveAspectRatio="none" />),
                )}
                <title>{`${nombre}\n${grupo.length} frentes · $${p.precio.toFixed(2)}`}</title>
              </g>
            );
          })}

          {/* Filo de la repisa: color del segmento y precios */}
          <rect x={IZQ} y={y(r.y)} width={ancho} height={4.6} fill="#475569" />
          {r.bloques.map((b) => b.ancho > 0 && <rect key={b.id} x={IZQ + b.x + 0.3} y={y(r.y)} width={Math.max(0, b.ancho - 0.6)} height={0.9} fill={c.grupos.find((g) => g.id === b.id)!.color} />)}
          {posiciones[nivel].map((grupo) => {
            const p = grupo[0].p;
            const paso = grupo.length > 1 ? grupo[1].x - grupo[0].x : p.ancho + 0.3;
            const centro = (grupo[0].x + grupo[grupo.length - 1].x) / 2;
            const w = paso * grupo.length;
            return <text key={`$${p.id}-${centro}`} x={IZQ + centro} y={y(r.y) + 3.9} fontSize={Math.min(3, w / 3.6)} textAnchor="middle" fill="#fff">${p.precio % 1 ? p.precio.toFixed(2) : p.precio}</text>;
          })}
        </g>
      ))}
    </svg>
  );
}
