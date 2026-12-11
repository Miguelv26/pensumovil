export type Course = {
  code: string
  name: string
  description?: string // Texto descriptivo del curso para el panel de detalle
  credits: number
  prereq: string[]
  coreq: string[]
  category?: string | string[] // Categoria(s) del curso
  semester?: number | null // Numero de semestre opcional para layout; null significa fuera del pensum principal
  optionalGroup?: string // ID de grupo para cursos mutuamente excluyentes
  isOptional?: boolean // Indica si el curso es opcional
  isHomologable?: boolean // Informativo: el curso tiene equivalencia en otro pensum. NO permite marcarlo sin prerrequisitos (solo si ya quedo homologado)
  countsTowardLoadLimit?: boolean // Forzado explicito para conteo de tope de carga normativa
  cbuArea?: string // Clasificacion de area CBU para color/UI (ej: "Colombia"). Ver tambien generalEducationTag.
  optionalType?: string // Clasificacion opcional explicita (ej: "cle", "electiva-prof", "electiva-cien")
  // Etiqueta canonica, independiente de la carrera/facultad, que identifica que este curso
  // cumple uno de los 7 requisitos de grado transversales (ver lib/generalEducationRequirements.ts).
  // Es la fuente de verdad para la auditoria automatica; cbuArea/category son solo para UI.
  generalEducationTag?: GeneralEducationTag
  // Solo lo asigna la capa de transicion 2026-20 (lib/generalEducationTransition.ts) en pensums
  // antiguos; nunca viene en los datos.
  transitionStatus?: TransitionCourseStatus
  transitionNote?: string
  // Titulo de la nota de transicion en el detalle (por defecto, "Transición 2026-20").
  transitionTitle?: string
  // Curso alternativo que "Marcar semestre completo" no marca (lo elige el estudiante a mano).
  excludeFromSemesterCompletion?: boolean
  // Materias alternativas ("una de las dos"): en los totales por semestre cuenta solo una.
  // Ver lib/alternativeCourses.ts.
  alternativeGroup?: string
}

// planned-new: pendiente, se planea como curso nuevo (CBU de 3 cr, Colombia de 3 cr).
// not-needed: pendiente que ya no hace falta por la transicion (0 creditos, atenuado).
// approved-old / approved-new: CBU aprobado antes de 2026-20 (2 cr) o desde 2026-20 (3 cr).
// added: curso que agrega la transicion (Pensar, Comunicar y Colaborar, CBU extra, CLE adicional).
export type TransitionCourseStatus = 'planned-new' | 'not-needed' | 'approved-old' | 'approved-new' | 'added'

// Vocabulario canonico de los 7 requisitos de grado que aplican a TODO estudiante de
// pregrado en Uniandes (https://registroapps.uniandes.edu.co/RequisitosPregrado/Inicio.php),
// sin importar facultad o carrera. Cualquier dataset de curso que quiera marcar un curso propio
// como cumplimiento de un requisito transversal debe usar una de estas etiquetas.
export type GeneralEducationTag =
  | 'cbu-colombia' // Curso comun obligatorio de Colombia (CBUC en nomenclatura 2026-2, tambien existia antes con el mismo nombre)
  | 'cbu-cultura-artes-humanidades' // CBUH (tambien existia antes con el mismo nombre)
  | 'cbu-ciencia-tecnologia-sociedad' // CBUT: nombre del area vigente DESDE 2026-20
  | 'cbu-pensamiento-cientifico' // Nombre del area que CBUT reemplazo, vigente para pensums ANTES de 2026-20
  | 'cbu-libre' // CBU de libre eleccion (cualquier area)
  | 'espanol-escritura' // Escritura Universitaria I/II o su equivalente Pensar/Comunicar/Colaborar
  | 'constitucion-democracia' // Curso obligatorio de Constitucion y Democracia (exento solo en Derecho)
  | 'idioma-lectura-ingles' // Requisito de lectura en ingles (debe cumplirse antes de 80 creditos)
  | 'idioma-dominio' // Requisito de dominio de una lengua extranjera
  | 'cle' // Curso de libre eleccion (minimo 6 creditos en total)
// NOTA: Formacion Etica (tipo Epsilon), Tipo E, y Prueba de Logro de Espanol NO son cursos de
// malla -- se cumplen con cualquier curso de la oferta semestral marcado como tal, o son un
// tramite administrativo. Por eso NO tienen generalEducationTag ni aparecen como Course en los
// datasets: su contenido informativo vive en lib/electivesInfoRegistry.ts (ver tipoEpsilon /
// pruebaLogroEspanol), y no forman parte de la auditoria automatica en
// lib/generaleducationrequirements.ts (ese modulo audita solo lo verificable desde el pensum).

export type CoursesDataset = {
  courses: Course[]
}

export type CBUIdentificationConfig = {
  codePrefixes?: string[]
  allowLegacyCBUPrefixFallback?: boolean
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
  isNewCurriculum: boolean
  isOldCurriculum: boolean
  maxCreditsPerSemester: number
  academicBehavior: AcademicBehaviorConfig
  optionalCoursesIdentification: OptionalCoursesIdentificationConfig
  reverseHomologationBehavior: ReverseHomologationBehaviorConfig
  helpPanel: string | null
  counterpartViewId?: string
  // Mapa opcional de área (Course.category) -> colores de acento, para el panel de "Áreas" del
  // mapa de cursos. Se define por ruleset en careerRulesetConfigRegistry.ts (campo
  // areaAccents). Si no se define, el ruleset no muestra panel de áreas (salvo ISIS 2025/2026,
  // que conserva el fallback global AREA_ACCENTS por compatibilidad con datos existentes).
  areas?: Record<string, { border: string; bg: string; text: string }>
  // Facultad y carrera del catalogo (data/faculties/index.json), cuando la vista viene de ahi.
  faculty?: string
  career?: string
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