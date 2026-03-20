/**
 * Help Panel Registry
 *
 * Centralized mapping of helpPanelId → React component.
 * Allows new careers to declare their help panels declaratively in the catalog,
 * without hardcoding component imports throughout the app.
 *
 * Pattern: helpPanelId (from catalog) → component function
 * - null or undefined = no help panel
 * - string = registered help panel component
 */

'use client'

import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'
import type { ReactNode } from 'react'

export type HelpPanelId = 'isis-2025-reformed' | 'isis-old'

export type HelpPanelComponent = (props?: any) => ReactNode

export const helpPanelRegistry: Record<HelpPanelId, HelpPanelComponent> = {
  'isis-2025-reformed': HelpPanelIsis2025,
  'isis-old': HelpPanelIsisOld,
}

/**
 * Get help panel component by ID.
 * @param helpPanelId - Help panel identifier from catalog or config
 * @returns Component function or null if no help panel
 */
export function getHelpPanelComponent(helpPanelId: HelpPanelId | string | null | undefined): HelpPanelComponent | null {
  if (!helpPanelId) return null
  
  const normalized = helpPanelId as HelpPanelId
  const component = helpPanelRegistry[normalized]
  
  // If not found, no help panel (graceful degradation)
  return component ?? null
}
