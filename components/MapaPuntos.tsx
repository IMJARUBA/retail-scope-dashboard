"use client";

import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export type Punto = { nombre: string; lat: number; lng: number; valor: number; texto: string; color: string };

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";

// Mapa de México con un círculo por ciudad: el color lo decide quien lo usa y el tamaño es el valor.
export default function MapaPuntos({ puntos }: { puntos: Punto[] }) {
  const max = Math.max(...puntos.map((p) => p.valor), 1);
  return (
    <MapContainer bounds={puntos.map((p) => [p.lat, p.lng] as [number, number])} boundsOptions={{ padding: [24, 24] }} minZoom={4} zoomSnap={0.25} scrollWheelZoom={false} className="h-full w-full rounded-xl">
      <TileLayer url={`${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`} attribution="Tiles &copy; Esri" />
      {[...puntos].sort((a, b) => b.valor - a.valor).map((p) => (
        <CircleMarker key={p.nombre} center={[p.lat, p.lng]} radius={6 + 12 * Math.sqrt(p.valor / max)} pathOptions={{ color: "#ffffff", weight: 2, fillColor: p.color, fillOpacity: 0.85 }}>
          <Tooltip direction="top" opacity={1} className="etiqueta-mapa">
            <strong>{p.nombre}</strong>
            <br />
            {p.texto}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
