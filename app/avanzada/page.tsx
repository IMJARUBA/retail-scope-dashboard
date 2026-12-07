"use client";

import { useMemo } from "react";
import { ResponsiveContainer, Treemap } from "recharts";
import { Percent, PieChart, Repeat, ShoppingBag, Layers, Users, BarChart3, Grid3x3, Waves, Store } from "lucide-react";

import { useFilters } from "@/context/FiltersContext";
import { comoLista, useApi } from "@/lib/useApi";
import { dineroCorto, previoPorCrecimiento, previoPorDiferencia, textoAnterior, aNum, dinero, dineroCompleto, mesCorto, numero, porcentaje } from "@/lib/formato";
import { COLORES, color } from "@/lib/tema";
import { Kpi, MapaCalor, Pagina, Tarjeta } from "@/components/ui";
import { BarrasHorizontales, Cascada, DiagramaCaja, Histograma, SerieTiempo } from "@/components/graficas";

// Cada rectángulo del treemap: nombre, ventas y porcentaje del total.
function CeldaTreemap(props: any) {
  const { x, y, width, height, index, name, size, total } = props;
  if (width < 4 || height < 4) return null;
  const maxCar = Math.max(6, Math.floor((width - 20) / 7));
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of String(name).split(" ")) {
    if (actual && `${actual} ${palabra}`.length > maxCar) {
      lineas.push(actual);
      actual = palabra;
    } else actual = actual ? `${actual} ${palabra}` : palabra;
  }
  if (actual) lineas.push(actual);
  const alto = lineas.length * 16 + 38;
  const cabe = width > 70 && height > alto;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={8} fill={color(index)} fillOpacity={0.9} stroke="#ffffff" strokeWidth={3} />
      {cabe && (
        <>
          {lineas.map((l, i) => (
            <text key={i} x={x + 10} y={y + 20 + i * 16} fill="#fff" fontSize={13} fontWeight={500}>
              {l}
            </text>
          ))}
          <text x={x + 10} y={y + 20 + lineas.length * 16 + 4} fill="rgba(255,255,255,.92)" fontSize={11}>
            {width > 150 ? dinero(size) : dineroCorto(size)}
          </text>
          <text x={x + 10} y={y + 20 + lineas.length * 16 + 20} fill="rgba(255,255,255,.85)" fontSize={11}>
            {porcentaje((aNum(size) / (total || 1)) * 100, 0)} del total
          </text>
        </>
      )}
    </g>
  );
}

export default function AnaliticaAvanzada() {
  const { filters } = useFilters();
  const kpiClientes = useApi<any>("/api/customer-kpis", filters);
  const kpiProductos = useApi<any>("/api/portfolio-kpis", filters);
  const kpiGeneral = useApi<any>("/api/kpis", filters);
  const treemap = useApi("/api/avanzada-treemap", filters);
  const ticket = useApi<any>("/api/distribucion-ticket", filters);
  const cajaCanal = useApi("/api/caja-estadisticas?por=canal", filters);
  const cajaCategoria = useApi("/api/caja-estadisticas?por=categoria", filters);
  const semana = useApi("/api/calor-semana", filters);
  const puente = useApi("/api/puente-crecimiento", filters);
  const canales = useApi("/api/avanzada-channel-mix", filters);
  const embudo = useApi("/api/avanzada-funnel", filters);

  const kc = kpiClientes.datos ?? {};
  const kp = kpiProductos.datos ?? {};
  const kg = kpiGeneral.datos ?? {};
  const cargandoKpi = (kpiClientes.cargando && !kpiClientes.datos) || (kpiProductos.cargando && !kpiProductos.datos);

  const categorias = useMemo(
    () => comoLista(treemap.datos).map((c) => ({ name: c.name as string, size: aNum(c.size) })).sort((a, b) => b.size - a.size),
    [treemap.datos],
  );
  const totalCategorias = categorias.reduce((s, c) => s + c.size, 0);

  const cajas = (d: any) =>
    comoLista(d).map((c, i) => ({ nombre: c.grupo as string, p5: aNum(c.p5), p25: aNum(c.p25), p50: aNum(c.p50), p75: aNum(c.p75), p95: aNum(c.p95), n: aNum(c.n), color: color(i) }));
  const cajasCanal = useMemo(() => cajas(cajaCanal.datos), [cajaCanal.datos]);
  const cajasCategoria = useMemo(() => cajas(cajaCategoria.datos), [cajaCategoria.datos]);

  const rangos = useMemo(() => (ticket.datos?.bins ?? []).map((b: any) => ({ desde: aNum(b.desde), hasta: aNum(b.hasta), n: aNum(b.n) })), [ticket.datos]);
  const est = ticket.datos?.stats;

  const calor = useMemo(() => {
    const filas = comoLista(semana.datos);
    const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    return dias.map((_, d) => Array.from({ length: 12 }, (_, m) => aNum(filas.find((f) => f.dia === d + 1 && f.mes === m + 1)?.ventas)));
  }, [semana.datos]);
  const diasSemana = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  const pasos = useMemo(() => {
    const filas = comoLista(puente.datos);
    return {
      inicio: filas.reduce((s, f) => s + aNum(f.anterior), 0),
      fin: filas.reduce((s, f) => s + aNum(f.actual), 0),
      lista: filas.map((f) => ({ nombre: f.categoria as string, cambio: aNum(f.actual) - aNum(f.anterior) })).sort((a, b) => b.cambio - a.cambio),
    };
  }, [puente.datos]);
  const anioElegido = filters.year;

  const pesoCanales = useMemo(
    () =>
      comoLista(canales.datos).map((m) => {
        const t = aNum(m.retail) + aNum(m.online) + aNum(m.b2b) || 1;
        return { etiqueta: mesCorto(m.month_num), tiendas: (aNum(m.retail) / t) * 100, mayoreo: (aNum(m.b2b) / t) * 100, enLinea: (aNum(m.online) / t) * 100 };
      }),
    [canales.datos],
  );

  const etapas = useMemo(() => {
    const filas = comoLista(embudo.datos);
    const base = aNum(filas[0]?.value) || 1;
    return filas.map((f, i) => ({ nombre: String(f.name), valor: aNum(f.value), color: color(i), detalle: porcentaje((aNum(f.value) / base) * 100, 0) }));
  }, [embudo.datos]);

  return (
    <Pagina titulo="Analítica avanzada" descripcion="Para descubrir oportunidades: qué categorías pesan más, qué productos son estrellas y cómo cambian los canales.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi titulo="Retención de clientes" valor={porcentaje(kc.retention_rate)} variacion={kc.yoy_retention} anterior={textoAnterior(filters.year, porcentaje(previoPorDiferencia(kc.retention_rate, kc.yoy_retention)))} icono={Repeat} acento="violeta" cargando={cargandoKpi} />
        <Kpi titulo="Compra por cliente" valor={dineroCompleto(kc.avg_ticket_per_customer)} variacion={kc.yoy_ticket} anterior={textoAnterior(filters.year, dineroCompleto(previoPorCrecimiento(kc.avg_ticket_per_customer, kc.yoy_ticket)))} icono={ShoppingBag} acento="ambar" cargando={cargandoKpi} />
        <Kpi titulo="Margen promedio" valor={porcentaje(kg.avg_margin)} nota="sobre ventas netas" icono={Percent} acento="verde" cargando={cargandoKpi} />
        <Kpi titulo="Concentración 80/20" valor={porcentaje(kp.top20_contribution)} nota="de ventas viene del 20 % de productos" icono={PieChart} acento="turquesa" cargando={cargandoKpi} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="Peso de cada categoría" acento="azul" icono={Layers}
          subtitulo="Entre más grande el cuadro, más ventas aporta la categoría"
          alto={380}
          className="xl:col-span-3"
          estado={{ cargando: treemap.cargando && !treemap.datos, error: treemap.error, vacio: !categorias.length, reintentar: treemap.reintentar }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <Treemap data={categorias} dataKey="size" stroke="#ffffff" isAnimationActive={false} content={<CeldaTreemap total={totalCategorias} />} />
          </ResponsiveContainer>
        </Tarjeta>

        <Tarjeta
          titulo="Clientes que vuelven a comprar" acento="verde" icono={Users}
          subtitulo="De todos los clientes, cuántos compran 2, 4 o 7 veces o más"
          alto={380}
          className="xl:col-span-2"
          estado={{ cargando: embudo.cargando && !embudo.datos, error: embudo.error, vacio: !etapas.length, reintentar: embudo.reintentar }}
        >
          <BarrasHorizontales datos={etapas} formato={numero} anchoEtiquetas={160} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="¿Cuánto compra la gente en cada visita?" acento="naranja" icono={BarChart3}
          subtitulo="Histograma: cada barra cuenta cuántas compras cayeron en ese rango de monto"
          alto={340}
          className="xl:col-span-3"
          estado={{ cargando: ticket.cargando && !ticket.datos, error: ticket.error, vacio: !rangos.length, reintentar: ticket.reintentar }}
        >
          <Histograma rangos={rangos} mediana={est?.mediana} promedio={est?.promedio} formato={dineroCompleto} />
        </Tarjeta>
        <Tarjeta
          titulo="Lo típico en cada canal" acento="turquesa" icono={Store}
          subtitulo="Diagrama de caja: la caja es donde está la mitad de las compras; la raya negra, el valor típico"
          alto={340}
          className="xl:col-span-2"
          estado={{ cargando: cajaCanal.cargando && !cajaCanal.datos, error: cajaCanal.error, vacio: !cajasCanal.length, reintentar: cajaCanal.reintentar }}
        >
          <DiagramaCaja datos={cajasCanal} formato={dinero} />
        </Tarjeta>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo="Cuánto vale cada venta, por categoría" acento="violeta" icono={BarChart3}
          subtitulo="Cajas largas = ventas muy distintas entre sí; cajas cortas = precios parejos"
          alto={380}
          className="xl:col-span-2"
          estado={{ cargando: cajaCategoria.cargando && !cajaCategoria.datos, error: cajaCategoria.error, vacio: !cajasCategoria.length, reintentar: cajaCategoria.reintentar }}
        >
          <DiagramaCaja datos={cajasCategoria} formato={dinero} />
        </Tarjeta>
        <Tarjeta
          titulo="¿Qué día de la semana se vende más?" acento="azul" icono={Grid3x3}
          subtitulo="Mapa de calor: más intenso = más ventas ese día de la semana en ese mes"
          alto={380}
          className="xl:col-span-3"
          estado={{ cargando: semana.cargando && !semana.datos, error: semana.error, vacio: !calor.flat().some((v) => v > 0), reintentar: semana.reintentar }}
        >
          <MapaCalor filas={diasSemana} columnas={Array.from({ length: 12 }, (_, i) => mesCorto(i + 1))} valores={calor} formato={dineroCorto} normalizar="global" />
        </Tarjeta>
      </div>

      <Tarjeta
        titulo="¿De dónde viene el crecimiento?" acento="verde" icono={Waves}
        subtitulo={`Cascada: cuánto sumó (verde) o restó (rojo) cada categoría entre ${Number(anioElegido) - 1} y ${anioElegido}`}
        alto={340}
        estado={{ cargando: puente.cargando && !puente.datos, error: puente.error, vacio: !pasos.lista.length, reintentar: puente.reintentar }}
      >
        <Cascada inicio={pasos.inicio} fin={pasos.fin} pasos={pasos.lista} etiquetaInicio={String(Number(anioElegido) - 1)} etiquetaFin={String(anioElegido)} />
      </Tarjeta>

      <Tarjeta
        titulo="Cambio en el peso de cada canal" acento="cielo" icono={Layers}
        subtitulo="Porcentaje de las ventas de cada mes que viene de tiendas, mayoreo y venta en línea"
        alto={300}
        estado={{ cargando: canales.cargando && !canales.datos, error: canales.error, vacio: !pesoCanales.length, reintentar: canales.reintentar }}
      >
        <SerieTiempo
          datos={pesoCanales}
          apilado
          formato={(n) => `${Math.round(n)}%`}
          series={[
            { clave: "tiendas", nombre: "Tiendas", color: COLORES.azul, tipo: "area" },
            { clave: "mayoreo", nombre: "Mayoreo", color: COLORES.violeta, tipo: "area" },
            { clave: "enLinea", nombre: "En línea", color: COLORES.turquesa, tipo: "area" },
          ]}
        />
      </Tarjeta>
    </Pagina>
  );
}
