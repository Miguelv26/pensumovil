/**
 * Registro de paneles de ayuda
 *
 * Mapeo centralizado de helpPanelId → componente de React.
 * Permite que nuevas carreras declaren sus paneles de ayuda de forma declarativa en el catalogo,
 * sin hardcodear imports de componentes en toda la app.
 *
 * Patron: helpPanelId (desde el catalogo) → funcion de componente
 * - null o undefined = sin panel de ayuda
 * - string = componente de panel de ayuda registrado
 */

'use client'

import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'
import type { ReactNode } from 'react'

export type HelpPanelId = string

export type HelpPanelComponent = (props?: any) => ReactNode

export const helpPanelRegistry: Record<string, HelpPanelComponent> = {
  'isis-2025-reformed': HelpPanelIsis2025,
  'isis-old': HelpPanelIsisOld,
}

export function registerHelpPanel(helpPanelId: string, component: HelpPanelComponent): void {
  helpPanelRegistry[helpPanelId] = component
}

/**
 * Obtiene el componente del panel de ayuda por ID.
 * @param helpPanelId - Identificador del panel de ayuda desde catalogo o configuracion
 * @returns Funcion componente o null si no hay panel de ayuda
 */
export function getHelpPanelComponent(helpPanelId: HelpPanelId | string | null | undefined): HelpPanelComponent | null {
  if (!helpPanelId) return null

  const component = helpPanelRegistry[helpPanelId]
  
  // Si no se encuentra, no hay panel de ayuda (degradacion elegante)
  return component ?? null
}
