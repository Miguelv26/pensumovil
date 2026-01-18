import Link from "next/link";
import { getFaculty, getFaculties } from "@/lib/catalog";

export function generateStaticParams() {
  // Genera params correctos (sin duplicados)
  return getFaculties().map((f) => ({ faculty: f.id }));
}

export default async function FacultyPage({
  params,
}: {
  params: Promise<{ faculty: string }>;
}) {
  const { faculty: facultyId } = await params;
  const faculty = getFaculty(facultyId);

  if (!faculty) {
    return <div className="p-6">Facultad no encontrada.</div>;
  }

  return (
    <div className="min-h-[100svh] p-6 flex items-center justify-center">
      <div className="w-full max-w-xl rounded-2xl border bg-white p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-center mb-2">{faculty.name}</h1>
        <p className="text-center text-slate-600 mb-8">Selecciona una carrera</p>

        <div className="space-y-3">
          {faculty.careers.map((c) => (
            <Link
              key={c.id}
              href={`/${facultyId}/${c.id}`}
              className="block w-full rounded-xl bg-indigo-600 px-5 py-4 text-center text-white font-semibold hover:bg-indigo-700"
            >
              {c.name}
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
                <Link
                  href=".."
                  className="fixed top-6 left-6 z-50 group flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  style={{ textDecoration: 'none' }}
                >
                  <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
                  <span>Volver</span>
                </Link>
        </div>
      </div>
    </div>
  );
}
