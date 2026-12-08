"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { Repeat, ShoppingBag, UserPlus, Users, LineChart, Map as IconoMapa, PieChart, Table2 } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { useGiro } from "@/context/GiroContext";
import { comoLista, useApi } from "@/lib/useApi";
import { previoPorCrecimiento, previoPorDiferencia, textoAnterior, aNum, dinero, dineroCompleto, mesCorto, numero, porcentaje } from "@/lib/formato";
import { COLORES, color } from "@/lib/tema";
import { Esqueleto, Kpi, Pagina, Tabla, Tarjeta, Etiqueta } from "@/components/ui";
import { BarrasHorizontales, Dona, Pareto, SerieTiempo } from "@/components/graficas";

const MapaVentas = dynamic(() => import("@/components/MapaVentas"), { ssr: false, loading: () => <Esqueleto className="h-full w-full" /> });

export default function VentasPorCliente() {
  const { filters } = useFilters();
  const grupo = useGiro().giro.id === "category" ? "canal" : "segmento";
  const kpis = useApi<any>("/api/customer-kpis", filters);
  const evolucion = useApi("/api/customer-evolution", filters);
  const segmentos = useApi("/api/customer-segment", filters);
  const rendimiento = useApi("/api/customer-segment-performance", filters);
  const top = useApi("/api/customer-top", filters);
  const pareto = useApi("/api/customer-pareto", filters);

  const k = kpis.datos ?? {};
  const cargandoKpi = kpis.cargando && !kpis.datos;

  const serieClientes = useMemo(
    () => comoLista(evolucion.datos).map((m) => ({ etiqueta: mesCorto(m.month), activos: aNum(m.active_customers), nuevos: aNum(m.new_customers) })),
    [evolucion.datos],
  );
  const donaSegmentos = useMemo(
    () => comoLista(segmentos.datos).map((s) => ({ nombre: s.customer_segment as string, valor: aNum(s.total_customers) })),
    [segmentos.datos],
  );
  const filasSegmentos = useMemo(
    () =>
      comoLista(rendimiento.datos).map((s, i) => ({
        nombre: s.customer_segment as string,
        color: color(i),
        ventas: aNum(s.total_sales),
        ticket: aNum(s.avg_ticket),
        frecuencia: aNum(s.avg_frequency),
        margen: aNum(s.avg_margin),
      })),
    [rendimiento.datos],
  );
  const topClientes = useMemo(
    () =>
      comoLista(top.datos)
        .slice(0, 10)
        .map((c) => ({ nombre: c.full_name as string, valor: aNum(c.total_sales), color: COLORES.turquesa })),
    [top.datos],
  );
  const curva = useMemo(
    () => comoLista(pareto.datos).map((p, i) => ({ etiqueta: i + 1, acumulado: aNum(p.cumulative_pct) })),
    [pareto.datos],
  );

  return (
    <Pagina titulo="Ventas por cliente" descripcion="Quiénes compran, cuántos son nuevos, cuántos regresan y dónde están.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Clientes activos" valor={numero(k.active_customers)} variacion={k.yoy_active} anterior={textoAnterior(filters.year, numero(previoPorCrecimiento(k.active_customers, k.yoy_active)))} icono={Users} acento="azul" cargando={cargandoKpi} />
        <Kpi titulo="Clientes nuevos" valor={numero(k.new_customers)} variacion={k.yoy_new} anterior={textoAnterior(filters.year, numero(previoPorCrecimiento(k.new_customers, k.yoy_new)))} icono={UserPlus} acento="verde" cargando={cargandoKpi} />
        <Kpi titulo="Retención" valor={porcentaje(k.retention_rate)} variacion={k.yoy_retention} anterior={textoAnterior(filters.year, porcentaje(previoPorDiferencia(k.retention_rate, k.yoy_retention)))} nota="clientes que regresan" icono={Repeat} acento="violeta" cargando={cargandoKpi} />
        <Kpi titulo="Compra por cliente" valor={dineroCompleto(k.avg_ticket_per_customer)} variacion={k.yoy_ticket} anterior={textoAnterior(filters.year, dineroCompleto(previoPorCrecimiento(k.avg_ticket_per_customer, k.yoy_ticket)))} icono={ShoppingBag} acento="ambar" cargando={cargandoKpi} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta titulo="Dónde están los clientes" acento="turquesa" icono={IconoMapa} subtitulo="Clientes que compraron, por ciudad" alto={400} className="xl:col-span-3">
          <MapaVentas ruta="/api/customer-map" campo="total_customers" formato={numero} etiqueta="Clientes" />
        </Tarjeta>
        <Tarjeta
          titulo={`Clientes por ${grupo}`} acento="violeta" icono={PieChart}
          subtitulo="Cómo se reparte la base de clientes"
          alto={400}
          className="xl:col-span-2"
          estado={{ cargando: segmentos.cargando && !segmentos.datos, error: segmentos.error, vacio: !donaSegmentos.length, reintentar: segmentos.reintentar }}
        >
          <Dona datos={donaSegmentos} formato={numero} />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Clientes activos y nuevos por mes" acento="azul" icono={LineChart}
        subtitulo="Cuántos compraron cada mes y cuántos lo hicieron por primera vez"
        alto={300}
        estado={{ cargando: evolucion.cargando && !evolucion.datos, error: evolucion.error, vacio: !serieClientes.length, reintentar: evolucion.reintentar }}
      >
        <SerieTiempo
          datos={serieClientes}
          formato={numero}
          series={[
            { clave: "activos", nombre: "Clientes activos", color: COLORES.azul, tipo: "area" },
            { clave: "nuevos", nombre: "Clientes nuevos", color: COLORES.verde, tipo: "barra" },
          ]}
        />
      </Tarjeta>

      <Tarjeta
        titulo={`Qué aporta cada ${grupo}`} acento="cielo" icono={Table2}
        estado={{ cargando: rendimiento.cargando && !rendimiento.datos, error: rendimiento.error, vacio: !filasSegmentos.length, reintentar: rendimiento.reintentar }}
      >
        <Tabla
          altoMax={300}
          filas={filasSegmentos}
          ordenInicial={{ clave: "ventas", desc: true }}
          columnas={[
            { clave: "nombre", titulo: grupo === "canal" ? "Canal" : "Segmento", valor: (s) => s.nombre, celda: (s) => <Etiqueta texto={s.nombre} color={s.color} /> },
            { clave: "ventas", titulo: "Ventas", alinear: "der", valor: (s) => s.ventas, celda: (s) => dinero(s.ventas) },
            { clave: "ticket", titulo: "Ticket promedio", alinear: "der", valor: (s) => s.ticket, celda: (s) => dineroCompleto(s.ticket) },
            { clave: "frecuencia", titulo: "Compras por cliente", alinear: "der", valor: (s) => s.frecuencia, celda: (s) => s.frecuencia.toFixed(1) },
            { clave: "margen", titulo: "Margen", alinear: "der", valor: (s) => s.margen, celda: (s) => porcentaje(s.margen) },
          ]}
        />
      </Tarjeta>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Tarjeta
          titulo="Los 10 clientes que más compran" acento="naranja" icono={Users}
          subtitulo="Ventas acumuladas en el periodo"
          alto={360}
          estado={{ cargando: top.cargando && !top.datos, error: top.error, vacio: !topClientes.length, reintentar: top.reintentar }}
        >
          <BarrasHorizontales datos={topClientes} anchoEtiquetas={150} />
        </Tarjeta>
        <Tarjeta
          titulo="Concentración de clientes (Pareto)" acento="violeta" icono={LineChart}
          subtitulo="Qué parte de las ventas aportan los 50 mejores clientes"
          alto={360}
          estado={{ cargando: pareto.cargando && !pareto.datos, error: pareto.error, vacio: !curva.length, reintentar: pareto.reintentar }}
        >
          <Pareto datos={curva} etiquetaX="Clientes ordenados por ventas" />
        </Tarjeta>
      </div>
    </Pagina>
  );
}
