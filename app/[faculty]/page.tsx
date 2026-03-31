import Link from "next/link";
import { getFaculty, getFaculties } from "@/lib/catalog";

export function generateStaticParams() {
  // Genera params correctos (sin duplicados)
  return getFaculties().map((f) => ({ faculty: f.id }));
}

export default async function FacultyPage({
  params,
}: Readonly<{
  params: Promise<{ faculty: string }>;
}>) {
  const { faculty: facultyId } = await params;
  const faculty = getFaculty(facultyId);
  const careers = faculty?.careers ?? [];

  if (!faculty) {
    return <div className="p-6">Facultad no encontrada.</div>;
  }

  return (
    <main className="menu-shell min-h-[100svh] p-3 sm:p-4 lg:p-5 flex items-start justify-center">
      <section className="menu-panel w-full max-w-[1380px] rounded-3xl p-4 sm:p-6 lg:p-6">
        <div className="mb-4 flex items-center gap-3 menu-animate">
          <Link href="/" className="menu-chip" aria-label="Volver al selector de facultades">
            ← Cambiar facultad
          </Link>
        </div>

        <p className="menu-breadcrumb text-[11px] sm:text-xs font-semibold uppercase mb-2 menu-animate menu-animate-delay-1">
          Facultad / Selección de Carrera
        </p>
        <h1 className="menu-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-bold mb-2 menu-animate menu-animate-delay-1">
          {faculty.name}
        </h1>
        <p className="menu-subheading text-sm sm:text-[0.95rem] mb-5 max-w-3xl menu-animate menu-animate-delay-2">
          Explora los programas disponibles dentro de esta facultad. El acceso abre las vistas de pensum y herramientas
          complementarias según cada carrera.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 menu-animate menu-animate-delay-2">
          {careers.map((c, index) => (
            <Link
              key={c.id}
              href={`/${facultyId}/${c.id}`}
              className={`menu-option-card group min-h-[220px] flex flex-col ${index === 0 ? "menu-option-card--feature" : ""}`}
              aria-label={`Ver vistas de ${c.name}`}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <span className="menu-badge">{index === 0 ? "Activa" : "Disponible"}</span>
                <span className="menu-link" aria-hidden="true">•</span>
              </div>
              <h2 className="text-xl font-bold menu-copy-strong mb-2">{c.name}</h2>
              <p className="text-sm menu-copy">Ingreso directo para revisar sus planes y utilidades.</p>
              <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                <span className="menu-button">Abrir carrera</span>
                <span className="text-sm font-semibold menu-link group-hover:opacity-80">Ver versiones →</span>
              </div>
            </Link>
          ))}
        </div>

        <aside className="menu-note rounded-2xl p-4 mt-5">
          <p className="text-xs sm:text-sm">
            Puedes seguir creciendo esta vista sin romper el diseño: nuevas carreras se agregan como tarjetas en la
            misma grilla.
          </p>
        </aside>
      </section>
    </main>
  );
}
