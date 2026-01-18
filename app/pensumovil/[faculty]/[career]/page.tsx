import Link from "next/link";
import { getCareer, getAllCareerRoutes } from "@/lib/catalog";

export function generateStaticParams() {
  return getAllCareerRoutes();
}

export default async function CareerMenuPage({
  params,
}: {
  params: Promise<{ faculty: string; career: string }>;
}) {
  const { faculty, career: careerId } = await params;

  const career = getCareer(faculty, careerId);

  if (!career) {
    return <div className="p-6">Carrera no encontrada.</div>;
  }

  return (
    <div className="min-h-[100svh] p-6 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-2xl border bg-white p-8 shadow-xl">
        <h1 className="text-3xl font-bold text-center mb-2">{career.name}</h1>
        <p className="text-center text-slate-600 mb-8">¿Qué deseas ver?</p>

        <div className="space-y-3">
          {career.views.map((v) => (
            <Link
              key={v.id}
              href={`/pensumovil/${faculty}/${careerId}/${v.id}`}
              className="block w-full rounded-xl bg-blue-600 px-5 py-4 text-center text-white font-semibold hover:bg-blue-700"
            >
              {v.label}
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
