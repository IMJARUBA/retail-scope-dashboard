"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { Building2, Crown, MapPin, TrendingUp, BarChart3, Grid3x3, Map as IconoMapa, Table2 } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { comoLista, useApi } from "@/lib/useApi";
import { textoAnterior, aNum, dinero, dineroCorto, mesCorto, numero, porcentaje } from "@/lib/formato";
import { color } from "@/lib/tema";
import { Esqueleto, Kpi, MapaCalor, Pagina, Tabla, Tarjeta } from "@/components/ui";
import { BarraProgreso, BarrasHorizontales } from "@/components/graficas";

const MapaVentas = dynamic(() => import("@/components/MapaVentas"), { ssr: false, loading: () => <Esqueleto className="h-full w-full" /> });

const crecimiento = (actual: number, anterior: number) => (anterior > 0 ? ((actual - anterior) / anterior) * 100 : null);

export default function VentasPorEstado() {
  const { filters } = useFilters();
  const resumen = useApi("/api/zonas-resumen", filters);
  const mensual = useApi("/api/zonas-mensual", filters);

  const estados = useMemo(
    () =>
      comoLista(resumen.datos).map((z) => {
        const ventas = aNum(z.ventas);
        const anterior = aNum(z.ventas_anterior);
        return {
          estado: z.zona as string,
          ventas,
          anterior,
          crecimiento: crecimiento(ventas, anterior),
          margen: ventas > 0 ? (aNum(z.margen) / ventas) * 100 : 0,
          tiendas: aNum(z.tiendas),
          clientes: aNum(z.clientes),
          ticket: aNum(z.pedidos) > 0 ? ventas / aNum(z.pedidos) : 0,
        };
      }),
    [resumen.datos],
  );
  const total = estados.reduce((s, z) => s + z.ventas, 0);
  const lider = estados[0];
  const mejorCrecimiento = [...estados].filter((z) => z.crecimiento !== null).sort((a, b) => (b.crecimiento ?? 0) - (a.crecimiento ?? 0))[0];

  const barras = estados.map((z, i) => ({ nombre: z.estado, valor: z.ventas, color: color(i % 8) }));

  const calor = useMemo(() => {
    const filas = comoLista(mensual.datos);
    const orden = [...new Set(filas.map((f) => f.zona as string))].sort((a, b) => estados.findIndex((z) => z.estado === a) - estados.findIndex((z) => z.estado === b));
    const valores = orden.map((e) => Array.from({ length: 12 }, (_, m) => aNum(filas.find((f) => f.zona === e && f.mes === m + 1)?.ventas)));
    return { estados: orden, valores };
  }, [mensual.datos, estados]);

  const cargando = resumen.cargando && !resumen.datos;
  const altoLista = Math.max(300, estados.length * 31 + 16);

  return (
    <Pagina titulo="Ventas por estado" descripcion="Qué estados venden más, cuáles crecen y en qué meses se concentra la venta.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Estado líder" valor={lider?.estado ?? "—"} nota={lider ? `${porcentaje((lider.ventas / (total || 1)) * 100, 0)} de las ventas` : ""} icono={Crown} acento="ambar" cargando={cargando} />
        <Kpi
          titulo="Ventas del estado líder"
          valor={dinero(lider?.ventas)}
          variacion={lider?.crecimiento}
          anterior={lider ? textoAnterior(filters.year, dinero(lider.anterior)) : undefined}
          icono={TrendingUp}
          acento="azul"
          cargando={cargando}
        />
        <Kpi
          titulo="Estado que más crece"
          valor={mejorCrecimiento?.estado ?? "—"}
          nota={mejorCrecimiento?.crecimiento != null ? `+${mejorCrecimiento.crecimiento.toFixed(1)} % vs año anterior` : "elige un año para comparar"}
          icono={MapPin}
          acento="verde"
          cargando={cargando}
        />
        <Kpi titulo="Estados con venta" valor={numero(estados.length)} nota={`${numero(estados.reduce((s, z) => s + z.tiendas, 0))} tiendas en total`} icono={Building2} acento="violeta" cargando={cargando} />
      </div>

      <Tarjeta titulo="Mapa de ventas" acento="turquesa" icono={IconoMapa} subtitulo="Una burbuja por estado: más grande y más intensa = más ventas" alto={520}>
        <MapaVentas ruta="/api/sales-by-city" campo="total_sales" formato={dinero} etiqueta="Ventas" />
      </Tarjeta>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Tarjeta
          titulo="Ventas por estado" acento="azul" icono={BarChart3}
          subtitulo="Los estados, de mayor a menor venta"
          alto={altoLista}
          estado={{ cargando, error: resumen.error, vacio: !barras.length, reintentar: resumen.reintentar }}
        >
          <BarrasHorizontales datos={barras} anchoEtiquetas={130} />
        </Tarjeta>
        <Tarjeta
          titulo="¿En qué meses vende cada estado?" acento="naranja" icono={Grid3x3}
          subtitulo="Más intenso = más ventas ese mes (se compara dentro de cada estado)"
          alto={altoLista}
          estado={{ cargando: mensual.cargando && !mensual.datos, error: mensual.error, vacio: !calor.estados.length, reintentar: mensual.reintentar }}
        >
          <MapaCalor filas={calor.estados} columnas={Array.from({ length: 12 }, (_, i) => mesCorto(i + 1))} valores={calor.valores} formato={dineroCorto} />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Resumen por estado" acento="cielo" icono={Table2}
        subtitulo="Haz clic en una columna para ordenar"
        estado={{ cargando, error: resumen.error, vacio: !estados.length, reintentar: resumen.reintentar }}
      >
        <Tabla
          altoMax={640}
          filas={estados}
          ordenInicial={{ clave: "ventas", desc: true }}
          columnas={[
            { clave: "estado", titulo: "Estado", valor: (z) => z.estado, celda: (z) => <span className="font-medium text-slate-800">{z.estado}</span> },
            {
              clave: "ventas",
              titulo: "Ventas",
              ancho: "330px",
              valor: (z) => z.ventas,
              celda: (z) => (
                <div className="flex items-center gap-3">
                  <span className="w-32 shrink-0 whitespace-nowrap text-right">{dinero(z.ventas)}</span>
                  <BarraProgreso valor={z.ventas} maximo={estados[0]?.ventas || 1} />
                </div>
              ),
            },
            { clave: "anterior", titulo: "Año anterior", alinear: "der", valor: (z) => z.anterior, celda: (z) => <span className="whitespace-nowrap">{z.anterior > 0 ? dinero(z.anterior) : "—"}</span> },
            { clave: "part", titulo: "% del total", alinear: "der", valor: (z) => z.ventas, celda: (z) => porcentaje((z.ventas / (total || 1)) * 100) },
            {
              clave: "crec",
              titulo: "Crecimiento",
              alinear: "der",
              valor: (z) => z.crecimiento ?? -999,
              celda: (z) =>
                z.crecimiento === null ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  <span className={z.crecimiento >= 0 ? "text-emerald-600" : "text-rose-600"}>
                    {z.crecimiento >= 0 ? "▲" : "▼"} {Math.abs(z.crecimiento).toFixed(1)} %
                  </span>
                ),
            },
            { clave: "margen", titulo: "Margen", alinear: "der", valor: (z) => z.margen, celda: (z) => porcentaje(z.margen) },
            { clave: "tiendas", titulo: "Tiendas", alinear: "der", valor: (z) => z.tiendas, celda: (z) => numero(z.tiendas) },
            { clave: "clientes", titulo: "Clientes", alinear: "der", valor: (z) => z.clientes, celda: (z) => numero(z.clientes) },
            { clave: "ticket", titulo: "Ticket promedio", alinear: "der", valor: (z) => z.ticket, celda: (z) => <span className="whitespace-nowrap">{dinero(z.ticket)}</span> },
          ]}
        />
      </Tarjeta>
    </Pagina>
  );
}
