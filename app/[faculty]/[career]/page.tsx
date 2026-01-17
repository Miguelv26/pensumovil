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
              href={`./${v.id}`}
              className="block w-full rounded-xl bg-amber-600 px-5 py-4 text-center text-white font-semibold hover:bg-amber-700"
            >
              {v.label}
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link href=".." className="text-blue-600 hover:underline">
            ← Volver
          </Link>
        </div>
      </div>
    </div>
  );
}
