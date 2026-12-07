"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useGiro } from "@/context/GiroContext";
import { useFilters } from "@/context/FiltersContext";
import { comoLista, useApi } from "@/lib/useApi";
import { aNum } from "@/lib/formato";
import { Esqueleto } from "@/components/ui";

function AjustarTamano() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 250);
    const f = () => map.invalidateSize();
    window.addEventListener("resize", f);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", f);
    };
  }, [map]);
  return null;
}

// De azul claro (poco) a índigo intenso (mucho).
function colorEscala(t: number) {
  const a = [165, 180, 252];
  const b = [67, 56, 202];
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";

export default function MapaVentas({
  ruta,
  campo,
  formato,
  etiqueta,
}: {
  ruta: string;
  campo: string; // campo numérico de la API (ej. total_sales)
  formato: (n: number) => string;
  etiqueta: string; // ej. "Ventas"
}) {
  const { giro } = useGiro();
  const { filters } = useFilters();
  const { datos, cargando } = useApi(ruta, filters);
  const ciudades = comoLista(datos).filter((c) => c.latitude && Number.isFinite(aNum(c.latitude)));

  if (cargando && !ciudades.length) return <Esqueleto className="h-full w-full" />;
  if (!ciudades.length) return <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-400">No hay ubicaciones para esta selección.</div>;

  const ordenadas = [...ciudades].sort((a, b) => aNum(b[campo]) - aNum(a[campo]));
  const max = Math.max(aNum(ordenadas[0]?.[campo]), 1);
  const principales = new Set(ordenadas.slice(0, 3).map((c) => c.city_name));

  return (
    <MapContainer center={[giro.mapa.lat, giro.mapa.lng]} zoom={giro.mapa.zoom} minZoom={4} zoomSnap={0.25} zoomDelta={0.5} scrollWheelZoom={false} className="h-full w-full rounded-xl">
      <AjustarTamano />
      <TileLayer url={`${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`} attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors" />
      <TileLayer url={`${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`} />
      {/* Las ciudades pequeñas se dibujan primero para que las grandes queden encima. */}
      {[...ordenadas].reverse().map((c) => {
        const valor = aNum(c[campo]);
        const t = Math.sqrt(valor / max);
        const destacada = principales.has(c.city_name);
        return (
          <CircleMarker
            key={c.city_name}
            center={[aNum(c.latitude), aNum(c.longitude)]}
            radius={7 + 24 * t}
            pathOptions={{ color: "#ffffff", weight: 2, fillColor: colorEscala(t), fillOpacity: 0.82 }}
          >
            <Tooltip direction="top" offset={[0, -4]} opacity={1} permanent={destacada} className="etiqueta-mapa">
              {destacada ? (
                <span>
                  <strong>{c.city_name}</strong> · {formato(valor)}
                </span>
              ) : (
                <span>
                  <strong>{c.city_name}</strong>
                  <br />
                  {etiqueta}: {formato(valor)}
                </span>
              )}
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
