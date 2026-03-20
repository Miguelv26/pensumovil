'use client'

type CourseMapToolbarProps = {
  theme: 'light' | 'dark'
  onOpenHomologations: () => void
  onOpenElectivasInfo: () => void
  onFormat: () => void
  onAddSemester: () => void
  onResetLayout: () => void
  onClearAll: () => void
  showExtraCreditToggle?: boolean
  extraCreditApproved?: boolean
  onToggleExtraCreditApproval?: () => void
  extraCreditToggleTitle?: string
  extraCreditLabelOn?: string
  extraCreditLabelOff?: string
}

export default function CourseMapToolbar({
  theme,
  onOpenHomologations,
  onOpenElectivasInfo,
  onFormat,
  onAddSemester,
  onResetLayout,
  onClearAll,
  showExtraCreditToggle,
  extraCreditApproved,
  onToggleExtraCreditApproval,
  extraCreditToggleTitle,
  extraCreditLabelOn,
  extraCreditLabelOff,
}: CourseMapToolbarProps) {
  return (
    <div className="top-bar flex flex-wrap items-center justify-start gap-1 sm:flex sm:items-center sm:justify-between sm:gap-1 sm:flex-nowrap">
      <button
        onClick={onOpenHomologations}
        className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow hover:bg-gray-100 transition"
        title="Ver homologaciones y cursos adicionales"
        aria-label="Homologaciones"
      >
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <span className="hidden sm:inline">Homologaciones</span>
      </button>
      <button
        onClick={onOpenElectivasInfo}
        className="flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 px-2 py-1 text-xs font-semibold text-purple-700 shadow hover:bg-purple-100 transition"
        title="Información sobre el pensum y electivas"
        aria-label="Información del pensum"
      >
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m-1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="hidden sm:inline">Dudas sobre el pensum</span>
      </button>
      <button
        onClick={onFormat}
        className="flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 shadow hover:bg-blue-100 transition"
        title="Formatear pensum (restaurar estado original)"
        aria-label="Formatear pensum"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 2v6h-6" />
          <path d="M3 12a9 9 0 0 1 15-7.7l3 2.1" />
          <path d="M3 22v-6h6" />
          <path d="M21 12a9 9 0 0 1-15 7.7l-3-2.1" />
        </svg>
        <span className="hidden sm:inline">Formatear</span>
      </button>
      {showExtraCreditToggle && onToggleExtraCreditApproval && (
        <button
          onClick={onToggleExtraCreditApproval}
          className={`flex max-w-full items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold shadow transition sm:max-w-none ${
            theme === 'dark'
              ? (
                extraCreditApproved
                  ? 'border-amber-700/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/45'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              )
              : (
                extraCreditApproved
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              )
          }`}
          title={extraCreditToggleTitle ?? 'Extracreditación manual (semestres 3+): este toggle no calcula promedio automáticamente'}
        >
          <span className="sm:hidden">{extraCreditApproved ? 'Extra: 21' : 'Extra: 18'}</span>
          <span className="hidden sm:inline">{extraCreditApproved ? (extraCreditLabelOn ?? 'Extracréditos: 21 (manual)') : (extraCreditLabelOff ?? 'Extracréditos: base 18')}</span>
        </button>
      )}
      <div className="ml-auto flex flex-wrap gap-1 sm:flex-nowrap">
        <button
          onClick={onAddSemester}
          className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold shadow transition border ${
            theme === 'dark'
              ? 'bg-slate-900 border-emerald-700 text-emerald-200 hover:bg-slate-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
          }`}
          title="Agregar un semestre manualmente"
          aria-label="Agregar semestre"
          key={theme}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="hidden sm:inline">Agregar semestre</span>
        </button>

        <button
          onClick={onResetLayout}
          className="flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 shadow hover:bg-indigo-100 transition"
          title="Restablecer orden"
          aria-label="Restablecer orden"
        >
          <span className="hidden sm:inline">↻ Restablecer orden</span>
          <span className="sm:hidden">↻</span>
        </button>
        <button
          onClick={onClearAll}
          className="danger-soft flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium shadow transition"
          title="Limpiar todos"
          aria-label="Limpiar todos"
        >
          <span className="hidden sm:inline">∅ Limpiar todos</span>
          <span className="sm:hidden">∅</span>
        </button>
      </div>
    </div>
  )
}
