import type { Course, CoursesDataset } from "@/lib/types";

type HomologationsDataset = {
  newToOld: Record<string, string[]>;
  oldToNew: Record<string, string[]>;
  oldCourseNames?: Record<string, string>;
  newCourseNames?: Record<string, string>;
};

const validatedCoursesKeys = new Set<string>();
const validatedHomologationsKeys = new Set<string>();
const validatedElectivesKeys = new Set<string>();

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isStringOrStringArray(value: unknown): value is string | string[] {
  return typeof value === "string" || isStringArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function warn(datasetKind: "courses" | "homologations" | "electives", datasetKey: string, message: string) {
  console.warn(`[dataset-validation:${datasetKind}] ${datasetKey}: ${message}`);
}

function validateCourseStrict(course: unknown, datasetKey: string, index: number): asserts course is Course {
  if (!isPlainObject(course)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}] debe ser un objeto.`);
  }

  if (typeof course.code !== "string" || !course.code.trim()) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].code debe ser string no vacío.`);
  }

  if (typeof course.name !== "string" || !course.name.trim()) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].name debe ser string no vacío.`);
  }

  if (typeof course.credits !== "number" || !Number.isFinite(course.credits)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].credits debe ser número.`);
  }

  if (!isStringArray(course.prereq)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].prereq debe ser string[].`);
  }

  if (!isStringArray(course.coreq)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].coreq debe ser string[].`);
  }

  if (!isStringOrStringArray(course.category)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].category debe ser string o string[].`);
  }
}

type DatasetValidationContext = {
  ruleset?: string
}

export function validateCoursesDataset(dataset: CoursesDataset, datasetKey: string, _context?: DatasetValidationContext): void {
  if (validatedCoursesKeys.has(datasetKey)) return;

  if (!isPlainObject(dataset)) {
    throw new Error(`Dataset inválido (${datasetKey}): debe ser un objeto.`);
  }

  if (!Array.isArray(dataset.courses)) {
    throw new Error(`Dataset inválido (${datasetKey}): falta courses[] o no es un arreglo.`);
  }

  dataset.courses.forEach((course, index) => {
    validateCourseStrict(course, datasetKey, index);

    if (course.semester !== undefined && course.semester !== null && typeof course.semester !== "number") {
      warn("courses", datasetKey, `${course.code}: semester debería ser number | null.`);
    }

    if (course.optionalGroup !== undefined && typeof course.optionalGroup !== "string") {
      warn("courses", datasetKey, `${course.code}: optionalGroup debería ser string.`);
    }

    if (course.isOptional !== undefined && typeof course.isOptional !== "boolean") {
      warn("courses", datasetKey, `${course.code}: isOptional debería ser boolean.`);
    }

    if (course.isHomologable !== undefined && typeof course.isHomologable !== "boolean") {
      warn("courses", datasetKey, `${course.code}: isHomologable debería ser boolean.`);
    }

    if (course.countsTowardLoadLimit !== undefined && typeof course.countsTowardLoadLimit !== "boolean") {
      warn("courses", datasetKey, `${course.code}: countsTowardLoadLimit debería ser boolean.`);
    }

    if (course.optionalType !== undefined && typeof course.optionalType !== "string") {
      warn("courses", datasetKey, `${course.code}: optionalType debería ser string.`);
    }

    if (course.category !== undefined && !isStringOrStringArray(course.category)) {
      warn("courses", datasetKey, `${course.code}: category debería ser string o string[].`);
    }

    if (course.description !== undefined && typeof course.description !== "string") {
      warn("courses", datasetKey, `${course.code}: description debe ser un string.`);
    }
  });

  for (const issue of findCourseReferenceIssues(dataset.courses)) {
    warn("courses", datasetKey, issue.message);
  }

  validatedCoursesKeys.add(datasetKey);
}

export type CourseReferenceIssue = {
  kind: "duplicate-code" | "missing-prereq" | "missing-coreq" | "prereq-cycle";
  code: string;
  ref?: string;
  message: string;
};

/**
 * Chequeos de consistencia entre cursos (codigos duplicados, prerrequisitos/correquisitos que
 * apuntan a cursos inexistentes y ciclos de prerrequisitos). Es pura: no lanza ni cachea, para
 * que tambien la use el editor de pensum en el navegador (lib/curriculumEdits.ts).
 */
export function findCourseReferenceIssues(courses: Course[]): CourseReferenceIssue[] {
  const issues: CourseReferenceIssue[] = [];
  const allCodes = new Set<string>();
  const prereqsByCode = new Map<string, string[]>();

  for (const course of courses) {
    if (allCodes.has(course.code)) {
      issues.push({ kind: "duplicate-code", code: course.code, message: `code duplicado detectado: ${course.code}.` });
    }
    allCodes.add(course.code);
    prereqsByCode.set(course.code, course.prereq);
  }

  for (const course of courses) {
    for (const prereqCode of course.prereq) {
      if (!allCodes.has(prereqCode)) {
        issues.push({ kind: "missing-prereq", code: course.code, ref: prereqCode, message: `${course.code}: prereq ${prereqCode} no existe en el dataset.` });
      }
    }

    for (const coreqCode of course.coreq) {
      if (!allCodes.has(coreqCode)) {
        issues.push({ kind: "missing-coreq", code: course.code, ref: coreqCode, message: `${course.code}: coreq ${coreqCode} no existe en el dataset.` });
      }
    }
  }

  // DFS iterativo de tres colores sobre las aristas curso -> prerrequisito. Solo los
  // prerrequisitos forman ciclos invalidos; los correquisitos mutuos son normales.
  const state = new Map<string, "visiting" | "done">();
  for (const start of prereqsByCode.keys()) {
    if (state.has(start)) continue;
    const stack: Array<{ code: string; next: number }> = [{ code: start, next: 0 }];
    state.set(start, "visiting");

    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const prereqs = prereqsByCode.get(frame.code) ?? [];

      if (frame.next >= prereqs.length) {
        state.set(frame.code, "done");
        stack.pop();
        continue;
      }

      const prereqCode = prereqs[frame.next++];
      if (!prereqsByCode.has(prereqCode)) continue;

      const prereqState = state.get(prereqCode);
      if (prereqState === "visiting") {
        issues.push({ kind: "prereq-cycle", code: frame.code, ref: prereqCode, message: `${frame.code}: prereq ${prereqCode} forma un ciclo de prerrequisitos.` });
      } else if (prereqState === undefined) {
        state.set(prereqCode, "visiting");
        stack.push({ code: prereqCode, next: 0 });
      }
    }
  }

  return issues;
}

function validateMapOfStringArraysStrict(
  value: unknown,
  datasetKey: string,
  field: "newToOld" | "oldToNew"
): asserts value is Record<string, string[]> {
  if (!isPlainObject(value)) {
    throw new Error(`Dataset inválido (${datasetKey}): ${field} debe ser un objeto.`);
  }

  for (const [mapKey, mapValue] of Object.entries(value)) {
    if (!isStringArray(mapValue)) {
      throw new Error(`Dataset inválido (${datasetKey}): ${field}[${mapKey}] debe ser string[].`);
    }
  }
}

function validateNamesMapWarning(
  value: unknown,
  datasetKey: string,
  field: "oldCourseNames" | "newCourseNames"
): Record<string, string> | undefined {
  if (value === undefined) return undefined;

  if (!isPlainObject(value)) {
    warn("homologations", datasetKey, `${field} debería ser Record<string, string>.`);
    return undefined;
  }

  for (const [mapKey, mapValue] of Object.entries(value)) {
    if (typeof mapValue !== "string") {
      warn("homologations", datasetKey, `${field}[${mapKey}] debería ser string.`);
    }
  }

  return value as Record<string, string>;
}

export function validateHomologationsDataset(dataset: HomologationsDataset, datasetKey: string): void {
  if (validatedHomologationsKeys.has(datasetKey)) return;

  if (!isPlainObject(dataset)) {
    throw new Error(`Dataset inválido (${datasetKey}): debe ser un objeto.`);
  }

  validateMapOfStringArraysStrict(dataset.newToOld, datasetKey, "newToOld");
  validateMapOfStringArraysStrict(dataset.oldToNew, datasetKey, "oldToNew");

  const oldCourseNames = validateNamesMapWarning(dataset.oldCourseNames, datasetKey, "oldCourseNames");
  const newCourseNames = validateNamesMapWarning(dataset.newCourseNames, datasetKey, "newCourseNames");

  for (const [newCode, oldCodes] of Object.entries(dataset.newToOld)) {
    for (const oldCode of oldCodes) {
      const reverse = dataset.oldToNew[oldCode] ?? [];
      if (!reverse.includes(newCode)) {
        warn("homologations", datasetKey, `inconsistencia: ${newCode} -> ${oldCode} no existe en oldToNew.`);
      }
    }
  }

  for (const [oldCode, newCodes] of Object.entries(dataset.oldToNew)) {
    for (const newCode of newCodes) {
      const reverse = dataset.newToOld[newCode] ?? [];
      if (!reverse.includes(oldCode)) {
        warn("homologations", datasetKey, `inconsistencia: ${oldCode} -> ${newCode} no existe en newToOld.`);
      }
    }
  }

  if (oldCourseNames) {
    for (const oldCode of Object.keys(oldCourseNames)) {
      if (!(oldCode in dataset.oldToNew)) {
        warn("homologations", datasetKey, `oldCourseNames incluye ${oldCode} sin entrada en oldToNew.`);
      }
    }
  }

  if (newCourseNames) {
    for (const newCode of Object.keys(newCourseNames)) {
      if (!(newCode in dataset.newToOld)) {
        warn("homologations", datasetKey, `newCourseNames incluye ${newCode} sin entrada en newToOld.`);
      }
    }
  }

  validatedHomologationsKeys.add(datasetKey);
}

export function validateElectivesDataset(dataset: unknown, datasetKey: string): void {
  if (validatedElectivesKeys.has(datasetKey)) return;

  if (!isPlainObject(dataset)) {
    throw new Error(`Dataset inválido (${datasetKey}): debe ser un objeto.`);
  }

  if (!isPlainObject(dataset.semesters)) {
    throw new Error(`Dataset inválido (${datasetKey}): falta semesters o no es un objeto.`);
  }

  for (const [semester, options] of Object.entries(dataset.semesters)) {
    if (!Array.isArray(options)) {
      throw new Error(`Dataset inválido (${datasetKey}): semesters["${semester}"] debe ser un arreglo.`);
    }

    if (options.length === 0) {
      warn("electives", datasetKey, `semesters["${semester}"] está vacío.`);
    }

    const seenCodes = new Set<string>();
    options.forEach((option, index) => {
      if (!isPlainObject(option)) {
        throw new Error(`Dataset inválido (${datasetKey}): semesters["${semester}"][${index}] debe ser un objeto.`);
      }

      if (typeof option.code !== "string" || !option.code.trim()) {
        throw new Error(
          `Dataset inválido (${datasetKey}): semesters["${semester}"][${index}].code debe ser string no vacío.`
        );
      }

      if (typeof option.name !== "string" || !option.name.trim()) {
        throw new Error(
          `Dataset inválido (${datasetKey}): semesters["${semester}"][${index}].name debe ser string no vacío.`
        );
      }

      if (seenCodes.has(option.code)) {
        warn("electives", datasetKey, `semesters["${semester}"]: code duplicado detectado: ${option.code}.`);
      }
      seenCodes.add(option.code);
    });
  }

  validatedElectivesKeys.add(datasetKey);
}

type CatalogValidationContext = {
  source: string
}

function failCatalog(context: CatalogValidationContext, message: string): never {
  throw new Error(`[catalog-validation] ${context.source}: ${message}`)
}

type CatalogViewShape = {
  id: string
  kind: 'coursemap' | 'homologations'
  file: string
  ruleset?: string
  counterpartViewId?: string
  homologationsViewId?: string
  referenceCurriculumViewId?: string
  isReferenceCurriculum?: boolean
  helpPanelId?: string | null
}

function getObjectField(obj: Record<string, unknown>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined
}

function validateCareerViewsStrict(
  context: CatalogValidationContext,
  facultyId: string,
  careerId: string,
  rawViews: unknown
): void {
  const careerPath = `faculties/${facultyId}/careers/${careerId}`

  if (!Array.isArray(rawViews) || rawViews.length === 0) {
    failCatalog(context, `${careerPath}: "views" debe ser un arreglo no vacío.`)
  }

  const views = rawViews.map((rawView, index): CatalogViewShape => {
    const viewPath = `${careerPath}/views[${index}]`
    if (!isPlainObject(rawView)) {
      failCatalog(context, `${viewPath} debe ser un objeto.`)
    }

    const id = getObjectField(rawView, 'id')
    const kind = getObjectField(rawView, 'kind')
    const file = getObjectField(rawView, 'file')

    if (!isNonEmptyString(id)) {
      failCatalog(context, `${viewPath}.id debe ser string no vacío.`)
    }

    if (kind !== 'coursemap' && kind !== 'homologations') {
      failCatalog(context, `${viewPath} (${id}): kind inválido "${String(kind)}". Usa "coursemap" o "homologations".`)
    }

    if (!isNonEmptyString(file)) {
      failCatalog(context, `${viewPath} (${id}): file es obligatorio y debe ser string no vacío.`)
    }

    const ruleset = getObjectField(rawView, 'ruleset')
    if (ruleset !== undefined && !isNonEmptyString(ruleset)) {
      failCatalog(context, `${viewPath} (${id}): ruleset, si existe, debe ser string no vacío.`)
    }

    const counterpartViewId = getObjectField(rawView, 'counterpartViewId')
    if (counterpartViewId !== undefined && !isNonEmptyString(counterpartViewId)) {
      failCatalog(context, `${viewPath} (${id}): counterpartViewId, si existe, debe ser string no vacío.`)
    }

    const homologationsViewId = getObjectField(rawView, 'homologationsViewId')
    if (homologationsViewId !== undefined && !isNonEmptyString(homologationsViewId)) {
      failCatalog(context, `${viewPath} (${id}): homologationsViewId, si existe, debe ser string no vacío.`)
    }

    const referenceCurriculumViewId = getObjectField(rawView, 'referenceCurriculumViewId')
    if (referenceCurriculumViewId !== undefined && !isNonEmptyString(referenceCurriculumViewId)) {
      failCatalog(context, `${viewPath} (${id}): referenceCurriculumViewId, si existe, debe ser string no vacío.`)
    }

    const isReferenceCurriculum = getObjectField(rawView, 'isReferenceCurriculum')
    if (isReferenceCurriculum !== undefined && typeof isReferenceCurriculum !== 'boolean') {
      failCatalog(context, `${viewPath} (${id}): isReferenceCurriculum, si existe, debe ser boolean.`)
    }

    const helpPanelId = getObjectField(rawView, 'helpPanelId')
    if (helpPanelId !== undefined && helpPanelId !== null && !isNonEmptyString(helpPanelId)) {
      failCatalog(context, `${viewPath} (${id}): helpPanelId, si existe, debe ser string no vacío o null.`)
    }

    return {
      id,
      kind,
      file,
      ruleset: ruleset as string | undefined,
      counterpartViewId: counterpartViewId as string | undefined,
      homologationsViewId: homologationsViewId as string | undefined,
      referenceCurriculumViewId: referenceCurriculumViewId as string | undefined,
      isReferenceCurriculum: isReferenceCurriculum as boolean | undefined,
      helpPanelId: helpPanelId as string | null | undefined,
    }
  })

  const ids = new Set<string>()
  const files = new Set<string>()
  for (const view of views) {
    if (ids.has(view.id)) {
      failCatalog(context, `${careerPath}: id de vista duplicado "${view.id}".`)
    }
    ids.add(view.id)

    if (files.has(view.file)) {
      failCatalog(context, `${careerPath}: file de vista duplicado "${view.file}".`)
    }
    files.add(view.file)
  }

  const byId = new Map(views.map(v => [v.id, v]))
  const coursemaps = views.filter(v => v.kind === 'coursemap')

  for (const view of views) {
    const viewPath = `${careerPath}/views/${view.id}`

    if (view.kind === 'coursemap' && !isNonEmptyString(view.ruleset)) {
      failCatalog(context, `${viewPath}: toda vista coursemap debe declarar ruleset.`)
    }

    if (view.kind === 'coursemap' && view.helpPanelId === undefined) {
      failCatalog(context, `${viewPath}: helpPanelId es obligatorio (puede ser null explícito).`)
    }

    if (view.kind === 'homologations') {
      const hasDirectRuleset = isNonEmptyString(view.ruleset)
      const explicitReference = view.referenceCurriculumViewId
        ? byId.get(view.referenceCurriculumViewId)
        : undefined

      if (view.referenceCurriculumViewId && !explicitReference) {
        failCatalog(context, `${viewPath}: referenceCurriculumViewId="${view.referenceCurriculumViewId}" no existe.`)
      }

      if (explicitReference && explicitReference.kind !== 'coursemap') {
        failCatalog(context, `${viewPath}: referenceCurriculumViewId debe apuntar a una vista coursemap.`)
      }

      const linkedReferenceCoursemaps = coursemaps.filter(
        c => c.homologationsViewId === view.id && c.isReferenceCurriculum === true
      )

      const canResolveRulesetFromMetadata = hasDirectRuleset || Boolean(explicitReference) || linkedReferenceCoursemaps.length === 1
      if (!canResolveRulesetFromMetadata) {
        failCatalog(
          context,
          `${viewPath}: homologations debe declarar ruleset, o referenceCurriculumViewId válido, ` +
            `o tener exactamente un coursemap referenciado con isReferenceCurriculum=true.`
        )
      }

      if (linkedReferenceCoursemaps.length > 1 && !explicitReference && !hasDirectRuleset) {
        failCatalog(
          context,
          `${viewPath}: hay múltiples coursemaps de referencia para homologations sin referenceCurriculumViewId explícito.`
        )
      }
    }

    if (view.counterpartViewId) {
      const counterpart = byId.get(view.counterpartViewId)
      if (!counterpart) {
        failCatalog(context, `${viewPath}: counterpartViewId="${view.counterpartViewId}" no existe.`)
      }
      if (counterpart && counterpart.kind !== 'coursemap') {
        failCatalog(context, `${viewPath}: counterpartViewId debe apuntar a una vista coursemap.`)
      }
    }

    if (view.homologationsViewId) {
      const homologations = byId.get(view.homologationsViewId)
      if (!homologations) {
        failCatalog(context, `${viewPath}: homologationsViewId="${view.homologationsViewId}" no existe.`)
      }
      if (homologations && homologations.kind !== 'homologations') {
        failCatalog(context, `${viewPath}: homologationsViewId debe apuntar a una vista homologations.`)
      }
    }

    if (view.referenceCurriculumViewId) {
      const reference = byId.get(view.referenceCurriculumViewId)
      if (!reference) {
        failCatalog(context, `${viewPath}: referenceCurriculumViewId="${view.referenceCurriculumViewId}" no existe.`)
      }
      if (reference && reference.kind !== 'coursemap') {
        failCatalog(context, `${viewPath}: referenceCurriculumViewId debe apuntar a una vista coursemap.`)
      }
      if (reference && !isNonEmptyString(reference.ruleset)) {
        failCatalog(context, `${viewPath}: la vista referenciada en referenceCurriculumViewId debe tener ruleset.`)
      }
    }

    if (view.isReferenceCurriculum && view.kind !== 'coursemap') {
      failCatalog(context, `${viewPath}: isReferenceCurriculum solo aplica a vistas coursemap.`)
    }
  }
}

export function validateCatalogDataStrict(catalog: unknown, source = 'data/faculties/index.json'): void {
  const context: CatalogValidationContext = { source }

  if (!isPlainObject(catalog)) {
    failCatalog(context, 'el catálogo debe ser un objeto.')
  }

  if (!Array.isArray(catalog.faculties) || catalog.faculties.length === 0) {
    failCatalog(context, 'faculties debe ser un arreglo no vacío.')
  }

  const facultyIds = new Set<string>()
  for (const [facultyIndex, faculty] of catalog.faculties.entries()) {
    const facultyPath = `faculties[${facultyIndex}]`
    if (!isPlainObject(faculty)) {
      failCatalog(context, `${facultyPath} debe ser un objeto.`)
    }

    if (!isNonEmptyString(faculty.id)) {
      failCatalog(context, `${facultyPath}.id debe ser string no vacío.`)
    }
    if (facultyIds.has(faculty.id)) {
      failCatalog(context, `id de facultad duplicado "${faculty.id}".`)
    }
    facultyIds.add(faculty.id)

    if (!Array.isArray(faculty.careers) || faculty.careers.length === 0) {
      failCatalog(context, `${facultyPath} (${faculty.id}): careers debe ser un arreglo no vacío.`)
    }

    const careerIds = new Set<string>()
    for (const [careerIndex, career] of faculty.careers.entries()) {
      const careerPath = `${facultyPath}/careers[${careerIndex}]`
      if (!isPlainObject(career)) {
        failCatalog(context, `${careerPath} debe ser un objeto.`)
      }

      if (!isNonEmptyString(career.id)) {
        failCatalog(context, `${careerPath}.id debe ser string no vacío.`)
      }
      if (careerIds.has(career.id)) {
        failCatalog(context, `${facultyPath} (${faculty.id}): id de carrera duplicado "${career.id}".`)
      }
      careerIds.add(career.id)

      validateCareerViewsStrict(context, faculty.id, career.id, career.views)
    }
  }
}