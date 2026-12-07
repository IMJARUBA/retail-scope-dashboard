"use client";

import { useMemo } from "react";
import { DollarSign, Package, Percent, PieChart, TrendingUp, BarChart3, LineChart, Table2, Crosshair } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { comoLista, useApi } from "@/lib/useApi";
import { previoPorCrecimiento, previoPorDiferencia, textoAnterior, aNum, dinero, numero, porcentaje } from "@/lib/formato";
import { COLORES, color } from "@/lib/tema";
import { Etiqueta, Kpi, Pagina, Tabla, Tarjeta } from "@/components/ui";
import { BarraProgreso, BarrasHorizontales, Dona, DispersionCuadrantes, Pareto, SerieTiempo } from "@/components/graficas";
import { pivotarMensual } from "@/lib/pivote";

export default function VentasPorProducto() {
  const { filters } = useFilters();
  const kpis = useApi<any>("/api/portfolio-kpis", filters);
  const top = useApi("/api/top-products", filters);
  const categorias = useApi("/api/category-performance", filters);
  const pareto = useApi("/api/portfolio-pareto", filters);
  const margen = useApi("/api/product-margin-analysis", filters);
  const tendencia = useApi("/api/ventas-mensual-categoria", filters);

  const k = kpis.datos ?? {};

  // Cada categoría conserva siempre el mismo color en toda la página.
  const colorCategoria = useMemo(() => {
    const nombres = comoLista(categorias.datos).map((c) => c.category_name as string).sort((a, b) => a.localeCompare(b, "es"));
    return (nombre: string) => color(Math.max(0, nombres.indexOf(nombre)));
  }, [categorias.datos]);

  const topProductos = useMemo(
    () =>
      comoLista(top.datos)
        .map((p) => ({ nombre: p.product_name as string, valor: aNum(p.total_sales), color: colorCategoria(p.category_name) }))
        .sort((a, b) => b.valor - a.valor)
        .slice(0, 10),
    [top.datos, colorCategoria],
  );
  const mixCategorias = useMemo(
    () => comoLista(categorias.datos).map((c) => ({ nombre: c.category_name as string, valor: aNum(c.total_sales) })),
    [categorias.datos],
  );
  const margenCategoria = useMemo(
    () =>
      comoLista(categorias.datos)
        .map((c) => ({ nombre: c.category_name as string, valor: aNum(c.avg_margin_pct), color: colorCategoria(c.category_name) }))
        .sort((a, b) => b.valor - a.valor),
    [categorias.datos, colorCategoria],
  );
  const curvaPareto = useMemo(
    () => comoLista(pareto.datos).map((p, i) => ({ etiqueta: i + 1, acumulado: aNum(p.cumulative_pct) })),
    [pareto.datos],
  );
  const productos = useMemo(
    () =>
      comoLista(margen.datos).map((p) => ({
        nombre: p.product_name as string,
        categoria: p.category_name as string,
        ventas: aNum(p.total_sales),
        utilidad: aNum(p.gross_profit),
        unidades: aNum(p.total_units),
        margen: aNum(p.avg_margin_pct),
      })),
    [margen.datos],
  );
  const lineas = useMemo(() => pivotarMensual(comoLista(tendencia.datos)), [tendencia.datos]);
  const nombresCategorias = useMemo(() => comoLista(categorias.datos).map((c) => c.category_name as string).sort((a, b) => a.localeCompare(b, "es")), [categorias.datos]);
  const mediana = (v: number[]) => {
    const o = [...v].sort((a, b) => a - b);
    return o.length ? (o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2) : 0;
  };
  const puntos = useMemo(() => productos.map((p) => ({ nombre: p.nombre, grupo: p.categoria, x: p.ventas, y: p.margen, z: p.unidades })), [productos]);
  const gruposDisp = nombresCategorias.map((n) => ({ nombre: n, color: colorCategoria(n) }));
  const margenMax = Math.max(...productos.map((p) => p.margen), 1);
  const cargandoKpi = kpis.cargando && !kpis.datos;

  return (
    <Pagina titulo="Ventas por producto" descripcion="Qué productos y categorías generan las ventas y la utilidad.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi titulo="Ventas totales" valor={dinero(k.total_sales)} variacion={k.yoy_sales} anterior={textoAnterior(filters.year, dinero(previoPorCrecimiento(k.total_sales, k.yoy_sales)))} icono={DollarSign} acento="azul" cargando={cargandoKpi} />
        <Kpi titulo="Utilidad bruta" valor={dinero(k.gross_profit)} variacion={k.yoy_profit} anterior={textoAnterior(filters.year, dinero(previoPorCrecimiento(k.gross_profit, k.yoy_profit)))} icono={TrendingUp} acento="verde" cargando={cargandoKpi} />
        <Kpi titulo="Margen promedio" valor={porcentaje(k.avg_margin)} variacion={k.yoy_margin} anterior={textoAnterior(filters.year, porcentaje(previoPorDiferencia(k.avg_margin, k.yoy_margin)))} icono={Percent} acento="violeta" cargando={cargandoKpi} />
        <Kpi titulo="Productos con venta" valor={numero(k.active_skus)} nota="en el catálogo" icono={Package} acento="ambar" cargando={cargandoKpi} />
        <Kpi titulo="Concentración 80/20" valor={porcentaje(k.top20_contribution)} nota="de ventas viene del 20 % de productos" icono={PieChart} acento="turquesa" cargando={cargandoKpi} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="Los 10 productos que más venden" acento="naranja" icono={Package}
          subtitulo="Ventas en pesos; el color indica la categoría"
          alto={400}
          className="xl:col-span-3"
          estado={{ cargando: top.cargando && !top.datos, error: top.error, vacio: !topProductos.length, reintentar: top.reintentar }}
        >
          <div className="flex h-full flex-col">
            <div className="min-h-0 flex-1">
              <BarrasHorizontales datos={topProductos} anchoEtiquetas={170} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5">
              {nombresCategorias.map((n) => (
                <span key={n} className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorCategoria(n) }} />
                  {n}
                </span>
              ))}
            </div>
          </div>
        </Tarjeta>

        <Tarjeta
          titulo="Ventas por categoría" acento="azul" icono={PieChart}
          subtitulo="Participación en el total"
          alto={400}
          className="xl:col-span-2"
          estado={{ cargando: categorias.cargando && !categorias.datos, error: categorias.error, vacio: !mixCategorias.length, reintentar: categorias.reintentar }}
        >
          <Dona datos={mixCategorias} />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Tendencia mensual por categoría" acento="azul" icono={LineChart}
        subtitulo="Cómo evoluciona la venta de cada categoría durante el periodo"
        alto={320}
        estado={{ cargando: tendencia.cargando && !tendencia.datos, error: tendencia.error, vacio: !lineas.datos.length, reintentar: tendencia.reintentar }}
      >
        <SerieTiempo datos={lineas.datos} series={lineas.claves.map((c) => ({ clave: c, nombre: c, color: colorCategoria(c), tipo: "linea" as const }))} />
      </Tarjeta>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Tarjeta
          titulo="Margen por categoría" acento="verde" icono={BarChart3}
          subtitulo="Qué categorías dejan más utilidad por cada peso vendido"
          alto={300}
          estado={{ cargando: categorias.cargando && !categorias.datos, error: categorias.error, vacio: !margenCategoria.length, reintentar: categorias.reintentar }}
        >
          <BarrasHorizontales datos={margenCategoria} formato={(n) => porcentaje(n)} anchoEtiquetas={170} />
        </Tarjeta>

        <Tarjeta
          titulo="Concentración de ventas (Pareto)" acento="violeta" icono={LineChart}
          subtitulo="Cuántos productos hacen falta para llegar al 80 % de las ventas"
          alto={300}
          estado={{ cargando: pareto.cargando && !pareto.datos, error: pareto.error, vacio: !curvaPareto.length, reintentar: pareto.reintentar }}
        >
          <Pareto datos={curvaPareto} etiquetaX="Productos ordenados por ventas" />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Mapa de productos: ¿cuáles son estrellas?" acento="naranja" icono={Crosshair}
        subtitulo="Cada burbuja es un producto: a la derecha vende más, arriba deja más margen; el tamaño son las unidades. Las líneas marcan el valor típico."
        alto={460}
        estado={{ cargando: margen.cargando && !margen.datos, error: margen.error, vacio: !puntos.length, reintentar: margen.reintentar }}
      >
        <DispersionCuadrantes
          puntos={puntos}
          grupos={gruposDisp}
          refX={mediana(puntos.map((p) => p.x))}
          refY={mediana(puntos.map((p) => p.y))}
          etiquetaX="Ventas"
          etiquetaY="Margen"
          nombreZ="Unidades"
          cuadrantes={{ arribaDer: "Estrellas", arribaIzq: "Oportunidad: dar a conocer", abajoDer: "Venden pero dejan poco", abajoIzq: "A revisar" }}
        />
      </Tarjeta>

      <Tarjeta
        titulo="Rentabilidad por producto" acento="cielo" icono={Table2}
        subtitulo="Haz clic en una columna para ordenar"
        estado={{ cargando: margen.cargando && !margen.datos, error: margen.error, vacio: !productos.length, reintentar: margen.reintentar }}
      >
        <Tabla
          ordenInicial={{ clave: "ventas", desc: true }}
          filas={productos}
          columnas={[
            { clave: "nombre", titulo: "Producto", valor: (p) => p.nombre, celda: (p) => <span className="font-medium text-slate-800">{p.nombre}</span> },
            { clave: "categoria", titulo: "Categoría", valor: (p) => p.categoria, celda: (p) => <Etiqueta texto={p.categoria} color={colorCategoria(p.categoria)} /> },
            { clave: "ventas", titulo: "Ventas", alinear: "der", valor: (p) => p.ventas, celda: (p) => dinero(p.ventas) },
            { clave: "unidades", titulo: "Unidades", alinear: "der", valor: (p) => p.unidades, celda: (p) => numero(p.unidades) },
            { clave: "utilidad", titulo: "Utilidad", alinear: "der", valor: (p) => p.utilidad, celda: (p) => dinero(p.utilidad) },
            {
              clave: "margen",
              titulo: "Margen",
              ancho: "190px",
              valor: (p) => p.margen,
              celda: (p) => (
                <div className="flex items-center gap-3">
                  <span className="w-16 shrink-0 whitespace-nowrap text-right">{porcentaje(p.margen)}</span>
                  <BarraProgreso valor={p.margen} maximo={margenMax} color={COLORES.verde} />
                </div>
              ),
            },
          ]}
        />
      </Tarjeta>
    </Pagina>
  );
}
