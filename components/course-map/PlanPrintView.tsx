import type { Course } from '@/lib/types'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { countEdits } from '@/lib/curriculumEdits'

export type PlanPrintViewProps = {
  careerLabel?: string
  viewLabel?: string
  semesterOrder: number[]
  displayLabelBySemester: Map<number, string>
  laidOutCoursesBySemester: Record<number, Course[]>
  semesterTotalCredits: Map<number, number>
  completedCourses?: Set<string>
}

/**
 * Vista de solo lectura pensada para `window.print()`, no para pantalla. Se renderiza siempre
 * en tema claro fijo (independiente del toggle de tema de la app) porque los fondos oscuros no
 * imprimen bien, y evita por completo el arbol interactivo de CourseMap (dnd-kit aplica
 * transforms/posicionamiento absoluto que no se ven bien impresos).
 */
export default function PlanPrintView({
  careerLabel,
  viewLabel,
  semesterOrder,
  displayLabelBySemester,
  laidOutCoursesBySemester,
  semesterTotalCredits,
  completedCourses = new Set(),
}: Readonly<PlanPrintViewProps>) {
  const generatedAt = new Date()
  const editCount = countEdits(useCurriculumEditsContext()?.edits)

  return (
    <div className="plan-print-page p-6 pb-10">
      <header className="mb-6 border-b border-slate-300 pb-3">
        <p className="text-xs uppercase tracking-wider text-slate-500">Plan de estudios — PensuMovil</p>
        <h1 className="text-2xl font-bold">
          {careerLabel ?? 'Pensum'}
          {viewLabel ? ` — ${viewLabel}` : ''}
        </h1>
        <p className="text-xs text-slate-500">Generado el {generatedAt.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        {editCount > 0 && (
          <p className="mt-1 text-xs font-semibold text-amber-700">
            Versión editada por el estudiante: {editCount} {editCount === 1 ? 'cambio' : 'cambios'} respecto al pensum oficial.
          </p>
        )}
      </header>

      {semesterOrder.map(semester => {
        const semesterCourses = laidOutCoursesBySemester[semester] ?? []
        if (semesterCourses.length === 0) return null

        return (
          <section key={semester} style={{ breakInside: 'avoid' }} className="mb-5">
            <h2 className="mb-1 text-base font-bold">
              {displayLabelBySemester.get(semester) ?? `Semestre ${semester}`}
              {' — '}
              {semesterTotalCredits.get(semester) ?? 0} créditos
            </h2>
            <table className="w-full table-fixed border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-center text-xs uppercase text-slate-500">
                  <th className="w-[8%] py-1 px-1">Check</th>
                  <th className="w-[15%] py-1 px-1">Código</th>
                  <th className="w-[42%] py-1 px-1">Nombre</th>
                  <th className="w-[10%] py-1 px-1">Créditos</th>
                  <th className="w-[25%] py-1 px-1">Prerrequisitos</th>
                </tr>
              </thead>
              <tbody>
                {semesterCourses.map(course => (
                  /* Aplicamos text-center a las filas para que todo el contenido se alinee al centro */
                  <tr key={course.code} className="border-b border-slate-100 text-center">
                    {/* flex justify-center asegura que el cuadro del checkbox quede centrado */}
                    <td className="py-1 px-1 flex justify-center items-center">
                      <span aria-hidden className="flex h-3.5 w-3.5 items-center justify-center border border-slate-500 text-[10px] font-bold leading-none text-slate-800">
                        {completedCourses.has(course.code) ? '✓' : ''}
                      </span>
                    </td>
                    <td className="py-1 px-1 font-mono truncate">{course.code}</td>
                    <td className="py-1 px-1 break-words">{course.name}</td>
                    <td className="py-1 px-1">{course.credits}</td>
                    <td className="py-1 px-1 break-words">{course.prereq?.join(', ') || 'Ninguno'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}

      {/* `position: fixed` en un contexto de impresion se repite en cada pagina (Chrome/Firefox),
          a diferencia de un <p> normal que solo aparece una vez al final del documento. */}
      <p className="plan-print-page fixed inset-x-0 bottom-0 border-t border-slate-300 px-6 py-2 text-center text-[10px] text-slate-500">
        Este plan no reemplaza una revisión de carpeta académica. Se sugiere revisar con coordinador@ académico.
      </p>
    </div>
  )
}
