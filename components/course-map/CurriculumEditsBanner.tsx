'use client'

import { useMemo, useState } from 'react'
import AddCourseModal from '@/components/course-map/AddCourseModal'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { countEdits, summarizeEdits } from '@/lib/curriculumEdits'

/** Aviso sobre el mapa: modo edicion activo y/o "estas viendo tu version editada". */
export default function CurriculumEditsBanner({ theme }: { theme: 'dark' | 'light' }) {
  const context = useCurriculumEditsContext()
  const [showChanges, setShowChanges] = useState(false)
  const [showAddCourse, setShowAddCourse] = useState(false)

  const changeCount = countEdits(context?.edits)
  const summary = useMemo(
    () => (context && showChanges ? summarizeEdits(context.edits, context.officialCourses) : []),
    [context, showChanges],
  )

  if (!context || (!context.isEditing && changeCount === 0)) return null
  const { isEditing, setEditing, resetAll, openProposal, skipped } = context
  const btn = 'm-boton-sec'

  const handleReset = () => {
    if (!window.confirm('¿Descartar todos tus cambios y volver al pensum oficial?')) return
    resetAll()
    setShowChanges(false)
  }

  return (
    <div
      data-testid="curriculum-edits-banner"
      className="m-edicion"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-semibold">
          {isEditing ? 'Estás editando tu pensum: toca una materia para cambiarla.' : 'Estás viendo tu versión editada del pensum.'}
          {changeCount > 0 && <span className="ml-1 font-normal">{changeCount} {changeCount === 1 ? 'cambio' : 'cambios'}.</span>}
        </p>
        {isEditing && (
          <button type="button" className={btn} onClick={() => setShowAddCourse(true)}>+ Agregar curso</button>
        )}
        {changeCount > 0 && (
          <>
            <button type="button" className={btn} aria-expanded={showChanges} onClick={() => setShowChanges(value => !value)}>
              {showChanges ? 'Ocultar cambios' : 'Ver cambios'}
            </button>
            <button type="button" className={btn} onClick={handleReset}>Volver al oficial</button>
            <button type="button" className="m-boton" style={{ height: 30, fontSize: 13 }} onClick={openProposal}>
              Proponer a todos
            </button>
          </>
        )}
        {isEditing && (
          <button type="button" className={btn} onClick={() => setEditing(false)}>Terminar edición</button>
        )}
      </div>

      {skipped.length > 0 && (
        <p className="mt-1 text-xs opacity-80">
          {skipped.length} {skipped.length === 1 ? 'cambio ya no aplica' : 'cambios ya no aplican'} porque el pensum oficial se actualizó ({skipped.join(', ')}).
        </p>
      )}

      {showChanges && summary.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
          {summary.map(line => <li key={line}>{line}</li>)}
        </ul>
      )}

      {showAddCourse && <AddCourseModal theme={theme} onClose={() => setShowAddCourse(false)} />}
    </div>
  )
}
