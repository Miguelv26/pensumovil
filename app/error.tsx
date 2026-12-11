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
    <main className="m-pagina">
      <div className="m-ventana" style={{ maxWidth: 720 }}>
        <div className="m-carrera">
          <h1>Algo salió mal</h1>
          <p className="m-sub">No pudimos cargar esta parte del pensum. Intenta de nuevo; tu avance sigue guardado en este navegador.</p>
          <p className="m-error-detalle">{error.message}</p>
          <div className="m-error-acciones">
            <button type="button" onClick={reset} className="m-boton">Intentar de nuevo</button>
            <Link href="/" className="m-boton-sec">Volver al inicio</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
