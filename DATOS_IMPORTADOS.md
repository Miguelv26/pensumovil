# Carreras importadas del producto de datos externo

Las 34 carreras fuera de Ingeniería (10 facultades, 57 vistas de pensum) se tomaron del
**producto de datos de pensums de pregrado 2026-20** del proyecto de grado *Herramienta de avance
de carrera* (Ingeniería de Sistemas y Computación, Uniandes). Ese proyecto publica un JSON por
facultad en `producto-de-datos/pensums/*.json`. Su repositorio no trae archivo de licencia; los
pensums son información pública de la universidad.

Todas las carreras importadas llevan `(Alpha)` en el nombre: sus datos no se han verificado
todavía contra el pensum oficial de cada programa.

## Qué se importó

| Facultad | `id` | Carreras | Vistas |
|---|---|---:|---:|
| Facultad de Administración | `administracion` | 1 | 1 |
| Facultad de Economía | `economia` | 1 | 2 |
| Facultad de Ciencias | `ciencias` | 6 | 6 |
| Facultad de Medicina y Ciencias de la Salud | `medicina` | 1 | 1 |
| Facultad de Arquitectura y Diseño | `arqdis` | 2 | 2 |
| Facultad de Artes y Humanidades | `artehum` | 5 | 22 |
| Programas Interdisciplinares | `interdisciplinar` | 1 | 1 |
| Facultad de Derecho | `derecho` | 1 | 1 |
| Facultad de Ciencias Sociales | `ciencias-sociales` | 7 | 12 |
| Facultad de Educación | `educacion` | 9 | 9 |

Las carreras con varias vistas son Economía (dos alternativas terminales), Música (plan general
más 17 concentraciones) y Lenguas y Cultura (tres lenguas × dos áreas de concentración).

## Qué NO se importó

- **Ingeniería.** Los datos de ingeniería del otro proyecto salieron de este repositorio; solo
  renombran las casillas de educación general (`CBU-LIBRE-n`, `CBCC-1177`, `CCDE-1101`…). Se
  conservan los nuestros. Sus vistas extra de ingeniería (ISIS con Precálculo, IELC e IELE con
  Precálculo, doble titulación IELE + IELC) quedan pendientes.
- **Cambio Ambiental Global.** Es un pensum anterior a 2026-20 sin áreas de CBU ni curso común de
  Colombia, así que la transición de Educación General (`lib/generalEducationTransition.ts`) no lo
  puede evaluar. La fuente indica que no tiene estudiantes.
- Los archivos de reglas del otro proyecto (`equivalencias-reforma.json`, `reglas-casillas.json`,
  `prerrequisitos-oficiales.json`…) y su pipeline de datos del Observatorio.

## Cómo se convirtió

Cada vista del JSON externo se volvió un dataset nuestro:

| Externo | PensuMovil |
|---|---|
| `facultadId` / `facultad` | `faculties[].id` / `faculties[].name` en `index.json` |
| `carreraId` / `carrera` + `codigoPrograma` | `careers[].id` / `careers[].name` (`Carrera (CODE) (Alpha)`) |
| `vistaId` / `etiqueta` | `views[].id` / `views[].label` |
| `cursos[]` | `data/faculties/{facultad}/{carrera}/courses-{carrera}-{vista}.json` → `{ "courses": [...] }` |
| `pensum.totalCreditosDeclarado` | `totalCredits` en `careerRulesetConfigRegistry.ts` |
| `pensum.modeloCbu` | `cbuModel` en `CAREER_GENERAL_EDUCATION_COMPLIANCE` |

Los campos de curso (`code`, `name`, `credits`, `prereq`, `coreq`, `semester`, `category`,
`description`, `generalEducationTag`) son los mismos en ambos formatos; solo se omite
`generalEducationTag` cuando viene en `null`. Las bolsas con `semester: null` se mantienen
(la app ya las soporta).

Cada vista tiene su propio ruleset, con id `{carrera}-{vista}` (por ejemplo `administracion-2026`,
`musica-canto`):

- `index.json["rulesets"]`: `careerPrefix` es el prefijo de curso más frecuente de la carrera
  (Derecho usa `DCHO` aunque el programa sea `DERE`).
- `lib/careerRulesetConfigRegistry.ts`: todas usan `importedCareerRuleset(totalCredits)`, con el
  tope normativo de créditos 16/18/18 (extracreditación hasta 21) y los códigos de marcador
  unificados (`CBU-…`, `CLE-n`, `EP-n`, `ELEC-CIEN-n`).
- `lib/generaleducationrequirements.ts`: todas con `cbuModel: 'new-2026-2'`; Derecho además con
  `constitucionExempt: true`.

La primera vista de cada carrera es su vista de referencia (`isReferenceCurriculum`).

Ciencia de Datos (`interdisciplinar/data`) ya tenía un JSON en el repositorio que nunca se había
registrado; se movió a su carpeta de carrera y se reemplazó por la versión importada.

## Datos pendientes de confirmar

| Carrera | Qué pasa | Cómo quedó |
|---|---|---|
| Música (18 vistas) | El plan dibuja las casillas de libre elección (`CLE-1`, `CLE-2`) con 0 créditos, así que no llega al mínimo de 6 créditos de CLE | Excepción documentada en `KNOWN_PENDING_MIGRATION_PREFIXES` de `generaleducationcompliance.test.ts` |
| Música — Instrumento clásico | Trae un solo CBU libre (12 de 15 créditos de CBU, 141 créditos en total frente a 144 de las demás concentraciones) | Misma excepción |
| Medicina | El plan sugiere semestres de hasta 27 créditos, por encima del tope normativo 16/18 | Tope `kind: 'none'` de 27 créditos, dimensionado al plan; falta confirmar el tope real de la facultad |
| Química, Licenciatura en Física, Música (Piano colaborativo) | Algún semestre sugerido pasa el tope por 1 crédito | Sin cambios: cabe en la extracreditación (21) |

Para corregir uno de estos datos, edita el JSON de la carrera (o usa **Editar pensum → Proponer a
todos**, ver `CONTRIBUTING.md`) y quita la excepción del test cuando ya cumpla.
