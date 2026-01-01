import homologationsData from '@/data/homologations.json'

export type Homologations = {
  newToOld: Record<string, string[]>
  oldToNew: Record<string, string[]>
  oldCourseNames?: Record<string, string>
  newCourseNames?: Record<string, string>
}

const data: Homologations = homologationsData as any

export function getOldEquivalents(newCode: string): string[] {
  return data.newToOld[newCode] ?? []
}

export function getNewEquivalents(oldCode: string): string[] {
  return data.oldToNew[oldCode] ?? []
}

// Minimal examples (can be promoted to tests)
export function _examples() {
  return {
    ISIS_1611_to_old: getOldEquivalents('ISIS-1611'),
    ISIS_2611_to_old: getOldEquivalents('ISIS-2611'),
    old_3302_to_new: getNewEquivalents('ISIS-3302'),
    old_3xxx_to_new: getNewEquivalents('ISIS-3XXX'),
  }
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
