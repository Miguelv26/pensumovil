'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import type { CurriculumConfig } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import { AREA_ACCENTS, formatAreaLabel, resolveAreaAccentKey, hexToRgba } from '@/lib/courseAccents'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { useTheme } from '@/lib/themeContext'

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

function ProgressBar({
  progressPercent,
  completedCredits,
  totalCredits,
  progressCareerLabel,
  theme,
}: Pick<
  CourseMapToolbarProps,
  'progressPercent' | 'completedCredits' | 'totalCredits' | 'progressCareerLabel' | 'theme'
>) {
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
  progressPercent,
  completedCredits,
  totalCredits,
  progressCareerLabel,
  theme,
}: Readonly<CourseMapToolbarProps>) {
  const isDark = theme === 'dark'
  const [showMoreSheet, setShowMoreSheet] = useState(false)

  const btnBase  = `rounded-lg px-3 py-1.5 text-sm transition`
  const btnIdle  = isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
  const btnEditing = isDark ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50' : 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
  const { toggleTheme } = useTheme()
  const editsContext = useCurriculumEditsContext()
  const isEditing = editsContext?.isEditing ?? false
  const toggleEditing = () => editsContext?.setEditing(!isEditing)

  return (
    <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-950/55' : 'border-slate-200 bg-slate-50/90'}`}>
      {/* Header (tablet / escritorio) */}
      <div className="mb-2 hidden items-end justify-between gap-3 sm:flex">
        <div>
          <p className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Planificador de pensum
          </p>
          <h2 className="text-lg font-bold leading-tight">{careerLabel ?? 'Pensum'}</h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {viewLabel ?? `Vista ${curriculumConfig?.viewId ?? 'principal'}`}
          </p>
        </div>
      </div>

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

        <button
          onClick={() => setShowMoreSheet(true)}
          data-tour="tour-mobile-menu"
          title="Más opciones"
          className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-lg font-semibold ${btnIdle}`}
        >
          ⋮
        </button>
      </div>

      {/* Botones de acción (tablet / escritorio) — sin cambios respecto al comportamiento previo */}
      <div className="hidden sm:flex sm:flex-wrap gap-2">
        <button onClick={onFormat} className={`${btnBase} ${btnIdle}`}>
          Formatear
        </button>

        <button onClick={onResetLayout} className={`${btnBase} ${btnIdle}`}>
          ↻ Restablecer orden
        </button>

        <button
          onClick={onToggleDrag}
          data-tour="tour-drag-toggle"
          title={isDragEnabled ? 'Desactivar movimiento de materias' : 'Activar movimiento de materias'}
          className={`${btnBase} font-semibold ${
            isDragEnabled
              ? (isDark
                  ? 'border border-emerald-700/60 bg-emerald-950/50 text-emerald-100'
                  : 'border border-emerald-300 bg-emerald-100 text-emerald-900')
              : btnIdle
          }`}
        >
          {isDragEnabled ? 'Movimientos activos' : 'Movimientos inactivos'}
        </button>

        <button
          onClick={onUndoLastMove}
          disabled={!canUndo}
          title="Deshacer último movimiento"
          className={`${btnBase} ${
            canUndo
              ? btnIdle
              : (isDark
                  ? 'cursor-not-allowed bg-slate-800/40 text-slate-500'
                  : 'cursor-not-allowed bg-slate-50 text-slate-300')
          }`}
        >
          ↶ Deshacer
        </button>

        <button
          onClick={onRedoLastMove}
          disabled={!canRedo}
          title="Rehacer último movimiento deshecho"
          className={`${btnBase} ${
            canRedo
              ? btnIdle
              : (isDark
                  ? 'cursor-not-allowed bg-slate-800/40 text-slate-500'
                  : 'cursor-not-allowed bg-slate-50 text-slate-300')
          }`}
        >
          ↷ Rehacer
        </button>

        <button
          onClick={onToggleHistoryPanel}
          title="Mostrar historial de cambios"
          className={`${btnBase} ${btnIdle}`}
        >
          ☰ Historial
        </button>

        {isAreaApplicable && (
          <button
            onClick={onToggleAreasPanel}
            title={showAreasPanel ? 'Ocultar panel de Áreas' : 'Mostrar panel de Áreas'}
            className={`${btnBase} ${showAreasPanel ? btnIdle : 'opacity-80'}`}
          >
            ⚑ Áreas
          </button>
        )}

        {hasTour && (
          <button onClick={onStartTour} data-tour="tour-trigger" className={`${btnBase} ${btnIdle}`}>
            🧭 Tutorial
          </button>
        )}

        <button onClick={onOpenElectivasInfo} data-tour="tour-electivas-info" className={`${btnBase} ${btnIdle}`}>
          Información sobre el pensum
        </button>

        {editsContext && (
          <button
            onClick={toggleEditing}
            aria-pressed={isEditing}
            title="Corrige tu propia versión del pensum: prerrequisitos, créditos, cursos nuevos"
            className={`${btnBase} ${isEditing ? btnEditing : btnIdle}`}
          >
            ✎ {isEditing ? 'Terminar edición' : 'Editar pensum'}
          </button>
        )}

        <button
          onClick={onExportPdf}
          title="Exportar el plan actual como PDF para imprimir o guardar"
          className={`${btnBase} ${btnIdle}`}
        >
          ⎙ Exportar PDF
        </button>

        <button
          onClick={onGenerateShareLink}
          title="Genera un enlace con tu progreso actual: guárdalo o compártelo para no perderlo"
          className={`${btnBase} ${btnIdle}`}
        >
          ↗ Compartir enlace (beta)
        </button>

        <button
          onClick={onClearAll}
          className="danger-soft rounded-lg px-3 py-1.5 text-sm font-semibold transition"
        >
          ∅ Limpiar todos
        </button>
          <button
          onClick={() => window.open('mailto:ma.velandia2@uniandes.edu.co?subject=PensuMovil — Dudas y sugerencias', '_blank')}
          title="Dudas y sugerencias: Correo"
          className={`${btnBase} ${btnIdle}`}
        >
          Dudas / Sugerencias
        </button>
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