'use client'

export type HistoryMove = {
  code: string
  from: number
  to: number
}

export type HistoryRecord = {
  timestamp: number
  moves: HistoryMove[]
}

/** Historial de movimientos de cursos entre semestres (pestaña "Historial" del panel lateral). */
export default function HistoryPanel({
  historyActions,
  futureActions = [],
  onUndo,
  onRedo,
  onClearHistory,
  displayLabelBySemester,
  resolveCourseDisplayNameByCode,
  theme,
}: {
  historyActions: HistoryRecord[]
  // Movimientos deshechos que se pueden rehacer (el ultimo es el proximo en rehacerse).
  futureActions?: HistoryRecord[]
  onUndo?: () => void
  onRedo?: () => void
  onClearHistory: () => void
  displayLabelBySemester: Map<number, string>
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined
  theme: 'dark' | 'light'
}) {
  const isDark = theme === 'dark'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Historial de cambios</p>
        {historyActions.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className={`rounded-md px-2 py-1 text-xs font-semibold transition ${isDark ? 'text-rose-300! hover:bg-rose-950/50' : 'text-rose-700 hover:bg-rose-50'}`}
          >
            Limpiar historial
          </button>
        )}
      </div>
      {(onUndo || onRedo) && (historyActions.length > 0 || futureActions.length > 0) && (
        <div className="mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          {onUndo && historyActions.length > 0 && (
            <button type="button" onClick={onUndo} className="font-bold" style={{ color: 'var(--m-tinta)' }}>
              Deshacer el último
            </button>
          )}
          {onRedo && futureActions.length > 0 && (
            <button type="button" onClick={onRedo} className="font-bold" style={{ color: 'var(--m-tinta)' }}>
              Rehacer {futureActions[futureActions.length - 1]?.moves[0]?.code ?? ''}
            </button>
          )}
          <span className={muted}>Ctrl+Z deshace, Ctrl+Y rehace</span>
        </div>
      )}
      {historyActions.length > 0 ? (
        <ol className="space-y-1.5 text-xs">
          {[...historyActions].reverse().map((record, index) => (
            <li
              key={`${record.timestamp}-${index}`}
              className={`rounded-lg border px-2.5 py-2 ${isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}
            >
              <p className={`text-[11px] font-semibold ${muted}`}>{new Date(record.timestamp).toLocaleString()}</p>
              <ul className="mt-1 space-y-0.5">
                {record.moves.map((move, moveIndex) => {
                  const name = resolveCourseDisplayNameByCode(move.code) ?? move.code
                  const fromLabel = displayLabelBySemester.get(move.from) ?? `Sem ${move.from}`
                  const toLabel = displayLabelBySemester.get(move.to) ?? `Sem ${move.to}`
                  return (
                    <li key={`${move.code}-${moveIndex}`} className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                      <span className="font-semibold">{move.code}</span> {name}: {fromLabel} → {toLabel}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <p className={`text-xs ${muted}`}>
          Aún no has movido materias. Arrastra una a otro semestre y el cambio aparece aquí.
        </p>
      )}
    </div>
  )
}
