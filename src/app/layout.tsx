import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
// import "@/styles/globals.css";
import './globals.css';
import AppShell from "@/components/layout/AppShell";
import { SCRIPT_TEMA } from "@/components/layout/tema";
import { AlertProvider } from "@/components/ui/AlertContext";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: '--font-space-grotesk',
});

export const metadata: Metadata = {
  title: "WSS Service Solutions",
  description: "Sistema de Gerenciamento de Serviços de Informática",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <AlertProvider>
          <AppShell>{children}</AppShell>
        </AlertProvider>
      </body>
    </html>
  );
}

