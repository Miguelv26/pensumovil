'use client'

import type { CurriculumConfig } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import { AREA_ACCENTS, resolveAreaAccentKey, hexToRgba } from '@/lib/courseAccents'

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

  // Acciones de layout
  onAddSemester: () => void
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
  selectedAreas: Set<string>
  onToggleArea: (area: string) => void
  onSelectAllAreas: () => void
  onClearAllAreas: () => void

  // Extracreditación
  extraCreditApproved: boolean
  nonReformedHighLoadApproved: boolean
  onToggleExtraCreditApproval: () => void
  onToggleNonReformedHighLoadApproval: () => void

  // Paneles externos
  hasHelpPanel: boolean
  onOpenHelp: () => void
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
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  theme,
}: Pick<
  CourseMapToolbarProps,
  'areaKeys' | 'areaSource' | 'selectedAreas' | 'onToggleArea' | 'onSelectAllAreas' | 'onClearAllAreas' | 'theme'
>) {
  const isDark = theme === 'dark'

  return (
    <div className="mt-2 rounded-md border p-2">
      <div className="mb-1 flex items-center justify-between">
        <strong className={`text-sm ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Áreas</strong>
        <div className="flex items-center gap-2">
          <button onClick={onSelectAllAreas} className="text-xs text-sky-600">Todo</button>
          <button onClick={onClearAllAreas} className="text-xs text-rose-600">Ninguno</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {areaKeys.map(a => {
          const key = resolveAreaAccentKey(a)
          const active = selectedAreas.has(key)
          const areaAccentObj = (areaSource as Record<string, CourseAccent | undefined>)[key] ?? AREA_ACCENTS[key as keyof typeof AREA_ACCENTS]
          const borderColor = areaAccentObj?.border ?? '#94a3b8'
          const bgColor = isDark
            ? hexToRgba(borderColor, 0.10)
            : (areaAccentObj?.bg ?? 'rgba(0,0,0,0.03)')
          const effectiveTextColor = active
            ? (isDark ? '#e6edf3' : (areaAccentObj?.text ?? '#0f1724'))
            : (isDark ? 'rgba(230,237,243,0.75)' : undefined)

          return (
            <button
              key={a}
              onClick={() => onToggleArea(a)}
              className={`rounded-full border px-2 py-1 text-xs ${active ? 'font-semibold' : 'opacity-70'}`}
              style={{
                borderColor: active ? borderColor : undefined,
                background: active ? bgColor : undefined,
                color: effectiveTextColor,
              }}
            >
              <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: borderColor }} />
              {a}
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
    <div className={`w-full rounded-xl border px-3 py-2.5 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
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
  onAddSemester,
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
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  extraCreditApproved,
  nonReformedHighLoadApproved,
  onToggleExtraCreditApproval,
  onToggleNonReformedHighLoadApproval,
  hasHelpPanel,
  onOpenHelp,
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

  const isCreditCapNormative = curriculumConfig?.creditCapPolicy.kind === 'normative'
  const isCreditCapNone      = curriculumConfig?.creditCapPolicy.kind === 'none'
  const showCreditCapToggle  = isCreditCapNormative || isCreditCapNone
  const creditCapActive      = isCreditCapNormative ? extraCreditApproved : nonReformedHighLoadApproved
  const creditCapLabel       = isCreditCapNormative
    ? (extraCreditApproved      ? 'Extracreditado: 21' : 'No extracreditado: 18')
    : (nonReformedHighLoadApproved ? 'Extracreditado: 25' : 'No extracreditado: 20')
  const creditCapTitle       = isCreditCapNormative
    ? 'Extracreditación manual (semestres 3+): este toggle no calcula promedio automáticamente'
    : 'Extracreditado: habilitar manualmente condición para subir tope de 20 a 25 (promedio no se valida automáticamente)'
  const onCreditCapToggle    = isCreditCapNormative
    ? onToggleExtraCreditApproval
    : onToggleNonReformedHighLoadApproval

  const btnBase  = `rounded-lg px-3 py-1.5 text-sm transition`
  const btnIdle  = isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'

  return (
    <div className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-950/55' : 'border-slate-200 bg-slate-50/90'}`}>
      {/* Header */}
      <div className="mb-2 flex items-end justify-between gap-3">
        <div>
          <p className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Planificador de pensum
          </p>
          <h2 className="text-base font-bold">Gestión Académica</h2>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Vista {curriculumConfig?.viewId ?? 'principal'}
          </p>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onAddSemester}
          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
            isDark
              ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-900/30'
              : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
          }`}
        >
          + Añadir semestre
        </button>

        <button onClick={onFormat} className={`${btnBase} ${btnIdle}`}>
          Formatear
        </button>

        <button onClick={onResetLayout} className={`${btnBase} ${btnIdle}`}>
          ↻ Restablecer orden
        </button>

        <button
          onClick={onToggleDrag}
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

        {showCreditCapToggle && (
          <button
            onClick={onCreditCapToggle}
            title={creditCapTitle}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
              isDark
                ? (creditCapActive
                    ? 'border-amber-700/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/45'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800')
                : (creditCapActive
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100')
            }`}
          >
            {creditCapLabel}
          </button>
        )}

        {hasHelpPanel && (
          <button onClick={onOpenHelp} className={`${btnBase} ${btnIdle}`}>
            Ayuda
          </button>
        )}

        <button onClick={onOpenElectivasInfo} className={`${btnBase} ${btnIdle}`}>
          Información sobre el pensum
        </button>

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
    </div>
  )
}

// ── Re-export de sub-componentes para tests ───────────────────────────────────
export { ProgressBar }