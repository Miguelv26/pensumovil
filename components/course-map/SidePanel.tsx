'use client'

import { useEffect, type ReactNode } from 'react'
import { motion } from 'framer-motion'

export type SidePanelTab = 'progreso' | 'detalle' | 'historial'

const TAB_LABELS: Record<SidePanelTab, string> = {
  progreso: 'Progreso',
  detalle: 'Detalle',
  historial: 'Historial',
}

type SidePanelProps = {
  tab: SidePanelTab
  onSelectTab: (tab: SidePanelTab) => void
  onClose: () => void
  theme: 'dark' | 'light'
  progress: ReactNode
  detail: ReactNode
  history: ReactNode
}

function Tabs({ tabs, active, onSelect, theme }: { tabs: SidePanelTab[]; active: SidePanelTab; onSelect: (tab: SidePanelTab) => void; theme: 'dark' | 'light' }) {
  const isDark = theme === 'dark'
  return (
    <div role="tablist" aria-label="Panel lateral" className={`flex gap-0.5 rounded-lg p-0.5 ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
      {tabs.map(tab => {
        const selected = tab === active
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(tab)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              selected
                ? (isDark ? 'bg-slate-600 text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm')
                : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        )
      })}
    </div>
  )
}

function CloseButton({ onClose, theme, label }: { onClose: () => void; theme: 'dark' | 'light'; label: string }) {
  const isDark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      title={label}
      className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  )
}

/**
 * Panel lateral de escritorio (≥1024 px): pestañas Progreso, Detalle e Historial en una sola
 * columna, para que el mapa ocupe todo el alto. El detalle de un curso abre la pestaña Detalle.
 */
export default function SidePanel({ tab, onSelectTab, onClose, theme, progress, detail, history }: Readonly<SidePanelProps>) {
  const isDark = theme === 'dark'
  return (
    <aside
      data-testid="side-panel"
      className={`hidden w-[340px] flex-shrink-0 flex-col border-l lg:flex ${isDark ? 'border-slate-800 bg-slate-950/70 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}
    >
      <div className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
        <Tabs tabs={['progreso', 'detalle', 'historial']} active={tab} onSelect={onSelectTab} theme={theme} />
        <CloseButton onClose={onClose} theme={theme} label="Ocultar panel" />
      </div>
      <div role="tabpanel" aria-label={TAB_LABELS[tab]} className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'progreso' && progress}
        {tab === 'detalle' && detail}
        {tab === 'historial' && history}
      </div>
    </aside>
  )
}

/**
 * Lo mismo para pantallas sin panel lateral (<1024 px): una hoja inferior con Progreso e
 * Historial. El detalle de un curso ya tiene su propia hoja (CourseDetailMobilePanel).
 */
export function SidePanelSheet({
  tab,
  onSelectTab,
  onClose,
  theme,
  progress,
  history,
}: Readonly<Omit<SidePanelProps, 'detail' | 'tab'> & { tab: Exclude<SidePanelTab, 'detalle'> }>) {
  const isDark = theme === 'dark'
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return (
    <div className="lg:hidden">
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={TAB_LABELS[tab]}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[80vh] flex-col rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:right-3 sm:bottom-3 sm:w-[380px] sm:rounded-2xl sm:border ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`mx-auto mt-2 h-1 w-10 rounded-full sm:hidden ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
        <div className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <Tabs tabs={['progreso', 'historial']} active={tab} onSelect={onSelectTab} theme={theme} />
          <CloseButton onClose={onClose} theme={theme} label="Cerrar" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'progreso' ? progress : history}
        </div>
      </motion.div>
    </div>
  )
}
