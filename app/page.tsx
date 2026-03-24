import Link from "next/link";
import { getFaculties } from "@/lib/catalog";

export default function PensuMovilFacultiesPage() {
  const faculties = getFaculties();

  return (
    <main className="menu-hero min-h-[100svh] p-4 sm:p-6 flex items-center justify-center">
      <section className="menu-card w-full max-w-3xl rounded-3xl p-6 sm:p-9">
        <div className="mb-4 flex flex-wrap gap-2">
          <span className="menu-chip">Planificador académico</span>
          <span className="menu-chip">Administrativos y estudiantes</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">PensuMovil</h1>
        <p className="text-sm sm:text-base text-slate-700 mb-6 max-w-2xl">
          Explora el pensum de tu carrera, revisa prerrequisitos y haz seguimiento al avance de forma visual.
          Empieza eligiendo una facultad.
        </p>

        <div className="mb-5 flex items-center gap-2 text-sm text-slate-700">
          <span className="menu-step">1</span>
          <span>Selecciona una facultad</span>
        </div>

        <div className="space-y-3">
          {faculties.map((f) => (
            <Link key={f.id} href={`/${f.id}`} className="menu-cta" aria-label={`Ir a ${f.name}`}>
              <span className="flex flex-col">
                <span>{f.name}</span>
                <span className="text-xs font-medium text-slate-500">{f.careers.length} carrera(s) disponible(s)</span>
              </span>
              <span className="text-base" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
