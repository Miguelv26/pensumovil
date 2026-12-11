"use client";

import "./globals.css";
import "./malla.css";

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
        <main className="m-pagina">
          <div className="m-ventana" style={{ maxWidth: 720 }}>
            <div className="m-carrera">
              <h1>PensuMovil no pudo cargar</h1>
              <p className="m-sub">Ocurrió un error al abrir la aplicación. Intenta de nuevo o recarga la página.</p>
              <p className="m-error-detalle">{error.message}</p>
              <div className="m-error-acciones">
                <button type="button" onClick={reset} className="m-boton">Intentar de nuevo</button>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
