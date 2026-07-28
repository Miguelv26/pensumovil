import type { Metadata, Viewport } from 'next'
import './globals.css'

import ThemeToggle from '@/components/ThemeToggle'

export const metadata: Metadata = {
  title: 'PensuMovil',
  description: 'Visualiza prerrequisitos y dependencias de cursos',
  icons: {
    icon: '/favicon.ico.png',
  },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
}

import { ThemeProvider } from "@/lib/themeContext";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="m-0 p-0 overflow-x-hidden">
        <ThemeProvider>
          <ThemeToggle />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
