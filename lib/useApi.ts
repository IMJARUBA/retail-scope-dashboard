"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Pide datos a la API. Si falla por un corte momentáneo reintenta solo (hasta 3 veces)
// y, si de verdad no se puede, avisa en pantalla en vez de romper.
export function useApi<T = any>(ruta: string, filtros?: Record<string, string>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const vivo = useRef(true);

  const url = `${ruta}${filtros ? `${ruta.includes("?") ? "&" : "?"}${new URLSearchParams(filtros).toString()}` : ""}`;

  useEffect(() => {
    vivo.current = true;
    let temporizador: ReturnType<typeof setTimeout>;
    setCargando(true);
    setError(false);

    const pedir = (n: number) => {
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        })
        .then((d) => {
          if (!vivo.current) return;
          setDatos(d);
          setCargando(false);
        })
        .catch(() => {
          if (!vivo.current) return;
          if (n < 2) temporizador = setTimeout(() => pedir(n + 1), 800 * (n + 1));
          else {
            setError(true);
            setCargando(false);
          }
        });
    };
    pedir(0);

    return () => {
      vivo.current = false;
      clearTimeout(temporizador);
    };
  }, [url, intento]);

  const reintentar = useCallback(() => setIntento((i) => i + 1), []);
  return { datos, cargando, error, reintentar };
}

// Devuelve siempre una lista (aunque la API haya devuelto otra cosa).
export function comoLista<T = any>(d: unknown): T[] {
  return Array.isArray(d) ? (d as T[]) : [];
}
