import type { Metadata, Viewport } from 'next'
import { Atkinson_Hyperlegible_Next } from 'next/font/google'
import './globals.css'
import './malla.css'

import ThemeToggle from '@/components/ThemeToggle'

export const metadata: Metadata = {
  title: 'PensuMovil',
  description: 'Tu pensum, para planearlo a tu manera: marca lo que ya viste y organiza lo que te falta.',
  icons: {
    icon: '/favicon.ico.png',
  },
}

// Fuente del diseno de malla: pensada para leerse bien en pantallas chicas y con codigos de curso.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-atkinson', display: 'swap' })

export const viewport: Viewport = {
  viewportFit: 'cover',
}

import { ThemeProvider } from "@/lib/themeContext";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={atkinson.variable}>
      <body className="m-0 p-0 overflow-x-hidden">
        <ThemeProvider>
          <ThemeToggle />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
