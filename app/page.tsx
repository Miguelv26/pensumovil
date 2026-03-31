import Link from "next/link";
import { getFaculties } from "@/lib/catalog";

export default function PensuMovilFacultiesPage() {
  const faculties = getFaculties();
  const comingSoonFaculties = ["Ciencias", "Artes y Humanidades", "Economía"];

  return (
    <main className="menu-shell min-h-[100svh] p-3 sm:p-4 lg:p-5 flex items-start justify-center">
      <section className="menu-panel w-full max-w-[1380px] rounded-3xl p-4 sm:p-6 lg:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-2 menu-animate">
          <span className="menu-chip">Programas</span>
          <span className="menu-chip">Selección de Facultad</span>
        </div>

        <p className="menu-breadcrumb text-[11px] sm:text-xs font-semibold uppercase mb-2 menu-animate menu-animate-delay-1">
          Observatorio académico
        </p>
        <h1 className="menu-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-bold mb-2 menu-animate menu-animate-delay-1">
          Selecciona tu Facultad
        </h1>
        <p className="menu-subheading text-sm sm:text-[0.95rem] mb-5 max-w-3xl menu-animate menu-animate-delay-2">
          Elige el área para iniciar tu ruta de consulta. Cada facultad te lleva a sus carreras y luego a las versiones
          de pensum y homologaciones disponibles.
        </p>

        <div className="menu-grid menu-animate menu-animate-delay-2">
          {faculties.map((f) => (
            <Link
              key={f.id}
              href={`/${f.id}`}
              className="menu-option-card menu-option-card--feature group"
              aria-label={`Ir a ${f.name}`}
            >
              <div className="mb-6 flex items-start justify-between gap-3">
                <span className="menu-badge">Activa</span>
                <span className="menu-link text-xl" aria-hidden="true">⌁</span>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold menu-copy-strong">{f.name}</h2>
                <p className="text-sm menu-copy">
                  {f.careers.length} carrera(s) configurada(s). Núcleo principal para explorar planes y rutas académicas.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <span className="menu-button">Entrar</span>
                <span className="text-sm font-semibold menu-link group-hover:opacity-80">Ver carreras →</span>
              </div>
            </Link>
          ))}

          {comingSoonFaculties.map((name) => (
            <article key={name} className="menu-option-card menu-option-card--muted">
              <div className="mb-6 flex items-start justify-between gap-3">
                <span className="menu-badge">Próximamente</span>
                <span className="menu-copy-muted text-xl" aria-hidden="true">◌</span>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold menu-copy-strong">{name}</h2>
                <p className="text-sm menu-copy-muted">
                  Catálogo en preparación. Esta sección se habilitará cuando terminemos la parametrización inicial.
                </p>
              </div>
              <div className="mt-6">
                <span className="menu-button menu-button--ghost">Sin acceso por ahora</span>
              </div>
            </article>
          ))}
        </div>

        <aside className="menu-note rounded-2xl p-4 mt-5 menu-animate menu-animate-delay-3">
          <p className="text-xs sm:text-sm">
            Nota: esta vista sigue en evolución. La estructura ya refleja el flujo final, y se irán sumando facultades
            y carreras a medida que completes la carga de catálogos.
          </p>
        </aside>
      </section>
    </main>
  );
}
