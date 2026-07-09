import { useState, useMemo } from 'react'

type ElectiveCandidate = {
  code: string
  name: string
}

type ElectiveSemesterGroup = {
  semester: string
  candidates: ElectiveCandidate[]
}

type ElectiveSelectorPanelProps = {
  /** Distingue el tipo de electiva: determina el título y el texto del estado vacío */
  kind: 'science' | 'engineering'
  /** Semestres con sus candidatos (ya ordenados) */
  semesters: ElectiveSemesterGroup[]
  /** Semestre que se abre por defecto */
  defaultOpenSemester: string | null
  /** Map<newCode, oldCode> — para calcular qué está homologado y qué está bloqueado */
  homologations: Map<string, string>
  /** Código del curso seleccionado actualmente en el panel de detalle */
  selectedCourseCode: string
  /** Predicado que determina si un newCode es del mismo tipo (para detectar conflictos) */
  isElectiveCode: (code: string) => boolean
  /** Callback al hacer toggle en un candidato */
  onToggle: (sourceCourseCode: string) => void
  theme: 'dark' | 'light'
}

const LABELS = {
  science: {
    title: 'Homologación de Electiva en Ciencias',
    empty: 'No hay una lista de materias de ciencias configurada por semestre.',
  },
  engineering: {
    title: 'Homologación de Electiva de Otra Ingeniería',
    empty: 'No hay una lista de materias de otra ingeniería configurada por semestre.',
  },
}

export default function ElectiveSelectorPanel({
  kind,
  semesters,
  defaultOpenSemester,
  homologations,
  selectedCourseCode,
  isElectiveCode,
  onToggle,
  theme,
}: ElectiveSelectorPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredSemesters = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    if (!normalizedQuery) return semesters

    return semesters
      .map(({ semester, candidates }) => ({
        semester,
        candidates: candidates.filter(c =>
          c.code.toLowerCase().includes(normalizedQuery) ||
          c.name.toLowerCase().includes(normalizedQuery)
        ),
      }))
      .filter(group => group.candidates.length > 0)
  }, [semesters, searchQuery])

  const { title, empty } = LABELS[kind]
  const isDark = theme === 'dark'

  return (
    <div>
      <p className={`mb-2 text-xs uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        {title}
      </p>

      <div className="mb-2">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Buscar por código o nombre..."
          className={`w-full rounded-md border px-2.5 py-1.5 text-xs outline-none transition ${
            isDark
              ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-400 focus:border-sky-500'
              : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-sky-500'
          }`}
        />
      </div>

      {semesters.length > 0 ? (
        <div className={`max-h-[300px] space-y-2 overflow-y-auto rounded-lg pr-1 ${isDark ? 'scrollbar-thumb-slate-700 scrollbar-track-slate-900/40' : ''}`}>
          {filteredSemesters.map(({ semester, candidates }) => (
            <details
              key={semester}
              open={defaultOpenSemester === semester || searchQuery.trim().length > 0}
              className={`rounded-lg border ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}
            >
              <summary className={`cursor-pointer list-none px-3 py-2 text-xs font-semibold uppercase tracking-wide ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Semestre {semester}
              </summary>

              <div className="space-y-2 px-2 pb-2">
                {candidates.map(candidate => {
                  const mappedToCurrent = homologations.get(selectedCourseCode)
                  const mappedByOther = Array.from(homologations.entries()).find(
                    ([newCode, sourceCode]) =>
                      newCode !== selectedCourseCode &&
                      isElectiveCode(newCode) &&
                      sourceCode === candidate.code
                  )
                  const isMappedToSelected = mappedToCurrent === candidate.code
                  const disabledByOther = Boolean(mappedByOther) && !isMappedToSelected

                  return (
                    <div
                      key={candidate.code}
                      className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/40' : 'border-slate-200 bg-white'}`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold leading-tight">{candidate.name}</p>
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'}`}>
                            {candidate.code}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {disabledByOther ? `Ya usada en ${mappedByOther?.[0]}` : ''}
                        </span>
                        <button
                          type="button"
                          disabled={disabledByOther}
                          onClick={() => onToggle(candidate.code)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                            isMappedToSelected
                              ? (isDark ? 'bg-indigo-900/40 text-indigo-200 hover:bg-indigo-900/60' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200')
                              : disabledByOther
                                ? (isDark ? 'cursor-not-allowed bg-slate-700 text-slate-400' : 'cursor-not-allowed bg-slate-200 text-slate-500')
                                : (isDark ? 'bg-blue-700 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700')
                          }`}
                        >
                          {isMappedToSelected ? 'Quitar homologación' : 'Homologar con esta'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </details>
          ))}

          {filteredSemesters.length === 0 && (
            <p className={`rounded-md px-2 py-2 text-xs ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
              No se encontraron electivas con ese criterio de búsqueda.
            </p>
          )}
        </div>
      ) : (
        <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>{empty}</p>
      )}
    </div>
  )
}