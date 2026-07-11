import { loadCoursesDatasetDynamic, resolveCatalogViewByFile } from "@/lib/careerCatalogResolver";
import { validateCoursesDataset } from "@/lib/datasetValidation";
import type { CoursesDataset } from "@/lib/types";

export function getCoursesDataset(faculty: string, career: string, file: string): CoursesDataset {
  const key = `${faculty}/${career}/${file}`;
  const view = resolveCatalogViewByFile(faculty, career, file);
  const data = loadCoursesDatasetDynamic(faculty, career, file);
  if (!data) throw new Error(`No se pudo cargar el dataset: ${key}`);
  validateCoursesDataset(data, key, { ruleset: view?.ruleset });
  return data as CoursesDataset;
}