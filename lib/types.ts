export type Course = {
  code: string
  name: string
  description?: string // Texto descriptivo del curso para el panel de detalle
  credits: number
  prereq: string[]
  coreq: string[]
  tags: string[]
  semester?: number | null // Numero de semestre opcional para layout; null significa fuera del pensum principal
  optionalGroup?: string // ID de grupo para cursos mutuamente excluyentes
  isOptional?: boolean // Indica si el curso es opcional
  isHomologable?: boolean // Indica si el curso puede homologarse (marcado completado sin prerrequisitos)
  countsTowardLoadLimit?: boolean // Forzado explicito para conteo de tope de carga normativa
  cbuArea?: string // Clasificacion de area CBU (ej: "Pensamiento Científico")
  optionalType?: string // Clasificacion opcional explicita (ej: "cle", "electiva-prof", "electiva-cien")
  category?: string // Categoria de metadata generica para clasificacion configurable
}

export type CoursesDataset = {
  courses: Course[]
}

export type CBUValidationRule = {
  minCourses: number
  minCredits: number
  minAreas: number
  equivalentAreas?: string[][] // Grupos de areas que cuentan como una sola area
}

export type CBUIdentificationConfig = {
  codePrefixes?: string[]
  allowLegacyCBUPrefixFallback?: boolean
}

export type CBUValidationResult = {
  isValid: boolean
  coursesCount: number
  creditsCount: number
  areasCount: number
  coursesByArea: Record<string, string[]>
  violations: {
    courses?: string
    credits?: string
    areas?: string
  }
}

export type BuiltInCurriculumRuleset = 'isis-old' | 'isis-2025' | 'isis-2026-2'

// Mantiene IntelliSense para rulesets integrados permitiendo nuevos rulesets
// definidos en catalogo sin editar los tipos base.
export type CurriculumRuleset = BuiltInCurriculumRuleset | (string & {})

export type CurriculumReformStatus = 'reformed' | 'non-reformed'

export type ExtracreditationEligibility = 'unknown' | 'eligible' | 'not-eligible'

export type CreditCapExclusionRule = {
  codePrefixes: string[]
  nameIncludes: string[]
  tagIncludes: string[]
}

export type NormativeCreditCapPolicy = {
  kind: 'normative'
  capsByEnrollmentSemester: {
    first: number
    second: number
    thirdOrMore: number
  }
  extracreditation: {
    enabledFromEnrollmentSemester: number
    maxCredits: number
    eligibility: ExtracreditationEligibility
  }
  exclusions: CreditCapExclusionRule
}

export type NoNormativeCreditCapPolicy = {
  kind: 'none'
  defaultMaxCreditsPerSemester: number
  maxCreditsPerSemesterWithApproval: number
}

export type CreditCapPolicy = NormativeCreditCapPolicy | NoNormativeCreditCapPolicy

export type CreditCapResolutionContext = {
  semester: number
  enrollmentSemester: number
  isIntersemestral: boolean
  totalCredits: number
  hasExtraCreditApproval?: boolean
  hasNonReformedHighLoadApproval?: boolean
}

export type ResolveCreditCapByContext = (context: CreditCapResolutionContext) => number | null

export type AcademicBehaviorConfig = {
  totalCredits: number
  freeMoveCodePrefixes: string[]
  freeMoveCodeIncludes: string[]
  semesterCompletionIncludeCodePrefixes: string[]
}

export type OptionalCoursesIdentificationConfig = {
  cleCodePrefixes: string[]
  professionalElectiveCodePrefixes: string[]
  scientificElectiveCodePrefixes: string[]
}

export type ReverseHomologationOption = {
  code: string
  name: string
  credits: number
}

export type ReverseHomologationWildcardRule = {
  promptLabel: string
  options: ReverseHomologationOption[]
}

export type ReverseHomologationBehaviorConfig = {
  wildcardRules: Record<string, ReverseHomologationWildcardRule>
}

export type CurriculumConfig = {
  viewId: string
  storageKey: string
  ruleset: CurriculumRuleset
  reformStatus: CurriculumReformStatus
  creditCapPolicy: CreditCapPolicy
  cbuValidationRule?: CBUValidationRule
  isNewCurriculum: boolean
  isOldCurriculum: boolean
  maxCreditsPerSemester: number
  academicBehavior: AcademicBehaviorConfig
  optionalCoursesIdentification: OptionalCoursesIdentificationConfig
  reverseHomologationBehavior: ReverseHomologationBehaviorConfig
  helpPanel: string | null
  counterpartViewId?: string
}

export type ViewMode = 'Prereqs' | 'Dependents' | 'Both'

export type Indexes = {
  courseMap: Map<string, Course>
  dependentsMap: Map<string, string[]>
}

export type NodeKind = 'selected' | 'prereq' | 'dependent' | 'mixed'

export type CourseStatus = 'completed' | 'unlocked' | 'locked' | 'incomplete-electiva'

export type CourseNodeData = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null // Como se esta contabilizando este curso
  replacedBy?: string // Codigo del curso que reemplaza a este
  homologatedBy?: string // Codigo del curso antiguo que homologo este curso nuevo
}

export type Subgraph = {
  nodes: Array<{ id: string; kind: NodeKind }>
  edges: Array<{ id: string; source: string; target: string }>
  layers: Map<string, number> // Para posicionamiento simple del layout
}
