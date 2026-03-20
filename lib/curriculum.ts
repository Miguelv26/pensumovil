import { coursesFiles } from "@/lib/dataRegistry";
import { validateCoursesDataset } from "@/lib/datasetValidation";
import type { CoursesDataset } from "@/lib/types";

export function getCoursesDataset(faculty: string, career: string, file: string): CoursesDataset {
  const key = `${faculty}/${career}/${file}`;
  const ds = coursesFiles[key];
  if (!ds) throw new Error(`Dataset no registrado: ${key}`);
  validateCoursesDataset(ds, key);
  return ds;
}


