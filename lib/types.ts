export type Course = {
  code: string
  name: string
  credits: number
  prereq: string[]
  coreq: string[]
  tags: string[]
  semester?: number | null // Optional semester number for layout; null means fuera del pensum principal
  optionalGroup?: string // Group ID for mutually exclusive courses
  isOptional?: boolean // Whether this course is optional
  isHomologable?: boolean // Whether the course can be homologated (marked completed sin prerrequisitos)
}

export type CoursesDataset = {
  courses: Course[]
}

export type CurriculumRuleset = 'isis-old' | 'isis-2025' | 'isis-2026-2'

export type CurriculumConfig = {
  viewId: string
  storageKey: string
  ruleset: CurriculumRuleset
  isNewCurriculum: boolean
  isOldCurriculum: boolean
  maxCreditsPerSemester: number
  helpPanel: 'isis-2025' | 'isis-old'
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
