import { loadHomologationsDatasetDynamic, resolveCatalogViewByFile, resolveHomologationRules } from "@/lib/careerCatalogResolver";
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
  
  // PASO 5A: intentar carga dinamica desde metadata del catalogo PRIMERO
  const view = resolveCatalogViewByFile(faculty, career, file);
  if (view) {
    const dynamicData = loadHomologationsDatasetDynamic(faculty, career, file);
    if (dynamicData) {
      validateHomologationsDataset(dynamicData, key);
      return dynamicData;
    }
  }
  
  // FALLBACK LEGACY: si falla la carga dinamica, intentar registro estatico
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

/**
 * PASO 5B: Calcula creditos de homologacion con reglas declarativas.
 *
 * En lugar de hardcodear: if (oldCourseCode.startsWith('ISIS-3'))
 * ahora se lee desde catalogo: rulesets[ruleset].threeHundredSeriesPattern
 *
 * Uso:
 *   const result = calculateHomologationCredits(
 *     'ELEC-PROF-001',
 *     'ISIS-3001',
 *     'isis-2025'  // ← ruleset del catalogo
 *   )
 *
 * Si no se provee ruleset, cae a logica hardcodeada legacy (retrocompatible).
 */
export function calculateHomologationCredits(
  newCourseCode: string,
  oldCourseCode: string,
  ruleset?: string
): HomologationResult {
  // Intentar enfoque declarativo cuando se provee ruleset
  if (ruleset) {
    const rulesetRules = resolveHomologationRules(ruleset);
    if (rulesetRules) {
      const threeHundredPattern = rulesetRules.threeHundredSeriesPattern;
      
      // Verificar si el codigo antiguo coincide con el patron de serie trescientos
      if (threeHundredPattern && oldCourseCode.startsWith(threeHundredPattern)) {
        const isElectivaProfesional = newCourseCode.includes('ELEC-PROF') || 
                                      newCourseCode.includes('Electiva Profesional');
        
        if (isElectivaProfesional) {
          return {
            credits: 3,
            warning: `⚠️ La materia ${oldCourseCode} vale 4 créditos en el pensum antiguo, pero solo se homologan 3 créditos. Te faltará 1 crédito por completar.`,
            isPartialHomologation: true
          };
        }
      }
    }
  }
  
  // FALLBACK LEGACY: comparacion por patrones hardcodeada (si no hay ruleset o no existe en catalogo)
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
  
  // Por defecto, homologación completa
  return {
    credits: 3,
    warning: undefined,
    isPartialHomologation: false
  };
}
