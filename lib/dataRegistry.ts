import isis2025 from "@/data/faculties/ingenieria/isis/courses-isis-2025.json";
import isis2026 from "@/data/faculties/ingenieria/isis/courses-isis-2026.json";
import isisOld from "@/data/faculties/ingenieria/isis/courses-isis-old.json";
import isisHomologations from "@/data/faculties/ingenieria/isis/homologations-isis.json";
import isisScienceElectives from "@/data/faculties/ingenieria/isis/electives-science-isis.json";
import isisEngineeringElectives from "@/data/faculties/ingenieria/isis/electives-engineering-isis.json";
import iqui2021 from "@/data/faculties/ingenieria/iqui/iqui_2021.json";
import iqui2025Diferencial from "@/data/faculties/ingenieria/iqui/iqui_2025_diferencial.json";
import iqui2025Precalculo from "@/data/faculties/ingenieria/iqui/iqui_2025_precalculo.json";
import iqui2026Precalculo from "@/data/faculties/ingenieria/iqui/iqui_2026_precalculo.json";
import iqui2026Diferencial from "@/data/faculties/ingenieria/iqui/iqui_2026_diferencial.json";
import testCarrera2024 from "@/data/faculties/ingenieria/test-carrera/courses-test-2024.json";

import type { CoursesDataset } from "@/lib/types";
import type { Homologations } from "@/lib/homologations";
import type { ScienceElectivesDataset } from "@/lib/scienceElectives";

export const coursesFiles: Record<string, CoursesDataset> = {
  "ingenieria/isis/courses-isis-2025.json": isis2025 as any,
  "ingenieria/isis/courses-isis-2026.json": isis2026 as any,
  "ingenieria/isis/courses-isis-old.json": isisOld as any,
  "ingenieria/iqui/iqui_2021.json": iqui2021 as any,
  "ingenieria/iqui/iqui_2025_diferencial.json": iqui2025Diferencial as any,
  "ingenieria/iqui/iqui_2025_precalculo.json": iqui2025Precalculo as any,
  "ingenieria/iqui/iqui_2026_precalculo.json": iqui2026Precalculo as any,
  "ingenieria/iqui/iqui_2026_diferencial.json": iqui2026Diferencial as any,
  "ingenieria/test-carrera/courses-test-2024.json": testCarrera2024 as any,
};

export const homologationsFiles: Record<string, Homologations> = {
  "ingenieria/isis/homologations-isis.json": isisHomologations as any,
};

export const scienceElectivesFiles: Record<string, ScienceElectivesDataset> = {
  "ingenieria/isis/electives-science-isis.json": isisScienceElectives as any,
};

export const engineeringElectivesFiles: Record<string, ScienceElectivesDataset> = {
  "ingenieria/isis/electives-engineering-isis.json": isisEngineeringElectives as any,
};
