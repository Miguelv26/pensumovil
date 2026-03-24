import Link from "next/link";
import { getCareer, getAllCareerRoutes } from "@/lib/catalog";

export function generateStaticParams() {
  return getAllCareerRoutes();
}

export default async function CareerMenuPage({
  params,
}: Readonly<{
  params: Promise<{ faculty: string; career: string }>;
}>) {
  const { faculty, career: careerId } = await params;

  const career = getCareer(faculty, careerId);

  if (!career) {
    return <div className="p-6">Carrera no encontrada.</div>;
  }

  return (
    <main className="menu-hero min-h-[100svh] p-4 sm:p-6 flex items-center justify-center">
      <section className="menu-card w-full max-w-3xl rounded-3xl p-6 sm:p-9">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link href={`/${faculty}`} className="menu-chip" aria-label="Volver al selector de carrera">
            ← Cambiar carrera
          </Link>
          <span className="menu-chip">Paso 3 de 3</span>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 mb-2">Inicio / {faculty} / {career.name}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">{career.name}</h1>
        <p className="text-sm sm:text-base text-slate-700 mb-6 max-w-2xl">
          Selecciona la vista que necesitas. Puedes abrir el pensum actual, el anterior o el módulo de homologaciones.
        </p>

        <div className="space-y-3">
          {career.views.map((v) => (
            <Link
              key={v.id}
              href={`/${faculty}/${careerId}/${v.id}`}
              className="menu-cta"
              aria-label={`Abrir ${v.label}`}
            >
              <span className="flex flex-col">
                <span>{v.label}</span>
                <span className="text-xs font-medium text-slate-500">Entrar a esta vista</span>
              </span>
              <span className="text-base" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
