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

1. Reglas de grado más completas.
2. Mejoras de UX para administración de pensum.
