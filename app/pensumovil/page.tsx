import Link from "next/link";
import { getFaculties } from "@/lib/catalog";

export default function PensuMovilFacultiesPage() {
  const faculties = getFaculties();

  return (
    <div className="min-h-[100svh] p-6 flex items-center justify-center">
      <div className="w-full max-w-xl rounded-2xl border bg-white p-8 shadow-xl">
        <h1 className="text-3xl font-bold text-center mb-6">PensuMovil</h1>
        <p className="text-center text-slate-600 mb-8">Selecciona una facultad</p>

        <div className="space-y-3">
          {faculties.map(f => (
            <Link
              key={f.id}
              href={`/pensumovil/${f.id}`}
              className="block w-full rounded-xl bg-blue-600 px-5 py-4 text-center text-white font-semibold hover:bg-blue-700"
            >
              {f.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
