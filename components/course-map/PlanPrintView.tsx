import type { Course, CourseStatus } from '@/lib/types'

export type PlanPrintViewProps = {
  careerLabel?: string
  viewLabel?: string
  semesterOrder: number[]
  displayLabelBySemester: Map<number, string>
  laidOutCoursesBySemester: Record<number, Course[]>
  courseStatuses: Map<string, CourseStatus>
  semesterCredits: Map<number, number>
  semesterTotalCredits: Map<number, number>
  completedCredits: number
  totalCredits: number
  progressPercent: number
}

const STATUS_LABEL: Record<CourseStatus, string> = {
  completed: 'Completado',
  unlocked: 'Disponible',
  locked: 'Bloqueado',
  'incomplete-electiva': 'Electiva pendiente',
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
  courseStatuses,
  semesterCredits,
  semesterTotalCredits,
  completedCredits,
  totalCredits,
  progressPercent,
}: Readonly<PlanPrintViewProps>) {
  const generatedAt = new Date()

  return (
    <div className="p-6 text-slate-900">
      <header className="mb-6 border-b border-slate-300 pb-3">
        <p className="text-xs uppercase tracking-wider text-slate-500">Plan de estudios — PensuMovil</p>
        <h1 className="text-2xl font-bold">
          {careerLabel ?? 'Pensum'}
          {viewLabel ? ` — ${viewLabel}` : ''}
        </h1>
        <p className="text-xs text-slate-500">Generado el {generatedAt.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <p className="mt-2 text-sm font-semibold">
        </p>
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
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-left text-xs uppercase text-slate-500">
                  <th className="py-1 pr-2">Check</th>
                  <th className="py-1 pr-2">Código</th>
                  <th className="py-1 pr-2">Nombre</th>
                  <th className="py-1 pr-2">Créditos</th>
                  <th className="py-1 pr-2">Prerrequisitos</th>
                </tr>
              </thead>
              <tbody>
                {semesterCourses.map(course => (
                  <tr key={course.code} className="border-b border-slate-100">
                    <td className="py-1 pr-2">{"[_____]"}</td>
                    <td className="py-1 pr-2 font-mono">{course.code}</td>
                    <td className="py-1 pr-2">{course.name}</td>
                    <td className="py-1 pr-2">{course.credits}</td>
                    <td className="py-1 pr-2">{course.prereq?.join(', ') || 'Ninguno'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}
    </div>
  )
}
