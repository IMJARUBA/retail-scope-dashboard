// Estilo común de todas las gráficas: una sola paleta y un solo aspecto.
// Diseño claro (blanco, gris azulado e índigo), el mismo lenguaje visual de los tableros de Iberofármacos.

export const PALETA = ["#6366f1", "#f79646", "#9bbb59", "#38bdf8", "#ec4899", "#14b8a6", "#f59e0b", "#8b5cf6"];
export const color = (i: number) => PALETA[i % PALETA.length];

export const COLORES = {
  primario: "#4f46e5",
  azul: "#6366f1",
  verde: "#10b981",
  ambar: "#f59e0b",
  rojo: "#ef4444",
  violeta: "#8b5cf6",
  turquesa: "#14b8a6",
  naranja: "#f79646",
  cielo: "#38bdf8",
  texto: "#1e293b",
  tenue: "#64748b",
  suave: "#94a3b8",
  borde: "#e2e8f0",
  superficie: "#ffffff",
};

export const EJE = {
  tick: { fill: COLORES.tenue, fontSize: 11, fontWeight: 600 },
  axisLine: false,
  tickLine: false,
} as const;

export const REJILLA = {
  stroke: COLORES.borde,
  strokeDasharray: "3 3",
  vertical: false,
} as const;

export const TOOLTIP = {
  contentStyle: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    color: COLORES.texto,
    boxShadow: "0 12px 32px rgba(15,23,42,.14)",
    fontSize: 12,
    fontWeight: 600,
    padding: "8px 12px",
  },
  labelStyle: { color: COLORES.tenue, marginBottom: 4, fontWeight: 700 },
  itemStyle: { color: COLORES.texto },
  cursor: { fill: "rgba(99,102,241,.07)" },
} as const;

// Semáforo de cumplimiento de metas.
export function colorCumplimiento(pct: number) {
  return pct >= 100 ? COLORES.verde : pct >= 90 ? COLORES.ambar : COLORES.rojo;
}
