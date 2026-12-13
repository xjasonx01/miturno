import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

// Viewport explícito: el ancho siempre es el del dispositivo y viewport-fit
// deja que la app ocupe también las zonas con notch en móviles modernos.
// themeColor pinta la barra del navegador del color de marca de MiTurno.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MiTurno — Agenda turnos con los mejores negocios de tu zona",
  description:
    "Estilistas, manicuristas, barberos y más: mira su calendario de turnos, elige un día disponible y agenda por WhatsApp, sin registros.",
  keywords: ["turnos", "citas", "reservas", "agenda", "negocios", "estilista", "manicura", "barbería", "MiTurno"],
  authors: [{ name: "MiTurno" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "MiTurno — Agenda turnos con los mejores negocios de tu zona",
    description:
      "Calendario de turnos en verde y rojo: toca un día disponible y agenda por WhatsApp directamente con el negocio.",
    siteName: "MiTurno",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MiTurno — Turnos por WhatsApp",
    description: "Agenda turnos con los mejores negocios de tu zona.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
