'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'framer-motion'
import type { CurriculumConfig } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import { AREA_ACCENTS, formatAreaLabel, resolveAreaAccentKey, hexToRgba } from '@/lib/courseAccents'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { useTheme } from '@/lib/themeContext'
import type { GeneralEducationProgress } from '@/lib/generaleducationrequirements'
import type { ManualCheckId, ManualRequirement } from '@/lib/manualRequirements'
import GeneralEducationChecklist from './GeneralEducationChecklist'
import AreaProgressSection from './AreaProgressSection'
import type { AreaProgress } from '@/lib/areaProgress'
import type { TransitionChecklistData } from './TransitionChecklistSection'
import CourseSearch, { SearchIcon, type CourseSearchItem } from './CourseSearch'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type HistoryMove = {
  code: string
  from: number
  to: number
}

type HistoryRecord = {
  timestamp: number
  moves: HistoryMove[]
}

export type CourseMapToolbarProps = {
  // Metadatos del pensum
  curriculumConfig?: CurriculumConfig
  reformStatusLabel: string
  onBack?: () => void
  careerLabel?: string
  viewLabel?: string

  // Acciones de layout
  onFormat: () => void
  onResetLayout: () => void

  // Drag
  isDragEnabled: boolean
  onToggleDrag: () => void

  // Undo / Redo
  canUndo: boolean
  onUndoLastMove: () => void
  canRedo: boolean
  onRedoLastMove: () => void

  // Historial
  showHistoryPanel: boolean
  onToggleHistoryPanel: () => void
  historyActions: HistoryRecord[]
  onClearHistory: () => void
  displayLabelBySemester: Map<number, string>
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined

  // Áreas
  isAreaApplicable: boolean
  showAreasPanel: boolean
  onToggleAreasPanel: () => void
  areaKeys: string[]
  areaSource: Record<string, CourseAccent>
  // Nombre legible (con mayusculas y tildes) y cantidad de cursos por clave de area.
  areaLabels?: Map<string, string>
  areaCourseCounts?: Map<string, number>
  selectedAreas: Set<string>
  onToggleArea: (area: string) => void
  onSelectAllAreas: () => void
  onClearAllAreas: () => void

  // Paneles externos
  hasTour: boolean
  onStartTour: () => void
  onOpenElectivasInfo: () => void

  // Exportar / compartir
  onExportPdf: () => void
  onGenerateShareLink: () => void

  // Limpiar
  onClearAll: () => void

  // Buscador de cursos del encabezado de celular (sin onSelectSearchResult no se muestra)
  searchEntries?: CourseSearchItem[]
  onSelectSearchResult?: (code: string) => void

  // Progreso
  progressPercent: number
  completedCredits: number
  totalCredits: number
  progressCareerLabel: string

  theme: 'dark' | 'light'
}

// ── Panel de áreas ────────────────────────────────────────────────────────────

function AreasPanel({
  areaKeys,
  areaSource,
  areaLabels,
  areaCourseCounts,
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  theme,
}: Pick<
  CourseMapToolbarProps,
  'areaKeys' | 'areaSource' | 'areaLabels' | 'areaCourseCounts' | 'selectedAreas' | 'onToggleArea' | 'onSelectAllAreas' | 'onClearAllAreas' | 'theme'
>) {
  const isDark = theme === 'dark'
  const activeCount = areaKeys.filter(a => selectedAreas.has(resolveAreaAccentKey(a))).length
  const linkBtn = `rounded-full px-2.5 py-1 text-xs font-semibold transition ${
    isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200/70'
  }`

  return (
    <div className={`mt-3 rounded-xl border p-3 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Áreas</p>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Mostrando {activeCount} de {areaKeys.length}. Toca un área para ocultarla o mostrarla.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onSelectAllAreas} className={linkBtn}>Todas</button>
          <button type="button" onClick={onClearAllAreas} className={linkBtn}>Ninguna</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {areaKeys.map(a => {
          const key = resolveAreaAccentKey(a)
          const active = selectedAreas.has(key)
          const accent = (areaSource as Record<string, CourseAccent | undefined>)[key] ?? AREA_ACCENTS[key as keyof typeof AREA_ACCENTS]
          const color = accent?.border ?? '#94a3b8'
          const count = areaCourseCounts?.get(key)
          const label = formatAreaLabel(a, areaLabels)

          return (
            <button
              key={a}
              type="button"
              onClick={() => onToggleArea(a)}
              aria-pressed={active}
              title={active ? `Ocultar ${label}` : `Mostrar ${label}`}
              className={`group inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-2.5 text-[13px] leading-none transition hover:-translate-y-px hover:shadow-sm ${
                active ? 'font-semibold shadow-sm' : 'font-medium'
              }`}
              style={{
                borderColor: active ? color : (isDark ? 'rgb(51, 65, 85)' : 'rgb(226, 232, 240)'),
                background: active
                  ? (isDark ? hexToRgba(color, 0.18) : (accent?.bg ?? hexToRgba(color, 0.12)))
                  : (isDark ? 'transparent' : 'rgb(248, 250, 252)'),
                color: active
                  ? (isDark ? '#f1f5f9' : (accent?.text ?? '#0f172a'))
                  : (isDark ? 'rgb(148, 163, 184)' : 'rgb(100, 116, 139)'),
              }}
            >
              {/* Punto relleno con check si el area esta visible; aro vacio si esta oculta. */}
              <span
                className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2"
                style={{ borderColor: color, background: active ? color : 'transparent' }}
                aria-hidden="true"
              >
                {active && (
                  <svg className="h-2.5 w-2.5 text-white" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </span>
              <span>{label}</span>
              {typeof count === 'number' && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
                  style={{
                    background: active ? hexToRgba(color, isDark ? 0.35 : 0.18) : (isDark ? 'rgb(30, 41, 59)' : 'rgb(226, 232, 240)'),
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Panel de historial ────────────────────────────────────────────────────────

function HistoryPanel({
  historyActions,
  onClearHistory,
  onClose,
  displayLabelBySemester,
  resolveCourseDisplayNameByCode,
  theme,
}: {
  historyActions: HistoryRecord[]
  onClearHistory: () => void
  onClose: () => void
  displayLabelBySemester: Map<number, string>
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined
  theme: 'dark' | 'light'
}) {
  const isDark = theme === 'dark'

  return (
    <div className={`mt-2 rounded-md border p-3 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
      <div className="mb-2 flex items-center justify-between">
        <strong className={`text-sm ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          Historial de cambios
        </strong>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { onClearHistory(); onClose() }}
            className="text-xs text-rose-600"
          >
            Limpiar historial
          </button>
          <button onClick={onClose} className="text-xs text-slate-500">
            Cerrar
          </button>
        </div>
      </div>
      <div className="max-h-48 space-y-2 overflow-auto text-xs">
        {historyActions.length > 0 ? (
          [...historyActions].reverse().map((rec, idx) => (
            <div
              key={`${rec.timestamp}-${idx}`}
              className="rounded p-2"
              style={{ background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}
            >
              <div className="text-[11px] font-semibold">
                {new Date(rec.timestamp).toLocaleString()}
              </div>
              <div className="mt-1 text-[12px]">
                {rec.moves
                  .map(m => {
                    const name = resolveCourseDisplayNameByCode(m.code) ?? m.code
                    const fromLabel = displayLabelBySemester.get(m.from) ?? `Sem ${m.from}`
                    const toLabel   = displayLabelBySemester.get(m.to)   ?? `Sem ${m.to}`
                    return `${m.code} — ${name}: ${fromLabel} → ${toLabel}`
                  })
                  .join(' · ')}
              </div>
            </div>
          ))
        ) : (
          <div className="text-slate-500">Sin cambios recientes</div>
        )}
      </div>
    </div>
  )
}

// ── Barra de progreso ─────────────────────────────────────────────────────────

type ProgressBarProps = Pick<
  CourseMapToolbarProps,
  'progressPercent' | 'completedCredits' | 'totalCredits' | 'progressCareerLabel' | 'theme'
> & {
  // Avance en requisitos de grado; null si el ruleset no esta registrado en
  // CAREER_GENERAL_EDUCATION_COMPLIANCE (lib/generaleducationrequirements.ts).
  generalEducationProgress?: GeneralEducationProgress[] | null
  generalEducationManualItems?: ManualRequirement[]
  onToggleGeneralEducationManualCheck?: (id: ManualCheckId) => void
  onOpenGeneralEducationInfo?: () => void
  generalEducationTransition?: TransitionChecklistData | null
  // Avance por area del pensum (lib/areaProgress.ts) y colores del panel de "Áreas".
  areaProgress?: AreaProgress[]
  areaAccents?: Record<string, CourseAccent>
}

function ProgressBar({
  progressPercent,
  completedCredits,
  totalCredits,
  progressCareerLabel,
  theme,
  generalEducationProgress,
  generalEducationManualItems = [],
  onToggleGeneralEducationManualCheck,
  onOpenGeneralEducationInfo,
  generalEducationTransition,
  areaProgress = [],
  areaAccents,
}: Readonly<ProgressBarProps>) {
  const isDark = theme === 'dark'

  return (
    <div data-tour="tour-progress" className={`w-full rounded-xl border px-3 py-2.5 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
      <div className="mb-2 flex items-end justify-between">
        <p className="text-2xl font-extrabold leading-none text-amber-500">{progressPercent}%</p>
        <div className="text-right">
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {completedCredits} de {totalCredits} créditos
          </p>
          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            De {progressCareerLabel}
          </p>
        </div>
      </div>
      <div className={`h-2 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
        <div
          className="h-2 rounded-full bg-amber-400 transition-all"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      {generalEducationProgress && generalEducationProgress.length > 0 && (
        <GeneralEducationChecklist
          items={generalEducationProgress}
          manualItems={generalEducationManualItems}
          onToggleManualCheck={onToggleGeneralEducationManualCheck}
          onOpenInfo={onOpenGeneralEducationInfo}
          theme={theme}
          transition={generalEducationTransition}
        />
      )}
      <AreaProgressSection areas={areaProgress} areaAccents={areaAccents} theme={theme} />
    </div>
  )
}

// ── Menú "Más" (escritorio) ───────────────────────────────────────────────────

type MoreMenuItem = {
  key: string
  label: string
  icon: string
  onSelect: () => void
  title?: string
  dataTour?: string
  destructive?: boolean
}

function focusMenuItem(menu: HTMLElement | null, index: number) {
  const items = menu?.querySelectorAll<HTMLElement>('[role="menuitem"]')
  if (!items || items.length === 0) return
  items[(index + items.length) % items.length].focus()
}

// Menú desplegable con el patrón "menu button" de WAI-ARIA: flechas, Inicio/Fin, Escape cierra y
// devuelve el foco al botón, Tab o un clic afuera lo cierran sin robar el foco.
function MoreMenu({
  items,
  triggerClassName,
  theme,
}: {
  items: MoreMenuItem[]
  triggerClassName: string
  theme: 'dark' | 'light'
}) {
  const isDark = theme === 'dark'
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const initialFocus = useRef<'first' | 'last'>('first')
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    focusMenuItem(menuRef.current, initialFocus.current === 'first' ? 0 : -1)
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openMenu = (focus: 'first' | 'last') => {
    initialFocus.current = focus
    setOpen(true)
  }

  const closeAndRestoreFocus = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); openMenu('first') }
    if (e.key === 'ArrowUp') { e.preventDefault(); openMenu('last') }
  }

  const onMenuKeyDown = (e: KeyboardEvent) => {
    const menuItems = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const current = menuItems.indexOf(document.activeElement as HTMLElement)
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); focusMenuItem(menuRef.current, current + 1); break
      case 'ArrowUp':   e.preventDefault(); focusMenuItem(menuRef.current, current - 1); break
      case 'Home':      e.preventDefault(); focusMenuItem(menuRef.current, 0); break
      case 'End':       e.preventDefault(); focusMenuItem(menuRef.current, -1); break
      case 'Escape':    e.preventDefault(); e.stopPropagation(); closeAndRestoreFocus(); break
      case 'Tab':       setOpen(false); break
    }
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu('first'))}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-tour="tour-more-menu"
        title="Más opciones"
        className={triggerClassName}
      >
        Más
        <svg className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </button>

      {open && (
        <motion.div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Más opciones"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.12 }}
          onKeyDown={onMenuKeyDown}
          className={`absolute right-0 top-full z-40 mt-1.5 w-64 rounded-xl border p-1.5 shadow-lg ${
            isDark ? 'border-slate-700 bg-slate-900 text-slate-100 shadow-black/40' : 'border-slate-200 bg-white text-slate-800 shadow-slate-900/10'
          }`}
        >
          {items.map(item => (
            <div key={item.key}>
              {item.destructive && (
                <div role="separator" className={`my-1.5 h-px ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
              )}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                title={item.title}
                data-tour={item.dataTour}
                onClick={() => { closeAndRestoreFocus(); item.onSelect() }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium outline-none transition ${
                  item.destructive
                    ? (isDark ? 'text-rose-300! hover:bg-rose-950/60 focus:bg-rose-950/60' : 'text-rose-700 hover:bg-rose-50 focus:bg-rose-50')
                    : (isDark ? 'hover:bg-slate-800 focus:bg-slate-800' : 'hover:bg-slate-100 focus:bg-slate-100')
                }`}
              >
                <span className={`w-4 text-center ${item.destructive ? '' : (isDark ? 'text-slate-400' : 'text-slate-500')}`} aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </button>
            </div>
          ))}
        </motion.div>
      )}
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function CourseMapToolbar({
  curriculumConfig,
  reformStatusLabel,
  onBack,
  careerLabel,
  viewLabel,
  onFormat,
  onResetLayout,
  isDragEnabled,
  onToggleDrag,
  canUndo,
  onUndoLastMove,
  canRedo,
  onRedoLastMove,
  showHistoryPanel,
  onToggleHistoryPanel,
  historyActions,
  onClearHistory,
  displayLabelBySemester,
  resolveCourseDisplayNameByCode,
  isAreaApplicable,
  showAreasPanel,
  onToggleAreasPanel,
  areaKeys,
  areaSource,
  areaLabels,
  areaCourseCounts,
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  hasTour,
  onStartTour,
  onOpenElectivasInfo,
  onExportPdf,
  onGenerateShareLink,
  onClearAll,
  searchEntries = [],
  onSelectSearchResult,
  progressPercent,
  completedCredits,
  totalCredits,
  progressCareerLabel,
  theme,
}: Readonly<CourseMapToolbarProps>) {
  const isDark = theme === 'dark'
  const [showMoreSheet, setShowMoreSheet] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const mobileSearchTriggerRef = useRef<HTMLButtonElement>(null)

  const btnIdle  = isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
  const btnEditing = isDark ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50' : 'border-amber-300 bg-amber-100 text-amber-900 ring-1 ring-amber-300'

  // Barra de escritorio: botones de una sola altura (h-8) para que todo quepa en una fila.
  const btnBar     = 'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/70'
  const btnOutline = isDark ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
  const btnActive  = isDark ? 'border-sky-700/70 bg-sky-950/60 text-sky-100' : 'border-sky-300 bg-sky-50 text-sky-900'
  const btnDragOn  = isDark ? 'border-emerald-700/60 bg-emerald-950/50 text-emerald-100' : 'border-emerald-300 bg-emerald-50 text-emerald-900'
  const btnPrimary = 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700 hover:border-sky-700'
  const btnIcon    = 'flex w-7 items-center justify-center text-base transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500/70'
  const btnIconIdle     = isDark ? 'bg-slate-900 text-slate-200 hover:bg-slate-800' : 'bg-white text-slate-700 hover:bg-slate-100'
  // `!` en los colores de texto: globals.css fuerza `.theme-dark button { color }` por fuera de las capas de Tailwind.
  const btnIconDisabled = isDark ? 'cursor-not-allowed bg-slate-900/40 text-slate-600!' : 'cursor-not-allowed bg-slate-50 text-slate-300'
  const { toggleTheme } = useTheme()
  const editsContext = useCurriculumEditsContext()
  const isEditing = editsContext?.isEditing ?? false
  const toggleEditing = () => editsContext?.setEditing(!isEditing)

  return (
    <div className={`@container rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-950/55' : 'border-slate-200 bg-slate-50/90'}`}>

      {/* Header compacto móvil: volver + título + menú "Más" */}
      <div className="flex sm:hidden items-center gap-2">
        {onBack && (
          <button
            onClick={onBack}
            data-tour="tour-change-plan"
            title="Cambiar pensum"
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-base ${btnIdle}`}
          >
            ←
          </button>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold leading-tight">{careerLabel ?? 'Planificador de pensum'}</h2>
          <p className={`truncate text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {viewLabel ?? `Vista ${curriculumConfig?.viewId ?? 'principal'}`}
          </p>
        </div>

        {onSelectSearchResult && (
          <button
            ref={mobileSearchTriggerRef}
            type="button"
            onClick={() => setMobileSearchOpen(open => !open)}
            aria-expanded={mobileSearchOpen}
            aria-label={mobileSearchOpen ? 'Cerrar buscador de cursos' : 'Buscar curso'}
            title="Buscar curso"
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg ${mobileSearchOpen ? `border ${btnActive}` : btnIdle}`}
          >
            <SearchIcon className="h-[18px] w-[18px]" />
          </button>
        )}

        <button
          onClick={() => setShowMoreSheet(true)}
          data-tour="tour-mobile-menu"
          title="Más opciones"
          className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-lg font-semibold ${btnIdle}`}
        >
          ⋮
        </button>
      </div>

      {/* Buscador de celular: se abre con la lupa del encabezado. En escritorio el campo vive en
          la fila de "Volver" (CourseMap.tsx) para no sumar ancho a esta barra de una sola fila. */}
      {onSelectSearchResult && mobileSearchOpen && (
        <div className={`mt-2 rounded-xl border p-1.5 sm:hidden ${isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-800'}`}>
          <CourseSearch
            variant="panel"
            entries={searchEntries}
            theme={theme}
            onSelect={code => { setMobileSearchOpen(false); onSelectSearchResult(code) }}
            onDismiss={() => { setMobileSearchOpen(false); mobileSearchTriggerRef.current?.focus() }}
          />
        </div>
      )}

      {/* Barra de escritorio: titulo + una sola fila de acciones. Las secundarias viven en "Más". */}
      <div className="hidden flex-wrap items-center justify-between gap-x-4 gap-y-2.5 sm:flex">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold leading-tight">{careerLabel ?? 'Pensum'}</h2>
          <p className={`truncate text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {viewLabel ?? `Vista ${curriculumConfig?.viewId ?? 'principal'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={onToggleDrag}
            aria-pressed={isDragEnabled}
            data-tour="tour-drag-toggle"
            title={isDragEnabled ? 'Desactivar movimiento de materias' : 'Activar movimiento de materias'}
            className={`${btnBar} ${isDragEnabled ? btnDragOn : btnOutline}`}
          >
            <span
              className={`relative h-4 w-7 flex-shrink-0 rounded-full transition-colors ${
                isDragEnabled ? 'bg-emerald-500' : (isDark ? 'bg-slate-600' : 'bg-slate-300')
              }`}
              aria-hidden="true"
            >
              <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${isDragEnabled ? 'left-3.5' : 'left-0.5'}`} />
            </span>
            Movimientos
          </button>

          <div className={`inline-flex h-8 overflow-hidden rounded-lg border ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <button
              type="button"
              onClick={onUndoLastMove}
              disabled={!canUndo}
              aria-label="Deshacer último movimiento"
              title="Deshacer último movimiento"
              className={`${btnIcon} ${canUndo ? btnIconIdle : btnIconDisabled}`}
            >
              ↶
            </button>
            <span className={`w-px ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} aria-hidden="true" />
            <button
              type="button"
              onClick={onRedoLastMove}
              disabled={!canRedo}
              aria-label="Rehacer último movimiento deshecho"
              title="Rehacer último movimiento deshecho"
              className={`${btnIcon} ${canRedo ? btnIconIdle : btnIconDisabled}`}
            >
              ↷
            </button>
          </div>

          {isAreaApplicable && (
            <button
              type="button"
              onClick={onToggleAreasPanel}
              aria-pressed={showAreasPanel}
              title={showAreasPanel ? 'Ocultar panel de Áreas' : 'Mostrar panel de Áreas'}
              className={`${btnBar} ${showAreasPanel ? btnActive : btnOutline}`}
            >
              <span aria-hidden="true">⚑</span> Áreas
            </button>
          )}

          {editsContext && (
            <button
              type="button"
              onClick={toggleEditing}
              aria-pressed={isEditing}
              title="Corrige tu propia versión del pensum: prerrequisitos, créditos, cursos nuevos"
              className={`${btnBar} ${isEditing ? btnEditing : btnOutline}`}
            >
              <span aria-hidden="true">✎</span>
              <span>
                {isEditing ? 'Terminar' : 'Editar'}
                <span className="hidden @3xl:inline"> {isEditing ? 'edición' : 'pensum'}</span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportPdf}
            title="Exportar el plan actual como PDF para imprimir o guardar"
            aria-label="Exportar PDF"
            className={`${btnBar} ${btnOutline}`}
          >
            <span aria-hidden="true">⎙</span>
            <span><span className="hidden @3xl:inline">Exportar </span>PDF</span>
          </button>

          <button
            type="button"
            onClick={onGenerateShareLink}
            title="Compartir enlace (beta): genera un enlace con tu progreso actual; guárdalo o compártelo para no perderlo"
            className={`${btnBar} ${btnPrimary}`}
          >
            <span aria-hidden="true">↗</span> Compartir
          </button>

          <MoreMenu
            theme={theme}
            triggerClassName={`${btnBar} ${btnOutline}`}
            items={[
              { key: 'format', icon: '▦', label: 'Formatear', onSelect: onFormat },
              { key: 'reset', icon: '↻', label: 'Restablecer orden', onSelect: onResetLayout },
              { key: 'history', icon: '☰', label: showHistoryPanel ? 'Ocultar historial' : 'Historial de cambios', onSelect: onToggleHistoryPanel },
              { key: 'info', icon: 'ⓘ', label: 'Información sobre el pensum', onSelect: onOpenElectivasInfo, dataTour: 'tour-electivas-info' },
              ...(hasTour ? [{ key: 'tour', icon: '🧭', label: 'Tutorial', onSelect: onStartTour, dataTour: 'tour-trigger' }] : []),
              {
                key: 'feedback',
                icon: '✉',
                label: 'Dudas / Sugerencias',
                title: 'Dudas y sugerencias: Correo',
                onSelect: () => window.open('mailto:ma.velandia2@uniandes.edu.co?subject=PensuMovil — Dudas y sugerencias', '_blank'),
              },
              { key: 'clear', icon: '∅', label: 'Limpiar todos', onSelect: onClearAll, destructive: true, title: 'Desmarca todos los cursos completados' },
            ]}
          />
        </div>
      </div>

      {/* Panel de áreas */}
      {showAreasPanel && (
        <AreasPanel
          areaKeys={areaKeys}
          areaSource={areaSource}
          areaLabels={areaLabels}
          areaCourseCounts={areaCourseCounts}
          selectedAreas={selectedAreas}
          onToggleArea={onToggleArea}
          onSelectAllAreas={onSelectAllAreas}
          onClearAllAreas={onClearAllAreas}
          theme={theme}
        />
      )}

      {/* Panel de historial */}
      {showHistoryPanel && (
        <HistoryPanel
          historyActions={historyActions}
          onClearHistory={onClearHistory}
          onClose={onToggleHistoryPanel}
          displayLabelBySemester={displayLabelBySemester}
          resolveCourseDisplayNameByCode={resolveCourseDisplayNameByCode}
          theme={theme}
        />
      )}

      {/* Sheet móvil "Más": agrupa las acciones secundarias fuera de la barra primaria.
          Sin AnimatePresence a propósito: con un hijo directo que no es el propio
          componente motion, el exit no siempre dispara el desmontaje y el backdrop
          fixed queda bloqueando toda la pantalla. Solo se anima la entrada. */}
      {showMoreSheet && (
          <div className="sm:hidden">
            <div
              className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
              onClick={() => setShowMoreSheet(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className={`fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] ${
                isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`mx-auto mb-2 h-1 w-10 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
              <div className="mb-2 flex items-center justify-between">
                <strong className="text-sm">Más opciones</strong>
                <button
                  onClick={() => setShowMoreSheet(false)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${btnIdle}`}
                >
                  Cerrar
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => { onUndoLastMove(); setShowMoreSheet(false) }}
                  disabled={!canUndo}
                  className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${canUndo ? btnIdle : (isDark ? 'cursor-not-allowed bg-slate-800/40 text-slate-500' : 'cursor-not-allowed bg-slate-50 text-slate-300')}`}
                >
                  ↶ Deshacer último movimiento
                </button>
                <button
                  onClick={() => { onRedoLastMove(); setShowMoreSheet(false) }}
                  disabled={!canRedo}
                  className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${canRedo ? btnIdle : (isDark ? 'cursor-not-allowed bg-slate-800/40 text-slate-500' : 'cursor-not-allowed bg-slate-50 text-slate-300')}`}
                >
                  ↷ Rehacer movimiento
                </button>
                <button onClick={() => { onFormat(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  Formatear
                </button>
                <button onClick={() => { onResetLayout(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  ↻ Restablecer orden
                </button>
                <button onClick={() => { onToggleHistoryPanel(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  ☰ Historial
                </button>
                {isAreaApplicable && (
                  <button onClick={() => { onToggleAreasPanel(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                    ⚑ Áreas
                  </button>
                )}
                {hasTour && (
                  <button onClick={() => { onStartTour(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                    🧭 Tutorial
                  </button>
                )}
                <button onClick={() => { onOpenElectivasInfo(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  Información sobre el pensum
                </button>
                {editsContext && (
                  <button onClick={() => { toggleEditing(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${isEditing ? btnEditing : btnIdle}`}>
                    ✎ {isEditing ? 'Terminar edición' : 'Editar pensum'}
                  </button>
                )}
                <button onClick={() => { onExportPdf(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  ⎙ Exportar PDF
                </button>
                <button onClick={() => { onGenerateShareLink(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  ↗ Compartir enlace (beta)
                </button>
                <button
                  onClick={() => { onClearAll(); setShowMoreSheet(false) }}
                  className="danger-soft min-h-[44px] w-full rounded-lg px-3 text-left text-sm font-semibold"
                >
                  ∅ Limpiar todos
                </button>
                <button onClick={() => { toggleTheme(); setShowMoreSheet(false) }} className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}>
                  {isDark ? '☀ Tema claro' : '☾ Tema oscuro'}
                </button>
                <button
                  onClick={() => { window.open('mailto:ma.velandia2@uniandes.edu.co?subject=PensuMovil — Dudas y sugerencias', '_blank'); setShowMoreSheet(false) }}
                  className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm ${btnIdle}`}
                >
                  Dudas / Sugerencias
                </button>
              </div>
            </motion.div>
          </div>
      )}
    </div>
  )
}

// ── Re-export de sub-componentes para tests ───────────────────────────────────
export { ProgressBar }