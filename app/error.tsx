"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="menu-shell min-h-[100svh] p-3 sm:p-4 lg:p-5 flex items-start justify-center">
      <section className="menu-panel w-full max-w-[720px] rounded-3xl p-4 sm:p-6 lg:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-2 menu-animate">
          <span className="menu-chip">Error</span>
        </div>

        <p className="menu-breadcrumb text-[11px] sm:text-xs font-semibold uppercase mb-2 menu-animate menu-animate-delay-1">
          Observatorio académico
        </p>
        <h1 className="menu-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-bold mb-2 menu-animate menu-animate-delay-1">
          Algo salió mal
        </h1>
        <p className="menu-subheading text-sm sm:text-[0.95rem] mb-5 max-w-3xl menu-animate menu-animate-delay-2">
          Ocurrió un error inesperado al cargar esta vista del pensum. Puedes intentar de nuevo o volver al inicio.
        </p>

        <div className="menu-note rounded-xl p-3 text-xs font-mono mb-5 break-words menu-animate menu-animate-delay-2">
          {error.message}
        </div>

        <div className="flex flex-wrap items-center gap-3 menu-animate menu-animate-delay-2">
          <button type="button" onClick={reset} className="menu-button">
            Intentar de nuevo
          </button>
          <Link href="/" className="menu-button menu-button--ghost">
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}
