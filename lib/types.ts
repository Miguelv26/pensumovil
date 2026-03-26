export type Course = {
  code: string
  name: string
  description?: string // Detail panel description text for the course
  credits: number
  prereq: string[]
  coreq: string[]
  tags: string[]
  semester?: number | null // Optional semester number for layout; null means fuera del pensum principal
  optionalGroup?: string // Group ID for mutually exclusive courses
  isOptional?: boolean // Whether this course is optional
  isHomologable?: boolean // Whether the course can be homologated (marked completed sin prerrequisitos)
  countsTowardLoadLimit?: boolean // Explicit override for normative load cap counting
  cbuArea?: string // Area CBU classification (e.g., "Pensamiento Científico")
  optionalType?: string // Explicit optional classification (e.g., "cle", "electiva-prof", "electiva-cien")
  category?: string // Generic metadata category for configurable classification
}

export type CoursesDataset = {
  courses: Course[]
}

export type CBUValidationRule = {
  minCourses: number
  minCredits: number
  minAreas: number
  equivalentAreas?: string[][] // Area groups that count as a single area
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

// Keep built-in IntelliSense while allowing new catalog-defined rulesets
// without editing core types.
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
  specialCount?: 'electiva-prof' | 'cle' | null // How this course is being counted
  replacedBy?: string // Code of the course that replaces this one
  homologatedBy?: string // Code of the old course that homologated this new course
}

export type Subgraph = {
  nodes: Array<{ id: string; kind: NodeKind }>
  edges: Array<{ id: string; source: string; target: string }>
  layers: Map<string, number> // for simple layout positioning
}
