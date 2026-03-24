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

  if (!faculty) {
    return <div className="p-6">Facultad no encontrada.</div>;
  }

  return (
    <main className="menu-hero min-h-[100svh] p-4 sm:p-6 flex items-center justify-center">
      <section className="menu-card w-full max-w-3xl rounded-3xl p-6 sm:p-9">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link href="/" className="menu-chip" aria-label="Volver al selector de facultades">
            ← Cambiar facultad
          </Link>
          <span className="menu-chip">Paso 2 de 3</span>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 mb-2">Inicio / {faculty.name}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">{faculty.name}</h1>
        <p className="text-sm sm:text-base text-slate-700 mb-6 max-w-2xl">
          Elige la carrera para abrir sus planes disponibles y consultar avance, prerrequisitos y homologaciones.
        </p>

        <div className="space-y-3">
          {faculty.careers.map((c) => (
            <Link key={c.id} href={`/${facultyId}/${c.id}`} className="menu-cta" aria-label={`Ver vistas de ${c.name}`}>
              <span className="flex flex-col">
                <span>{c.name}</span>
                <span className="text-xs font-medium text-slate-500">Abrir planes y herramientas de avance</span>
              </span>
              <span className="text-base" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
