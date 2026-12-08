"use client";

import { createContext, useContext } from "react";
import { COOKIE_GIRO, type Giro } from "@/lib/giros";

type GiroCtx = {
  giro: Giro;
  cambiarGiro: (id: string) => void;
};

const GiroContext = createContext<GiroCtx | null>(null);

// El giro inicial lo decide el servidor (según la cookie) para que no parpadee al cargar.
export function GiroProvider({ giro, children }: { giro: Giro; children: React.ReactNode }) {
  const cambiarGiro = (id: string) => {
    document.cookie = `${COOKIE_GIRO}=${id}; path=/; max-age=31536000; samesite=lax`;
    window.location.assign("/"); // cada giro abre en su pantalla de inicio
  };
  return <GiroContext.Provider value={{ giro, cambiarGiro }}>{children}</GiroContext.Provider>;
}

export function useGiro() {
  const ctx = useContext(GiroContext);
  if (!ctx) throw new Error("useGiro debe usarse dentro de GiroProvider");
  return ctx;
}
