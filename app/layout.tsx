import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { FiltersProvider } from "@/context/FiltersContext";
import GlobalFilters from "@/components/GlobalFilters";
import Asistente from "@/components/Asistente";
import { GiroProvider } from "@/context/GiroContext";
import { COOKIE_GIRO, giroPorId } from "@/lib/giros";
import { cookies } from "next/headers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Retail Scope | Analítica para tu negocio",
  description: "Plataforma de inteligencia de negocios: ventas, clientes, portafolio y fuerza comercial en un solo lugar.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const giro = giroPorId((await cookies()).get(COOKIE_GIRO)?.value);

  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-[#f8fafc] text-slate-900 antialiased`}>
        <GiroProvider giro={giro}>
        <FiltersProvider>
        <div className="flex min-h-screen w-full">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <GlobalFilters />
            <main className="mx-auto w-full max-w-[1600px] p-5 md:p-8">{children}</main>
          </div>
        </div>
        <Asistente />
        </FiltersProvider>
        </GiroProvider>
      </body>
    </html>
  );
}