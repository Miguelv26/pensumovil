import { loadHomologationsDatasetDynamic, resolveCatalogView, getThreeHundredSeriesPattern, resolveHomologationRules } from "@/lib/careerCatalogResolver";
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
  
  // PASO 5A: Try dynamic load from catalog metadata FIRST
  const view = resolveCatalogView(faculty, career, file.replace('.json', ''));
  if (view) {
    const dynamicData = loadHomologationsDatasetDynamic(faculty, career, file);
    if (dynamicData) {
      validateHomologationsDataset(dynamicData, key);
      return dynamicData;
    }
  }
  
  // LEGACY FALLBACK: If dynamic load fails, try registry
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
 * PASO 5B: Calculate homologation credits based on declarative rules.
 * 
 * Instead of hardcoded: if (oldCourseCode.startsWith('ISIS-3'))
 * Now reads from catalog: rulesets[ruleset].threeHundredSeriesPattern
 * 
 * Usage:
 *   const result = calculateHomologationCredits(
 *     'ELEC-PROF-001',
 *     'ISIS-3001',
 *     'isis-2025'  // ← Ruleset from catalog
 *   )
 * 
 * If ruleset not provided, falls back to legacy hardcoding (backward compatible).
 */
export function calculateHomologationCredits(
  newCourseCode: string,
  oldCourseCode: string,
  ruleset?: string
): HomologationResult {
  // Try declarative approach if ruleset provided
  if (ruleset) {
    const rulesetRules = resolveHomologationRules(ruleset);
    if (rulesetRules) {
      const threeHundredPattern = rulesetRules.threeHundredSeriesPattern;
      
      // Check if old code matches the three-hundred-series pattern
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
  
  // LEGACY FALLBACK: Hardcoded pattern matching (if no ruleset or not in catalog)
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
