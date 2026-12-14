import type { Metadata, Viewport } from "next";
import { Baloo_2, Figtree } from "next/font/google";
import { MARCA } from "@/config/marca";
import "./globals.css";

const titulo = Baloo_2({ variable: "--fonte-titulo", subsets: ["latin"], weight: ["700", "800"] });
const texto = Figtree({ variable: "--fonte-texto", subsets: ["latin"] });

// Todas as telas dependem de quem está logado ou da logo salva no banco.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: `Cartão fidelidade ${MARCA.nome}`, template: `%s | ${MARCA.nome}` },
  description: `Junte 10 geladinhos no ${MARCA.nome} e ganhe 1 grátis.`,
};

export const viewport: Viewport = { themeColor: "#e6f1f3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
