import type { Course, CoursesDataset } from "@/lib/types";

type HomologationsDataset = {
  newToOld: Record<string, string[]>;
  oldToNew: Record<string, string[]>;
  oldCourseNames?: Record<string, string>;
  newCourseNames?: Record<string, string>;
};

const validatedCoursesKeys = new Set<string>();
const validatedHomologationsKeys = new Set<string>();

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function warn(datasetKind: "courses" | "homologations", datasetKey: string, message: string) {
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

  if (!isStringArray(course.tags)) {
    throw new Error(`Dataset inválido (${datasetKey}): courses[${index}].tags debe ser string[].`);
  }
}

function validateCBUConsistency(dataset: CoursesDataset, datasetKey: string): void {
  const cbuCourses = dataset.courses.filter(
    c => c.code.startsWith('CBU') || c.cbuArea !== undefined
  );

  if (cbuCourses.length === 0) {
    // No CBU courses, nothing to validate
    return;
  }

  // Categorize courses
  const cbuWithArea = cbuCourses.filter(c => c.cbuArea !== undefined);
  const cbuWithoutArea = cbuCourses.filter(c => !c.cbuArea);

  // Count unique areas
  const uniqueAreas = new Set(cbuWithArea.map(c => c.cbuArea));

  // Warnings about coverage
  if (cbuWithoutArea.length > 0 && cbuWithArea.length > 0) {
    warn(
      "courses",
      datasetKey,
      `${cbuWithoutArea.length} de ${cbuCourses.length} cursos CBU carecen de cbuArea metadata.`
    );
  }

  // Warning about area coverage for datasets with many CBU courses
  if (cbuCourses.length >= 5 && uniqueAreas.size < 2) {
    warn(
      "courses",
      datasetKey,
      `Hay ${cbuCourses.length} cursos CBU pero solo ${uniqueAreas.size} área(s) diferente(s): ${Array.from(
        uniqueAreas
      ).join(", ")}.`
    );
  }

  // Warning about credit sum for datasets with many CBU courses
  if (cbuCourses.length >= 5) {
    const totalCredits = cbuCourses.reduce((sum, c) => sum + (c.credits || 0), 0);
    if (totalCredits < 12) {
      warn(
        "courses",
        datasetKey,
        `Hay ${cbuCourses.length} cursos CBU pero solo ${totalCredits} créditos (esperado ≥12).`
      );
    }
  }
}

export function validateCoursesDataset(dataset: CoursesDataset, datasetKey: string): void {
  if (validatedCoursesKeys.has(datasetKey)) return;

  if (!isPlainObject(dataset)) {
    throw new Error(`Dataset inválido (${datasetKey}): debe ser un objeto.`);
  }

  if (!Array.isArray(dataset.courses)) {
    throw new Error(`Dataset inválido (${datasetKey}): falta courses[] o no es un arreglo.`);
  }

  const seenCodes = new Set<string>();
  const allCodes = new Set<string>();

  dataset.courses.forEach((course, index) => {
    validateCourseStrict(course, datasetKey, index);
    allCodes.add(course.code);

    if (seenCodes.has(course.code)) {
      warn("courses", datasetKey, `code duplicado detectado: ${course.code}.`);
    }
    seenCodes.add(course.code);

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

    // Validate CBU metadata if present
    if (course.cbuArea !== undefined && typeof course.cbuArea !== "string") {
      warn("courses", datasetKey, `${course.code}: cbuArea debería ser string.`);
    }

    // Detect courses with CBU code but missing cbuArea
    const isCBUCode = course.code.startsWith('CBU');
    if (isCBUCode && !course.cbuArea) {
      warn("courses", datasetKey, `${course.code}: tiene prefijo CBU pero falta cbuArea metadata.`);
    }
  });

  // Validate CBU consistency if the dataset has CBU courses
  validateCBUConsistency(dataset, datasetKey);

  dataset.courses.forEach((course) => {
    for (const prereqCode of course.prereq) {
      if (!allCodes.has(prereqCode)) {
        warn("courses", datasetKey, `${course.code}: prereq ${prereqCode} no existe en el dataset.`);
      }
    }

    for (const coreqCode of course.coreq) {
      if (!allCodes.has(coreqCode)) {
        warn("courses", datasetKey, `${course.code}: coreq ${coreqCode} no existe en el dataset.`);
      }
    }
  });

  validatedCoursesKeys.add(datasetKey);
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