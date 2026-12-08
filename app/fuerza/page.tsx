"use client";

import { useMemo } from "react";
import { Award, Target, TrendingUp, Users, Building2, PieChart, Store, Trophy, Gauge, Crosshair } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { useGiro } from "@/context/GiroContext";
import { comoLista, useApi } from "@/lib/useApi";
import { previoPorCrecimiento, previoPorDiferencia, textoAnterior, aNum, dinero, dineroCompleto, mesCorto, numero, porcentaje } from "@/lib/formato";
import { COLORES, color, colorCumplimiento } from "@/lib/tema";
import { Etiqueta, Kpi, Pagina, Tabla, Tarjeta } from "@/components/ui";
import { BarraProgreso, BarrasHorizontales, Dona, DispersionCuadrantes, Medidor, SerieTiempo } from "@/components/graficas";

export default function Vendedores() {
  const { filters } = useFilters();
  const porCanal = useGiro().giro.id === "category"; // ahí cada "distribuidor" es un canal de venta
  const ranking = useApi("/api/vendedores-ranking", filters);
  const evolucion = useApi("/api/vendedores-evolucion", filters);
  const distribuidores = useApi("/api/fuerza-distributor-leaderboard", filters);
  const tipos = useApi("/api/fuerza-distributor-mix", filters);
  const tiendas = useApi("/api/fuerza-store", filters);

  const vendedores = useMemo(
    () =>
      comoLista(ranking.datos).map((v) => {
        const ventas = aNum(v.ventas);
        const meta = aNum(v.meta);
        const anterior = v.ventas_anterior === null ? null : aNum(v.ventas_anterior);
        return {
          nombre: v.nombre as string,
          zona: v.region as string,
          ventas,
          meta,
          cumplimiento: meta > 0 ? (ventas / meta) * 100 : 0,
          crecimiento: anterior && anterior > 0 ? ((ventas - anterior) / anterior) * 100 : null,
          clientes: aNum(v.clientes),
          ticket: aNum(v.pedidos) > 0 ? ventas / aNum(v.pedidos) : 0,
        };
      }),
    [ranking.datos],
  );

  const totalVentas = vendedores.reduce((s, v) => s + v.ventas, 0);
  const totalMeta = vendedores.reduce((s, v) => s + v.meta, 0);
  const cumplimientoGlobal = totalMeta > 0 ? (totalVentas / totalMeta) * 100 : 0;
  const totalAnterior = comoLista(ranking.datos).reduce((s, v) => s + aNum(v.ventas_anterior), 0);
  const variacionEquipo = totalAnterior > 0 ? ((totalVentas - totalAnterior) / totalAnterior) * 100 : null;
  const enMeta = vendedores.filter((v) => v.cumplimiento >= 100).length;
  const mejor = vendedores[0];

  const semaforo = [
    { nombre: "Cumplieron la meta (100 % o más)", valor: enMeta },
    { nombre: "Cerca de la meta (90 % a 99 %)", valor: vendedores.filter((v) => v.cumplimiento >= 90 && v.cumplimiento < 100).length },
    { nombre: "Por debajo (menos de 90 %)", valor: vendedores.filter((v) => v.cumplimiento < 90).length },
  ];

  const serieMetas = useMemo(
    () => comoLista(evolucion.datos).map((m) => ({ etiqueta: mesCorto(m.mes), real: aNum(m.real), meta: aNum(m.meta) })),
    [evolucion.datos],
  );
  const barrasDistribuidores = useMemo(
    () => comoLista(distribuidores.datos).map((d, i) => ({ nombre: d.name as string, valor: aNum(d.sales), color: color(i) })),
    [distribuidores.datos],
  );
  const donaTipos = useMemo(() => comoLista(tipos.datos).map((t) => ({ nombre: t.type as string, valor: aNum(t.value) })), [tipos.datos]);
  const barrasTiendas = useMemo(
    () => comoLista(tiendas.datos).map((t) => ({ nombre: t.store as string, valor: aNum(t.sales), color: COLORES.turquesa })),
    [tiendas.datos],
  );

  const puntosVend = vendedores.map((v) => ({ nombre: v.nombre, grupo: v.cumplimiento >= 100 ? "En meta" : v.cumplimiento >= 90 ? "Cerca" : "Por debajo", x: v.ventas, y: v.cumplimiento, z: v.clientes, detalle: v.zona }));
  const medianaVentas = [...vendedores.map((v) => v.ventas)].sort((a, b) => a - b)[Math.floor(vendedores.length / 2)] ?? 0;

  const cargando = ranking.cargando && !ranking.datos;

  return (
    <Pagina titulo="Vendedores" descripcion="Seguimiento del equipo comercial: ventas contra meta, ranking y cumplimiento de cada vendedor.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Ventas del equipo" valor={dinero(totalVentas)} variacion={variacionEquipo} anterior={textoAnterior(filters.year, dinero(totalAnterior))} icono={TrendingUp} acento="azul" cargando={cargando} />
        <Kpi titulo="Cumplimiento de meta" valor={porcentaje(cumplimientoGlobal)} nota={`meta: ${dinero(totalMeta)}`} icono={Target} acento={cumplimientoGlobal >= 100 ? "verde" : "ambar"} cargando={cargando} />
        <Kpi titulo="Vendedores en meta" valor={`${enMeta} de ${vendedores.length}`} nota="alcanzaron o superaron su meta" icono={Users} acento="violeta" cargando={cargando} />
        <Kpi titulo="Mejor vendedor" valor={mejor?.nombre ?? "—"} nota={mejor ? `${dinero(mejor.ventas)} en ventas` : ""} icono={Award} acento="ambar" cargando={cargando} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="Ventas contra meta" acento="azul" icono={Target}
          subtitulo="Mes a mes: lo vendido por el equipo y la meta que se había fijado"
          alto={320}
          className="xl:col-span-3"
          estado={{ cargando: evolucion.cargando && !evolucion.datos, error: evolucion.error, vacio: !serieMetas.length, reintentar: evolucion.reintentar }}
        >
          <SerieTiempo
            datos={serieMetas}
            series={[
              { clave: "real", nombre: "Ventas reales", color: COLORES.azul, tipo: "area" },
              { clave: "meta", nombre: "Meta", color: COLORES.ambar, tipo: "linea" },
            ]}
          />
        </Tarjeta>
        <Tarjeta
          titulo="¿Cómo va el equipo?" acento="verde" icono={PieChart}
          subtitulo="Vendedores según su cumplimiento"
          alto={320}
          className="xl:col-span-2"
          estado={{ cargando, error: ranking.error, vacio: !vendedores.length, reintentar: ranking.reintentar }}
        >
          <Dona datos={semaforo} formato={numero} colores={[COLORES.verde, COLORES.ambar, COLORES.rojo]} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="Cumplimiento del equipo" acento="verde" icono={Gauge}
          subtitulo="Qué tanto de la meta total se ha alcanzado"
          alto={380}
          className="xl:col-span-2"
          estado={{ cargando, error: ranking.error, vacio: !vendedores.length, reintentar: ranking.reintentar }}
        >
          <Medidor valor={cumplimientoGlobal} />
        </Tarjeta>
        <Tarjeta
          titulo="Ventas contra cumplimiento" acento="violeta" icono={Crosshair}
          subtitulo="Cada burbuja es un vendedor: a la derecha vende más, arriba cumple más su meta; el tamaño son sus clientes"
          alto={380}
          className="xl:col-span-3"
          estado={{ cargando, error: ranking.error, vacio: !vendedores.length, reintentar: ranking.reintentar }}
        >
          <DispersionCuadrantes
            puntos={puntosVend}
            grupos={[{ nombre: "En meta", color: COLORES.verde }, { nombre: "Cerca", color: COLORES.ambar }, { nombre: "Por debajo", color: COLORES.rojo }]}
            refX={medianaVentas}
            refY={100}
            etiquetaX="Ventas"
            etiquetaY="Cumplimiento"
            nombreZ="Clientes"
            cuadrantes={{ arribaDer: "Figuras", arribaIzq: "Cumplen con poco", abajoDer: "Venden pero no llegan", abajoIzq: "Necesitan apoyo" }}
          />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="Ranking de vendedores" acento="ambar" icono={Trophy}
        subtitulo="Haz clic en una columna para ordenar"
        estado={{ cargando, error: ranking.error, vacio: !vendedores.length, reintentar: ranking.reintentar }}
      >
        <Tabla
          altoMax={560}
          filas={vendedores}
          ordenInicial={{ clave: "ventas", desc: true }}
          columnas={[
            {
              clave: "nombre",
              titulo: "Vendedor",
              valor: (v) => v.nombre,
              celda: (v) => (
                <div>
                  <div className="font-medium text-slate-800">{v.nombre}</div>
                  <div className="text-xs text-slate-400">{v.zona}</div>
                </div>
              ),
            },
            { clave: "ventas", titulo: "Ventas", alinear: "der", valor: (v) => v.ventas, celda: (v) => dinero(v.ventas) },
            { clave: "meta", titulo: "Meta", alinear: "der", valor: (v) => v.meta, celda: (v) => dinero(v.meta) },
            {
              clave: "cumplimiento",
              titulo: "Cumplimiento",
              ancho: "230px",
              valor: (v) => v.cumplimiento,
              celda: (v) => (
                <div className="flex items-center gap-3">
                  <span className="w-14 text-right font-medium" style={{ color: colorCumplimiento(v.cumplimiento) }}>
                    {porcentaje(v.cumplimiento, 0)}
                  </span>
                  <BarraProgreso valor={v.cumplimiento} maximo={130} color={colorCumplimiento(v.cumplimiento)} />
                </div>
              ),
            },
            {
              clave: "estado",
              titulo: "Estado",
              valor: (v) => v.cumplimiento,
              celda: (v) => <Etiqueta texto={v.cumplimiento >= 100 ? "En meta" : v.cumplimiento >= 90 ? "Cerca" : "Por debajo"} color={colorCumplimiento(v.cumplimiento)} />,
            },
            {
              clave: "crec",
              titulo: "vs año anterior",
              alinear: "der",
              valor: (v) => v.crecimiento ?? -999,
              celda: (v) =>
                v.crecimiento === null ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  <span className={v.crecimiento >= 0 ? "text-emerald-600" : "text-rose-600"}>
                    {v.crecimiento >= 0 ? "▲" : "▼"} {Math.abs(v.crecimiento).toFixed(1)} %
                  </span>
                ),
            },
            { clave: "clientes", titulo: "Clientes", alinear: "der", valor: (v) => v.clientes, celda: (v) => numero(v.clientes) },
            { clave: "ticket", titulo: "Ticket promedio", alinear: "der", valor: (v) => v.ticket, celda: (v) => dineroCompleto(v.ticket) },
          ]}
        />
      </Tarjeta>

      <div className={`grid grid-cols-1 gap-6 ${porCanal ? "xl:grid-cols-2" : "xl:grid-cols-3"}`}>
        <Tarjeta
          titulo={porCanal ? "Ventas por canal" : "Ventas por distribuidor"} acento="naranja" icono={Building2}
          subtitulo="Quién mueve más producto"
          alto={340}
          estado={{ cargando: distribuidores.cargando && !distribuidores.datos, error: distribuidores.error, vacio: !barrasDistribuidores.length, reintentar: distribuidores.reintentar }}
        >
          <BarrasHorizontales datos={barrasDistribuidores} anchoEtiquetas={150} />
        </Tarjeta>
        {!porCanal && (
          <Tarjeta
            titulo="Ventas por tipo de distribuidor" acento="violeta" icono={PieChart}
            subtitulo="Cadena propia, franquicias, mayoreo y digital"
            alto={340}
            estado={{ cargando: tipos.cargando && !tipos.datos, error: tipos.error, vacio: !donaTipos.length, reintentar: tipos.reintentar }}
          >
            <Dona datos={donaTipos} />
          </Tarjeta>
        )}
        <Tarjeta
          titulo="Mejores tiendas" acento="turquesa" icono={Store}
          subtitulo="Las 10 con más ventas"
          alto={340}
          estado={{ cargando: tiendas.cargando && !tiendas.datos, error: tiendas.error, vacio: !barrasTiendas.length, reintentar: tiendas.reintentar }}
        >
          <BarrasHorizontales datos={barrasTiendas} anchoEtiquetas={150} />
        </Tarjeta>
      </div>
    </Pagina>
  );
}
