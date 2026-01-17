import type { Metadata } from 'next'
import './globals.css'

import HelpPanel from '@/components/HelpPanel'
import ThemeToggle from '@/components/ThemeToggle'

export const metadata: Metadata = {
  title: 'PensuMovil',
  description: 'Visualiza prerrequisitos y dependencias de cursos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="m-0 p-0 overflow-hidden">
        <ThemeToggle />
        {children}
        <HelpPanel />
      </body>
    </html>
  )
}
