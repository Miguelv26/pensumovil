# Historias De Usuario

## Ya cubierto por la aplicación

1. Seleccionar facultad, carrera y vista curricular.
2. Marcar cursos completados.
3. Reorganizar cursos por semestre.
4. Consultar homologaciones cuando la vista existe.
5. Ver avance de créditos y estado de prerrequisitos.
6. Persistir progreso en almacenamiento local.
7. Alternar tema visual.
8. Exportar o compartir el plan.
9. Buscar un curso del mapa por código o nombre y saltar a él (`components/course-map/CourseSearch.tsx`).
10. Elegir entre 43 carreras de 11 facultades.
11. Ver la regla oficial de prerrequisitos de un curso y desbloquearlo con cualquier alternativa
    que acepte Registro (`lib/officialPrerequisites.ts`).
12. Ver cuántos créditos lleva en cada área del pensum (`lib/areaProgress.ts`).
13. Elegir la variante de su pensum: ingreso con Precálculo o con Cálculo Diferencial (ISIS, IELC,
    IELE) y la doble titulación IELE + IELC.
14. Saber a qué curso nuevo equivale uno que vio con un código anterior, y buscarlo por ese código
    (`lib/courseEquivalences.ts`).
15. Ver qué cursos sirven en una casilla de electiva (`lib/electiveSlotRules.ts`).

## Pendiente / mejoras

1. **Abrir la app desde una URL pública.** Hoy no está publicada: GitHub Pages dejó de desplegar
   cuando el repo pasó a privado. Opciones: volver el repo público (Pages vuelve a funcionar y
   también "Proponer a todos") o publicar en Vercel y desactivar el workflow de Pages.
2. **Encontrar mi pensum aunque haya entrado antes de 2026-20.** Las 34 carreras fuera de Ingeniería
   solo tienen el plan 2026-20. Faltan sus pensums anteriores, tomados de las mallas oficiales de
   cada programa, para que la transición 2026-20 (`lib/generalEducationTransition.ts`) les aplique.
   Empezar por las carreras con más estudiantes.
3. **Decir con qué curso llené cada electiva.** Escribir el curso que realmente vi en una casilla
   (por ejemplo `ISIS-3710` en `EP-1`) y que la app diga si cumple la regla de la casilla
   (`lib/electiveSlotRules.ts`), para que el avance cuente cursos reales y no solo casillas marcadas.
4. **Confiar en los datos de mi carrera.** Verificar contra el pensum oficial o con cada
   departamento:
   - el CLE de Música (0 créditos) y el CBU que le falta a Instrumento clásico;
   - el tope de 27 créditos por semestre de Medicina;
   - la doble titulación IELE + IELC, que no trae CLE;
   - las equivalencias y reglas de electivas marcadas "por confirmar".

   Al confirmar cada una, quitar su excepción de `generaleducationcompliance.test.ts` o la marca
   `porConfirmar`.
5. **Mover un curso según la regla oficial.** Arrastrar cursos y el reordenamiento automático usan
   solo la lista de prerrequisitos del pensum: por ejemplo, no dejan poner `ADMI-2606` en el mismo
   semestre que `ADMI-2604`, aunque la regla oficial lo permite (`lib/officialPrerequisites.ts`).
6. **Analítica de uso (después del lanzamiento).** Saber qué carreras y vistas se usan, para
   priorizar cuáles verificar primero.
7. Reglas de grado más completas.
8. Mejoras de UX para administración de pensum.
