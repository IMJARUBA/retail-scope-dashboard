import { NextRequest, NextResponse } from "next/server";

// Filtro de seguridad para toda la API: los filtros del tablero (año, región,
// distribuidor, canal...) solo pueden llevar letras, números y signos simples.
// Así ninguna consulta recibe comillas ni caracteres que alteren el SQL.
const VALOR_SEGURO = /^[\p{L}\p{N} _.,:&()%+-]{0,80}$/u;
// El año entra sin comillas en algunas consultas: solo se acepta un año de 4 dígitos o "ALL".
const ANIO_SEGURO = /^(\d{4}|ALL)?$/;

export function proxy(request: NextRequest) {
  for (const [clave, valor] of request.nextUrl.searchParams) {
    if (!VALOR_SEGURO.test(valor) || valor.includes("--") || (clave === "year" && !ANIO_SEGURO.test(valor))) {
      return NextResponse.json({ error: "Filtro no válido" }, { status: 400 });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
