
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import type { Metadata, Viewport } from "next";


export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,     
  userScalable: false,  
};

export const metadata: Metadata = {
  title: "V.I.S.A. - Controle de Estoque",
  description: "Visualização Interna de Suprimentos Armazenados",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-br">
      <body>{children}</body>
    </html>
  );
}