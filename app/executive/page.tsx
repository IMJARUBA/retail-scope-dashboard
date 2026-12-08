"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { BarChart3, DollarSign, Layers, LineChart, Map as IconoMapa, Percent, PieChart, Receipt, ShoppingCart, Smartphone, Trophy } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { useGiro } from "@/context/GiroContext";
import { comoLista, useApi } from "@/lib/useApi";
import { previoPorCrecimiento, previoPorDiferencia, textoAnterior, aNum, dinero, dineroCompleto, mesCorto, numero, porcentaje } from "@/lib/formato";
import { COLORES, color } from "@/lib/tema";
import { pivotarMensual } from "@/lib/pivote";
import { Esqueleto, Kpi, Pagina, Tarjeta } from "@/components/ui";
import { BarrasHorizontales, Dona, SerieTiempo } from "@/components/graficas";

const MapaVentas = dynamic(() => import("@/components/MapaVentas"), { ssr: false, loading: () => <Esqueleto className="h-full w-full" /> });

export default function ResumenEjecutivo() {
  const { filters } = useFilters();
  const esCategory = useGiro().giro.id === "category";
  const kpis = useApi<any>("/api/kpis", filters);
  const mensual = useApi("/api/monthly-evolution", filters);
  const porCategoria = useApi("/api/ventas-mensual-categoria", filters);
  const canales = useApi("/api/avanzada-channel-mix", filters);
  const regiones = useApi("/api/sales-by-region", filters);
  const ciudades = useApi("/api/sales-by-city", filters);

  const k = kpis.datos ?? {};
  const cargandoKpi = kpis.cargando && !kpis.datos;

  const serieMensual = useMemo(
    () => comoLista(mensual.datos).map((m) => ({ etiqueta: mesCorto(m.month), ventas: aNum(m.total_sales), facturas: aNum(m.total_invoices) })),
    [mensual.datos],
  );
  const categorias = useMemo(() => pivotarMensual(comoLista(porCategoria.datos)), [porCategoria.datos]);
  const serieCanales = useMemo(
    () => comoLista(canales.datos).map((m) => ({ etiqueta: mesCorto(m.month_num), tiendas: aNum(m.retail), enLinea: aNum(m.online), mayoreo: aNum(m.b2b) })),
    [canales.datos],
  );
  const topCiudades = useMemo(
    () =>
      comoLista(ciudades.datos)
        .map((c) => ({ nombre: c.city_name as string, valor: aNum(c.total_sales), color: color(0) }))
        .sort((a, b) => b.valor - a.valor)
        .slice(0, 8),
    [ciudades.datos],
  );
  const zonas = useMemo(() => {
    const todos = comoLista(regiones.datos).map((r) => ({ nombre: String(r.region_group), valor: aNum(r.total_sales) })).sort((a, b) => b.valor - a.valor);
    if (todos.length <= 8) return todos;
    return [...todos.slice(0, 7), { nombre: "Otros estados", valor: todos.slice(7).reduce((t, e) => t + e.valor, 0) }];
  }, [regiones.datos]);

  const tendenciaVentas = serieMensual.map((m) => m.ventas);
  const tendenciaFacturas = serieMensual.map((m) => m.facturas);

  return (
    <Pagina titulo="Resumen ejecutivo" descripcion="El pulso del negocio: ventas, margen, canales y dónde se vende más.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi titulo="Ventas totales" valor={dinero(k.total_sales)} variacion={k.yoy_sales} anterior={textoAnterior(filters.year, dinero(previoPorCrecimiento(k.total_sales, k.yoy_sales)))} icono={DollarSign} acento="azul" serie={tendenciaVentas} cargando={cargandoKpi} />
        <Kpi titulo="Margen promedio" valor={porcentaje(k.avg_margin)} nota="sobre ventas netas" icono={Percent} acento="verde" cargando={cargandoKpi} />
        <Kpi titulo="Facturas" valor={numero(k.invoices)} nota="pedidos facturados" icono={Receipt} acento="ambar" serie={tendenciaFacturas} cargando={cargandoKpi} />
        <Kpi titulo="Ticket promedio" valor={dineroCompleto(k.avg_ticket)} nota="por factura" icono={ShoppingCart} acento="violeta" cargando={cargandoKpi} />
        <Kpi titulo="Venta en línea" valor={porcentaje(k.digital_share)} nota="del total de ventas" icono={Smartphone} acento="turquesa" cargando={cargandoKpi} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Tarjeta
          titulo="Ventas mensuales por categoría"
          subtitulo="Cada color es una categoría; la altura total es la venta del mes"
          icono={BarChart3}
          acento="azul"
          alto={340}
          className="xl:col-span-2"
          estado={{ cargando: porCategoria.cargando && !porCategoria.datos, error: porCategoria.error, vacio: !categorias.datos.length, reintentar: porCategoria.reintentar }}
        >
          <SerieTiempo datos={categorias.datos} apilado series={categorias.claves.map((c, i) => ({ clave: c, nombre: c, color: color(i), tipo: "barra" as const }))} />
        </Tarjeta>

        <Tarjeta
          titulo="Ventas por estado"
          subtitulo="Los 7 estados que más venden y el resto agrupado"
          icono={PieChart}
          acento="naranja"
          alto={340}
          estado={{ cargando: regiones.cargando && !regiones.datos, error: regiones.error, vacio: !zonas.length, reintentar: regiones.reintentar }}
        >
          <Dona datos={zonas} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Tarjeta titulo="Mapa de ventas" subtitulo="Cada burbuja es una ciudad; entre más grande y oscura, más ventas" icono={IconoMapa} acento="turquesa" alto={440} className="xl:col-span-3">
          <MapaVentas ruta="/api/sales-by-city" campo="total_sales" formato={dinero} etiqueta="Ventas" />
        </Tarjeta>

        <Tarjeta
          titulo="Ciudades con más ventas"
          subtitulo="Las 8 principales"
          icono={Trophy}
          acento="violeta"
          alto={440}
          className="xl:col-span-2"
          estado={{ cargando: ciudades.cargando && !ciudades.datos, error: ciudades.error, vacio: !topCiudades.length, reintentar: ciudades.reintentar }}
        >
          <BarrasHorizontales datos={topCiudades} anchoEtiquetas={118} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Tarjeta
          titulo="Evolución de ventas y facturas"
          subtitulo="Ventas mensuales y número de facturas emitidas"
          icono={LineChart}
          acento="ambar"
          alto={300}
          estado={{ cargando: mensual.cargando && !mensual.datos, error: mensual.error, vacio: !serieMensual.length, reintentar: mensual.reintentar }}
        >
          <SerieTiempo
            datos={serieMensual}
            series={[
              { clave: "ventas", nombre: "Ventas", color: COLORES.azul, tipo: "area" },
              { clave: "facturas", nombre: "Facturas", color: COLORES.naranja, tipo: "linea", eje: "der", formato: numero },
            ]}
            formatoDer={numero}
          />
        </Tarjeta>

        <Tarjeta
          titulo={esCategory ? "Ventas por grupo de canales" : "Ventas por canal"}
          subtitulo="Tiendas, mayoreo y venta en línea durante el año"
          icono={Layers}
          acento="cielo"
          alto={300}
          estado={{ cargando: canales.cargando && !canales.datos, error: canales.error, vacio: !serieCanales.length, reintentar: canales.reintentar }}
        >
          <SerieTiempo
            datos={serieCanales}
            apilado
            series={[
              { clave: "tiendas", nombre: "Tiendas", color: COLORES.azul, tipo: "area" },
              { clave: "mayoreo", nombre: "Mayoreo", color: COLORES.naranja, tipo: "area" },
              { clave: "enLinea", nombre: "En línea", color: COLORES.turquesa, tipo: "area" },
            ]}
          />
        </Tarjeta>
      </div>
    </Pagina>
  );
}
