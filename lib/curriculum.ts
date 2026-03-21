import { loadCoursesDatasetDynamic, resolveCatalogViewByFile } from "@/lib/careerCatalogResolver";
import { coursesFiles } from "@/lib/dataRegistry";
import { validateCoursesDataset } from "@/lib/datasetValidation";
import type { CoursesDataset } from "@/lib/types";

export function getCoursesDataset(faculty: string, career: string, file: string): CoursesDataset {
  const key = `${faculty}/${career}/${file}`;
  
  // PASO 5A: Try dynamic load from catalog metadata FIRST
  const view = resolveCatalogViewByFile(faculty, career, file);
  if (view) {
    const dynamicData = loadCoursesDatasetDynamic(faculty, career, file);
    if (dynamicData) {
      validateCoursesDataset(dynamicData, key, { ruleset: view.ruleset });
      return dynamicData;
    }
  }
  
  // LEGACY FALLBACK: If dynamic load fails, try registry
  const ds = coursesFiles[key];
  if (!ds) throw new Error(`Dataset no registrado: ${key}`);
  validateCoursesDataset(ds, key, { ruleset: view?.ruleset });
  return ds;
}


