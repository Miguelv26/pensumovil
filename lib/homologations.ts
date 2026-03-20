import { homologationsFiles } from "@/lib/dataRegistry";
import { validateHomologationsDataset } from "@/lib/datasetValidation";

export type Homologations = {
  newToOld: Record<string, string[]>;
  oldToNew: Record<string, string[]>;
  oldCourseNames?: Record<string, string>;
  newCourseNames?: Record<string, string>;
};

export function getHomologationsDataset(faculty: string, career: string, file: string): Homologations {
  const key = `${faculty}/${career}/${file}`;
  const ds = homologationsFiles[key];
  if (!ds) throw new Error(`Homologaciones no registradas: ${key}`);
  validateHomologationsDataset(ds, key);
  return ds;
}

export function getOldEquivalents(data: Homologations, newCode: string): string[] {
  return data.newToOld[newCode] ?? [];
}

export function getNewEquivalents(data: Homologations, oldCode: string): string[] {
  return data.oldToNew[oldCode] ?? [];
}

export interface HomologationResult {
  credits: number;
  warning?: string;
  isPartialHomologation: boolean;
}

export function calculateHomologationCredits(
  newCourseCode: string,
  oldCourseCode: string
): HomologationResult {
  // Verificar si es una electiva profesional homologando ISIS-3XXX
  const isElectivaProfesional = newCourseCode.includes('ELEC-PROF') || 
                                 newCourseCode.includes('Electiva Profesional');
  const isISIS3XXX = oldCourseCode.startsWith('ISIS-3');
  
  if (isElectivaProfesional && isISIS3XXX) {
    return {
      credits: 3,
      warning: `⚠️ La materia ${oldCourseCode} vale 4 créditos en el pensum antiguo, pero solo se homologan 3 créditos. Te faltará 1 crédito por completar.`,
      isPartialHomologation: true
    };
  }
  
  // Por defecto, homologación completa (ajusta según tus créditos)
  return {
    credits: 3, // o el valor que corresponda
    warning: undefined,
    isPartialHomologation: false
  };
}
