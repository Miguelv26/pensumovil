"use client";

import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body className="m-0 p-0 overflow-x-hidden">
        <main className="menu-shell min-h-[100svh] p-3 sm:p-4 lg:p-5 flex items-start justify-center">
          <section className="menu-panel w-full max-w-[720px] rounded-3xl p-4 sm:p-6 lg:p-6">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="menu-chip">Error</span>
            </div>

            <p className="menu-breadcrumb text-[11px] sm:text-xs font-semibold uppercase mb-2">
              Observatorio académico
            </p>
            <h1 className="menu-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-bold mb-2">
              PensuMovil no pudo cargar
            </h1>
            <p className="menu-subheading text-sm sm:text-[0.95rem] mb-5 max-w-3xl">
              Ocurrió un error grave al iniciar la aplicación. Intenta recargar la página.
            </p>

            <div className="menu-note rounded-xl p-3 text-xs font-mono mb-5 break-words">
              {error.message}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={reset} className="menu-button">
                Intentar de nuevo
              </button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
