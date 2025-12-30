import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Radar de Prerrequisitos',
  description: 'Visualiza prerrequisitos y dependencias de cursos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="m-0 p-0 overflow-hidden">
        {children}
      </body>
    </html>
  )
}
