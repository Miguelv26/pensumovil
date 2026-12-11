# PensuMovil

Tu pensum, para planearlo a tu manera: escoge tu carrera, marca lo que ya viste, organiza lo que
te falta por semestres y comparte tu plan con un enlace.

En línea: [pensumovil.vercel.app](https://pensumovil.vercel.app)

> PensuMovil no está afiliado a la universidad. Úsalo para planear, pero no reemplaza una cita con
> la coordinación de tu programa.

## Qué hace

- Malla de carreras por facultad, con buscador por nombre o código (`ISIS`, `ECON`…).
- Versiones del pensum por fecha de ingreso, y la variante con Precálculo o Cálculo Diferencial.
- Mapa por semestres: la cinta de cada materia la marca como aprobada, el nombre abre su detalle
  (qué pide, qué abre, regla oficial, equivalencias) y arrastrarla la cambia de semestre, con
  Deshacer, Rehacer y Ctrl+Z / Ctrl+Y. En el celular se mueve desde el detalle.
- Progreso: créditos, requisitos de grado, transición 2026-20, avance por área e historial.
- Reglas de transición del DISC para el pensum antiguo de Sistemas, y homologaciones entre pensums.
- Editar tu propia versión del pensum y proponer correcciones al pensum oficial.
- PDF del plan, enlace para compartir, tema claro u oscuro y un tutorial guiado.
- El avance se guarda en el navegador (`localStorage`).

## Carreras registradas

11 facultades, 43 carreras y 77 vistas de pensum. La fuente de verdad es `data/faculties/index.json`
(esta tabla puede quedar desactualizada; ese archivo no).

| Facultad | `id` | Carreras |
|---|---|---|
| Ingeniería | `ingenieria` | `isis`, `iqui`, `civil`, `ambiental`, `iind`, `ibio`, `ielc`, `iele`, `imec` |
| Administración | `administracion` | `administracion` |
| Economía | `economia` | `economia` (2 alternativas terminales) |
| Ciencias | `ciencias` | `biologia`, `fisica`, `geociencias`, `matematicas`, `microbiologia`, `quimica` |
| Medicina | `medicina` | `medicina` |
| Arquitectura y Diseño | `arqdis` | `arquitectura`, `diseno` |
| Artes y Humanidades | `artehum` | `arte`, `historia-del-arte`, `literatura`, `musica` (18 énfasis), `narrativas-digitales` |
| Interdisciplinares | `interdisciplinar` | `data` |
| Derecho | `derecho` | `derecho` |
| Ciencias Sociales | `ciencias-sociales` | `antropologia`, `ciencia-politica`, `estudios-globales`, `filosofia`, `historia`, `lenguas-y-cultura` (6 opciones), `psicologia` |
| Educación | `educacion` | 9 licenciaturas: `licenciatura-artes`, `-biologia`, `-educacion-infantil`, `-espanol-filologia`, `-filosofia`, `-fisica`, `-historia`, `-matematicas`, `-quimica` |

Vistas de Ingeniería:

- `isis`: `2026`, `2026-precalculo`, `2025`, `2025-precalculo`, `antiguo`, `antiguo-precalculo`, `homologaciones`
- `iqui`: `2026-diferencial`, `2026-precalculo`, `2025-diferencial`, `2025-precalculo`, `2021`
- `civil`, `ambiental`, `iind`, `ibio`: `2026`
- `ielc`: `2026` (diferencial), `2026-precalculo`
- `iele`: `2026` (diferencial), `2026-precalculo`, `2026-doble` (doble titulación IELE + IELC)
- `imec`: `2026-precalculo`, `2026-diferencial`

Las carreras fuera de Ingeniería todavía no se han verificado contra el pensum oficial.

## Desarrollo

Next.js 16 (exportación estática), React 19, TypeScript, Tailwind 4 y Vitest.

```bash
npm install
npm run dev        # http://localhost:3000
```

Rutas útiles para probar:

- `/ingenieria/isis/2026`, `/ingenieria/isis/antiguo` (transición DISC), `/ingenieria/isis/homologaciones`
- `/ingenieria/iqui/2026-diferencial`
- `/derecho/derecho/2026` (exenta de Constitución y Democracia)
- `/medicina/medicina/2026` (12 semestres, tope de créditos propio)
- `/artehum/musica` (18 énfasis)

Rutas canónicas: `/`, `/{faculty}`, `/{faculty}/{career}`, `/{faculty}/{career}/{view}`. Se mantienen
por compatibilidad `/nuevo`, `/antiguo`, `/homologaciones` y `/pensumovil/*`.

Antes de subir cambios:

```bash
npm run lint
npm run test:run
npm run build
```

El lint y las pruebas corren en CI en cada push o PR a `main` (`.github/workflows/test.yml`).

Piezas clave: el diseño vive en `app/malla.css`; el mapa en `components/CourseMap.tsx` y
`components/course-map/`; el inicio y la página de carrera en `components/malla/`; las reglas en
`lib/curriculumConfig.ts` y `lib/careerRulesetConfigRegistry.ts`. La arquitectura completa está en
[CONTRIBUTING.md](CONTRIBUTING.md#arquitectura).

## Electivas reguladas de Sistemas

```bash
npm run update:electivas
```

`Scripts/update-electivas-reguladas.mjs` descarga la página oficial de electivas reguladas del
departamento y actualiza `data/faculties/ingenieria/isis/electives-science-isis.json` y
`electives-engineering-isis.json`. Detecta cada semestre por sus encabezados, convierte `YYYY-10` /
`YYYY-20` a `YYYY-1` / `YYYY-2`, extrae las tablas de Electiva Científica y de Otra Ingeniería (o el
texto, en el formato antiguo de la página), normaliza los códigos a `ABCD-1234`, quita duplicados y
ordena del semestre más reciente al más antiguo. La app las carga con `lib/scienceElectives.ts` y
`lib/engineeringElectives.ts` para los selectores de `ELEC-CIEN` y `ELEC-ING`.

El workflow `.github/workflows/update-electivas.yml` lo corre a diario (y a mano con
`workflow_dispatch`) y hace commit solo si algo cambió.

Si falla: si no encuentra cursos de una categoría, probablemente cambió el HTML de la página (revisa
los encabezados y pestañas que busca el script); si falla por red, reintenta más tarde. El script
lanza un error explícito si no logra leer alguna de las dos categorías.

## Editar pensums desde la página

- **Edición personal:** "Editar mi pensum" (menú ⋯) cambia código, nombre, créditos, semestre,
  área, prerrequisitos y correquisitos de un curso, y agrega o elimina cursos. No toca el JSON
  oficial: se guarda como una capa de cambios en `localStorage` (`prereq-radar-edits-{storageKey}`),
  viaja en el enlace de compartir y se aplica en `components/CourseMapContainer.tsx` antes de
  construir el grafo. Lógica y validación (ciclos, referencias inexistentes): `lib/curriculumEdits.ts`.
- **Propuestas al pensum oficial:** "Proponer a todos" abre un issue de GitHub prellenado
  (`.github/ISSUE_TEMPLATE/propuesta-pensum.yml`). El workflow `.github/workflows/pensum-proposal.yml`
  corre `Scripts/apply-pensum-proposal.ts`, valida con `npm run test:run` y abre un PR
  (`propuesta/issue-N`) para revisión. Requiere la etiqueta `propuesta-pensum` y, en *Settings →
  Actions → General*, permitir que GitHub Actions cree pull requests.

Cómo corregir un pensum o agregar una carrera: [CONTRIBUTING.md](CONTRIBUTING.md).

## Pendientes

1. **Pensums anteriores a 2026-20 fuera de Ingeniería.** Las 34 carreras fuera de Ingeniería solo
   tienen el plan 2026-20. Faltan sus pensums anteriores, de las mallas oficiales, para que la
   transición 2026-20 (`lib/generalEducationTransition.ts`) les aplique.
2. **Colores de área por carrera.** Sistemas usa los del plan de estudios oficial; las demás carreras
   tienen colores provisionales en `lib/careerRulesetConfigRegistry.ts`.
3. **Decir con qué curso se llenó cada electiva** (por ejemplo `ISIS-3710` en `EP-1`) y que la app
   diga si cumple la regla de la casilla (`lib/electiveSlotRules.ts`).
4. **Confirmar datos dudosos:** el CLE de Música (0 créditos) y el CBU que le falta a Instrumento
   clásico, el tope de 27 créditos de Medicina, la doble titulación IELE + IELC sin CLE, y las
   equivalencias y reglas de electivas marcadas "por confirmar". Al confirmar cada una, quitar su
   excepción de `generaleducationcompliance.test.ts` o la marca `porConfirmar`.
5. **Mover según la regla oficial.** El arrastre y el orden automático usan solo la lista de
   prerrequisitos del pensum (no dejan poner `ADMI-2606` junto a `ADMI-2604` aunque la regla
   oficial lo permite; `lib/officialPrerequisites.ts`).
6. **Analítica de uso** después del lanzamiento, para saber qué carreras verificar primero.

Deuda técnica conocida:

| Item | Archivo | Descripción |
|---|---|---|
| Strings mágicos legacy | `lib/curriculumConfig.ts` | Fallbacks que inspeccionan `viewId === 'antiguo'` o `storageKey.includes('2025')`. Se mantienen por retrocompatibilidad con localStorage existente de usuarios |
| Tests de componentes/hooks extraídos | `lib/__tests__/`, `components/` | `CourseMap`, `OptionalCourseModal` y `ReverseHomologationModal` ya tienen tests. Siguen sin tests propios: `CourseDetailPanel`, `CourseMapToolbar`, `ElectiveSelectorPanel`, `SemesterColumn`, `SemesterColumnsGrid`, `HomologationModal`, `ElectivasInfoModal`, y los hooks `useHomologationSync`, `useCourseDragAndDrop`, `useCourseMapModals`, `useCourseNodeRenderer`, `useAreaFilter` |
| Datos de carreras sin verificar | `data/faculties/*` (fuera de `ingenieria`) | Las 34 carreras fuera de Ingeniería no se han verificado contra el pensum oficial. Música dibuja su CLE con 0 créditos y la doble titulación IELE + IELC no trae CLE (excepciones documentadas en `generaleducationcompliance.test.ts`) e Instrumento clásico trae un CBU de menos; el tope de Medicina (27) está dimensionado a su plan y falta confirmar el real |
| Scraper de electivas sin alertas | `Scripts/update-electivas-reguladas.mjs` | Sí tiene manejo de errores real (valida `res.ok`, falla si no extrae ninguna sección de electivas), pero si el HTML de origen cambia sutilmente y el scraping "funciona" con datos parciales o vacíos, no hay notificación de fallo en el workflow de GitHub Actions |

## Licencia

© 2026 Miguel Angel Velandia. Todos los derechos reservados: puedes ver el código, pero no copiarlo,
modificarlo ni redistribuirlo sin permiso. Ver [LICENSE](LICENSE).
