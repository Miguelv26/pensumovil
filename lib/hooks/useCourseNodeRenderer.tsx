import { useCallback, type ReactNode } from 'react'
import CourseNode from '@/components/CourseNode'
import CourseListRow from '@/components/course-map/CourseListRow'
import { useTheme } from '@/lib/themeContext'
import type { Course, CourseStatus, CurriculumConfig } from '@/lib/types'
import type { OptionalCourseChoice } from '@/lib/storage'
import type { CourseAccent } from '@/lib/courseAccents'

export type CourseNodeRendererDeps = {
  courseStatuses: Map<string, CourseStatus>
  resolveChoiceForCourse: (course: Course) => OptionalCourseChoice | undefined
  replacedByMap: Map<string, string>
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined
  selectedPrereqSet: Set<string>
  selectedDependentSet: Set<string>
  selectedCoreqSet: Set<string>
  getCourseAccent: (code: string) => CourseAccent
  isPairableProfessionalElective: (course: Course) => boolean
  isOldCurriculum: boolean
  completedCourses: Set<string>
  inverseHomologations: Map<string, string>
  isScientificElectiveCode: (code: string) => boolean
  isEngineeringElectiveCode: (code: string) => boolean
  homologations: Map<string, string>
  scienceElectiveNameByCode: Map<string, string>
  engineeringElectiveNameByCode: Map<string, string>
  selectedCourseCode: string | null
  infoPanelCollapsed: boolean
  curriculumConfig?: CurriculumConfig
  isDragEnabled: boolean
  isDraggable: (course: Course) => boolean
  handleUnifiedGroupToggle: (courseCodes: string[]) => void
  setSelectedCourseCode: (code: string | null) => void
  setInfoPanelCollapsed: (value: boolean | ((prev: boolean) => boolean)) => void
  handleCourseCardClick: (course: Course) => void
  isGroupableCLE: (course: Course) => boolean
  hasArea: (course: Course) => boolean
  // En modo "Editar pensum" el clic selecciona el curso para editarlo en vez de marcarlo.
  isEditing?: boolean
  // Materia de "una de las dos" cuya pareja ya esta aprobada -> codigo de la aprobada.
  alternativeTakenBy?: Map<string, string>
}

type CourseViewModel = {
  status: CourseStatus
  specialCount: 'electiva-prof' | 'cle' | null
  creditDisplay?: string
  replacedBy?: string
  homologatedBy?: string
  scienceHomologatedBy?: string
  dependencyKind: 'prereq' | 'dependent' | 'coreq' | null
  dependencyAccent?: string
  areaAccent?: string
  isDimmed: boolean
  isPairSelected: boolean
  isPairDetailVisible: boolean
  selectTargetCode: string
  hasUnifiedGroup: boolean
  hideInlineMetaBadges: boolean
  alternativeTakenBy?: string
}

/**
 * Encapsula la logica de renderizado de tarjetas de curso dentro de una columna de
 * semestre: estado visual (locked/unlocked/completado), homologaciones, agrupacion de
 * CLE de 1 credito, emparejamiento de electivas profesionales de 2+2, y resaltado de
 * dependencias seleccionadas.
 *
 * Extraido de components/CourseMap.tsx, donde vivia como un closure de ~270 lineas
 * definido dentro del .map() de semestres (se recreaba en cada render, por cada
 * semestre). Ahora se llama una sola vez por render de CourseMap, y renderSemesterCourses
 * se invoca por semestre con la lista de cursos ya filtrada de ese semestre.
 *
 * El calculo de estado/badges (buildViewModel) es compartido entre la tarjeta de
 * escritorio (CourseNode, via renderSemesterCourses) y la fila de lista movil
 * (CourseListRow, via renderSemesterCourseRows) para no duplicar la logica de
 * homologaciones/agrupacion entre ambas presentaciones.
 */
export function useCourseNodeRenderer(deps: CourseNodeRendererDeps) {
  const { theme } = useTheme()

  const buildViewModel = useCallback((
    course: Course,
    pairPrimaryCode?: string,
    pairPeer?: Course,
    unifiedGroupCodes?: string[]
  ): CourseViewModel => {
    const status = deps.courseStatuses.get(course.code) ?? 'locked'
    const choice = deps.resolveChoiceForCourse(course)
    const pairChoice = pairPeer ? deps.resolveChoiceForCourse(pairPeer) : undefined
    const effectiveChoice = choice?.countAs !== 'regular'
      ? choice
      : (pairChoice?.countAs !== 'regular' ? pairChoice : choice ?? pairChoice)
    const specialCount = effectiveChoice && effectiveChoice.countAs !== 'regular' ? effectiveChoice.countAs : null

    const replacedByCode = deps.replacedByMap.get(course.code)
    const pairReplacedByCode = pairPeer ? deps.replacedByMap.get(pairPeer.code) : undefined
    const replacedBy = deps.resolveCourseDisplayNameByCode(replacedByCode ?? pairReplacedByCode)
    const dependencyKind = deps.selectedPrereqSet.has(course.code)
      ? 'prereq'
      : deps.selectedDependentSet.has(course.code)
        ? 'dependent'
        : (deps.selectedCoreqSet.has(course.code) ? 'coreq' : null)
    // El prerrequisito y la materia que se desbloquea usan cada uno un color fijo (no el color
    // de area) para que toda la ruta, sin importar cuantas areas curriculares cruce, se lea como
    // un solo concepto visual — distinto segun la direccion (--path-ring vs --path-ring-dependent).
    // El correquisito directo mantiene el color de area como antes (fuera de alcance del pedido).
    const dependencyAccent = dependencyKind === 'prereq'
      ? 'var(--path-ring)'
      : dependencyKind === 'dependent'
        ? 'var(--path-ring-dependent)'
        : dependencyKind === 'coreq'
          ? deps.getCourseAccent(course.code).border
          : undefined
    const hasArea = deps.hasArea(course)
    const areaAccent = hasArea ? deps.getCourseAccent(course.code).border : undefined
    // Con una ruta de prerrequisitos activa, todo lo que NO es parte de ella (ni la seleccionada
    // ni sus ancestros/correquisitos) se difumina — asi la ruta resalta como un todo y las lineas
    // que la conectan pueden cruzar tarjetas ajenas sin competir por atencion con su contenido.
    const hasActivePath = !deps.infoPanelCollapsed && !!deps.selectedCourseCode
    const isPartOfPath = dependencyKind !== null || course.code === deps.selectedCourseCode
    const isDimmed = hasActivePath && !isPartOfPath
    // Una materia que llena el par de electivas 2+2 cuenta sus creditos (3 de 4), no los 2 de una casilla.
    const creditDisplay = deps.isPairableProfessionalElective(course)
      ? '2'
      : (choice?.countAs === 'electiva-prof' && choice.alsoReplaces?.length ? `${Math.min(course.credits || 0, 4)}` : undefined)
    let homologatedBy: string | undefined
    let scienceHomologatedBy: string | undefined
    let engineeringHomologatedBy: string | undefined
    let pairHomologatedBy: string | undefined
    let pairScienceHomologatedBy: string | undefined
    let pairEngineeringHomologatedBy: string | undefined

    if (deps.isOldCurriculum && deps.completedCourses.has(course.code)) {
      const newCourseCode = deps.inverseHomologations.get(course.code)
      if (newCourseCode) homologatedBy = deps.resolveCourseDisplayNameByCode(newCourseCode)
    }

    if (pairPeer && deps.isOldCurriculum && deps.completedCourses.has(pairPeer.code)) {
      const pairNewCourseCode = deps.inverseHomologations.get(pairPeer.code)
      if (pairNewCourseCode) pairHomologatedBy = deps.resolveCourseDisplayNameByCode(pairNewCourseCode)
    }

    if (deps.isScientificElectiveCode(course.code)) {
      const selectedScienceCode = deps.homologations.get(course.code)
      if (selectedScienceCode) {
        const scienceName = deps.scienceElectiveNameByCode.get(selectedScienceCode)
        scienceHomologatedBy = scienceName ?? selectedScienceCode
      }
    } else if (deps.isEngineeringElectiveCode(course.code)) {
      const selectedEngineeringCode = deps.homologations.get(course.code)
      if (selectedEngineeringCode) {
        const engineeringName = deps.engineeringElectiveNameByCode.get(selectedEngineeringCode)
        engineeringHomologatedBy = engineeringName ?? selectedEngineeringCode
      }
    }

    if (pairPeer) {
      if (deps.isScientificElectiveCode(pairPeer.code)) {
        const pairSelectedScienceCode = deps.homologations.get(pairPeer.code)
        if (pairSelectedScienceCode) {
          const pairScienceName = deps.scienceElectiveNameByCode.get(pairSelectedScienceCode)
          pairScienceHomologatedBy = pairScienceName ?? pairSelectedScienceCode
        }
      } else if (deps.isEngineeringElectiveCode(pairPeer.code)) {
        const pairSelectedEngineeringCode = deps.homologations.get(pairPeer.code)
        if (pairSelectedEngineeringCode) {
          const pairEngineeringName = deps.engineeringElectiveNameByCode.get(pairSelectedEngineeringCode)
          pairEngineeringHomologatedBy = pairEngineeringName ?? pairSelectedEngineeringCode
        }
      }
    }

    const unifiedHomologatedBy = homologatedBy ?? pairHomologatedBy
    const unifiedScienceHomologatedBy = scienceHomologatedBy ?? engineeringHomologatedBy ?? pairScienceHomologatedBy ?? pairEngineeringHomologatedBy
    const hasUnifiedGroup = Array.isArray(unifiedGroupCodes) && unifiedGroupCodes.length > 1
    const hideInlineMetaBadges = Boolean((pairPrimaryCode && pairPeer) || hasUnifiedGroup)

    const isPairSelected = hasUnifiedGroup
      ? unifiedGroupCodes!.includes(deps.selectedCourseCode ?? '')
      : pairPrimaryCode
        ? (deps.selectedCourseCode === pairPrimaryCode || deps.selectedCourseCode === course.code || (pairPeer ? deps.selectedCourseCode === pairPeer.code : false))
        : (deps.selectedCourseCode === course.code)

    const isPairDetailVisible = hasUnifiedGroup
      ? isPairSelected && !deps.infoPanelCollapsed
      : pairPrimaryCode
        ? isPairSelected && !deps.infoPanelCollapsed
        : (!deps.infoPanelCollapsed && deps.selectedCourseCode === course.code)

    const selectTargetCode = hasUnifiedGroup
      ? (deps.selectedCourseCode && unifiedGroupCodes!.includes(deps.selectedCourseCode) ? deps.selectedCourseCode : unifiedGroupCodes![0])
      : (pairPrimaryCode ?? course.code)

    return {
      status,
      specialCount,
      creditDisplay,
      replacedBy: hideInlineMetaBadges ? undefined : replacedBy,
      homologatedBy: hideInlineMetaBadges ? undefined : unifiedHomologatedBy,
      scienceHomologatedBy: hideInlineMetaBadges ? undefined : unifiedScienceHomologatedBy,
      dependencyKind,
      dependencyAccent,
      areaAccent,
      isDimmed,
      isPairSelected,
      isPairDetailVisible,
      selectTargetCode,
      hasUnifiedGroup,
      hideInlineMetaBadges,
      alternativeTakenBy: deps.alternativeTakenBy?.get(course.code),
    }
  }, [deps])

  const handleCardClick = useCallback((
    course: Course,
    pairPrimaryCode: string | undefined,
    pairPeer: Course | undefined,
    unifiedGroupCodes: string[] | undefined,
    selectTargetCode: string,
    hasUnifiedGroup: boolean
  ) => {
    if (deps.isEditing) {
      deps.setSelectedCourseCode(course.code)
      deps.setInfoPanelCollapsed(false)
      return
    }
    if (hasUnifiedGroup) {
      deps.handleUnifiedGroupToggle(unifiedGroupCodes!)
      deps.setSelectedCourseCode(selectTargetCode)
      deps.setInfoPanelCollapsed(true)
      return
    }
    if (pairPrimaryCode) {
      const pairCodes = pairPeer?.code
        ? [course.code, pairPeer.code]
        : [pairPrimaryCode, course.code]
      deps.handleUnifiedGroupToggle(pairCodes)
      deps.setSelectedCourseCode(selectTargetCode)
      deps.setInfoPanelCollapsed(true)
      return
    }
    deps.setSelectedCourseCode(selectTargetCode)
    deps.handleCourseCardClick(course)
  }, [deps])

  const handleDetailClickFor = useCallback((selectTargetCode: string) => {
    const isSameCourse = deps.selectedCourseCode === selectTargetCode
    deps.setSelectedCourseCode(selectTargetCode)
    deps.setInfoPanelCollapsed(isSameCourse ? !deps.infoPanelCollapsed : false)
  }, [deps])

  const renderCourseNode = useCallback((
    course: Course,
    compact = false,
    pairPrimaryCode?: string,
    pairPeer?: Course,
    unifiedGroupCodes?: string[],
    compactVariant: 'default' | 'slightly-larger' = 'default'
  ): ReactNode => {
    const vm = buildViewModel(course, pairPrimaryCode, pairPeer, unifiedGroupCodes)

    return (
      <CourseNode
        key={course.code}
        course={course}
        status={vm.status}
        specialCount={vm.specialCount}
        creditDisplay={vm.creditDisplay}
        compact={compact}
        compactVariant={compactVariant}
        replacedBy={vm.replacedBy}
        homologatedBy={vm.homologatedBy}
        scienceHomologatedBy={vm.scienceHomologatedBy}
        curriculumConfig={deps.curriculumConfig}
        draggable={deps.isDragEnabled && deps.isDraggable(course)}
        isSelected={vm.isPairSelected}
        detailVisible={vm.isPairDetailVisible}
        infoPanelOpen={!deps.infoPanelCollapsed}
        dependencyKind={vm.dependencyKind}
        dependencyAccent={vm.dependencyAccent}
        areaAccent={vm.areaAccent}
        isDimmed={vm.isDimmed}
        theme={theme}
        alternativeTakenBy={vm.alternativeTakenBy}
        onClick={() => handleCardClick(course, pairPrimaryCode, pairPeer, unifiedGroupCodes, vm.selectTargetCode, vm.hasUnifiedGroup)}
        onDetailClick={() => handleDetailClickFor(vm.selectTargetCode)}
      />
    )
  }, [deps, theme, buildViewModel, handleCardClick, handleDetailClickFor])

  const renderCourseRow = useCallback((
    course: Course,
    pairPrimaryCode?: string,
    pairPeer?: Course,
    unifiedGroupCodes?: string[]
  ): ReactNode => {
    const vm = buildViewModel(course, pairPrimaryCode, pairPeer, unifiedGroupCodes)

    return (
      <CourseListRow
        key={course.code}
        course={course}
        status={vm.status}
        specialCount={vm.specialCount}
        creditDisplay={vm.creditDisplay}
        replacedBy={vm.replacedBy}
        homologatedBy={vm.homologatedBy}
        scienceHomologatedBy={vm.scienceHomologatedBy}
        isSelected={vm.isPairSelected}
        detailVisible={vm.isPairDetailVisible}
        dependencyKind={vm.dependencyKind}
        dependencyAccent={vm.dependencyAccent}
        areaAccent={vm.areaAccent}
        isDimmed={vm.isDimmed}
        theme={theme}
        alternativeTakenBy={vm.alternativeTakenBy}
        onClick={() => handleCardClick(course, pairPrimaryCode, pairPeer, unifiedGroupCodes, vm.selectTargetCode, vm.hasUnifiedGroup)}
        onDetailClick={() => handleDetailClickFor(vm.selectTargetCode)}
      />
    )
  }, [buildViewModel, theme, handleCardClick, handleDetailClickFor])

  const renderSemesterCourses = useCallback((semesterCourses: Course[]): ReactNode[] => {
    const rendered: ReactNode[] = []
    for (let index = 0; index < semesterCourses.length; index += 1) {
      const current = semesterCourses[index]
      const next = semesterCourses[index + 1]

      if (deps.isGroupableCLE(current)) {
        const cleGroup: Course[] = [current]
        let cursor = index + 1
        while (cursor < semesterCourses.length && cleGroup.length < 4 && deps.isGroupableCLE(semesterCourses[cursor])) {
          cleGroup.push(semesterCourses[cursor])
          cursor += 1
        }

        if (cleGroup.length > 1) {
          const cleGroupCodes = cleGroup.map(course => course.code)
          const isGroupSelected = cleGroupCodes.includes(deps.selectedCourseCode ?? '')
          const detailTargetCode = isGroupSelected && deps.selectedCourseCode
            ? deps.selectedCourseCode
            : cleGroupCodes[0]

          rendered.push(
            <div
              key={`cle-group-${cleGroupCodes.join('-')}`}
              className="m-grupo"
              onClick={(event) => {
                if (event.target !== event.currentTarget) return
                deps.handleUnifiedGroupToggle(cleGroupCodes)
                deps.setSelectedCourseCode(detailTargetCode)
                deps.setInfoPanelCollapsed(true)
              }}
            >
              <div className="space-y-0.5">
                {cleGroup.map(groupCourse => renderCourseNode(groupCourse, true, undefined, undefined, cleGroupCodes))}
              </div>
              <div className="mt-0.5 flex justify-end">
                <GroupDetailButton
                  active={isGroupSelected && !deps.infoPanelCollapsed}
                  label="CLE agrupadas"
                  theme={theme}
                  onClick={() => {
                    deps.setSelectedCourseCode(detailTargetCode)
                    deps.setInfoPanelCollapsed(isGroupSelected ? !deps.infoPanelCollapsed : false)
                  }}
                />
              </div>
            </div>
          )

          index += cleGroup.length - 1
          continue
        }
      }

      if (next && deps.isPairableProfessionalElective(current) && deps.isPairableProfessionalElective(next)) {
        const isPairSelected = deps.selectedCourseCode === current.code || deps.selectedCourseCode === next.code
        const detailTargetCode = deps.selectedCourseCode === next.code ? next.code : current.code
        const pairReplacedByCode = deps.replacedByMap.get(current.code) ?? deps.replacedByMap.get(next.code)
        const pairReplacedBy = deps.resolveCourseDisplayNameByCode(pairReplacedByCode)
        const pairTotalCredits = (current.credits ?? 0) + (next.credits ?? 0)
        const pairCountedCredits = 3
        rendered.push(
          <div
            key={`ep-pair-${current.code}-${next.code}`}
            className="m-grupo"
            onClick={(event) => {
              if (event.target !== event.currentTarget) return
              deps.handleUnifiedGroupToggle([current.code, next.code])
              deps.setSelectedCourseCode(detailTargetCode)
              deps.setInfoPanelCollapsed(true)
            }}
          >
            <div className="space-y-0.5">
              {renderCourseNode(current, true, current.code, next, undefined, 'slightly-larger')}
              {renderCourseNode(next, true, current.code, current, undefined, 'slightly-larger')}
            </div>
            {pairReplacedBy && (
              <p className="m-grupo-nota" title={`Reemplazado por ${pairReplacedBy}`}>
                Reemplazadas por {pairReplacedBy} ({pairCountedCredits} de {pairTotalCredits} cr)
              </p>
            )}
            <div className="mt-0.5 flex justify-end">
              <GroupDetailButton
                active={isPairSelected && !deps.infoPanelCollapsed}
                label="electivas profesionales"
                theme={theme}
                onClick={() => {
                  deps.setSelectedCourseCode(detailTargetCode)
                  deps.setInfoPanelCollapsed(isPairSelected ? !deps.infoPanelCollapsed : false)
                }}
              />
            </div>
          </div>
        )
        index += 1
        continue
      }

      rendered.push(renderCourseNode(current))
    }

    return rendered
  }, [deps, theme, renderCourseNode])

  const renderSemesterCourseRows = useCallback((semesterCourses: Course[]): ReactNode[] => {
    const rendered: ReactNode[] = []
    for (let index = 0; index < semesterCourses.length; index += 1) {
      const current = semesterCourses[index]
      const next = semesterCourses[index + 1]

      if (deps.isGroupableCLE(current)) {
        const cleGroup: Course[] = [current]
        let cursor = index + 1
        while (cursor < semesterCourses.length && cleGroup.length < 4 && deps.isGroupableCLE(semesterCourses[cursor])) {
          cleGroup.push(semesterCourses[cursor])
          cursor += 1
        }

        if (cleGroup.length > 1) {
          const cleGroupCodes = cleGroup.map(course => course.code)
          rendered.push(
            <div
              key={`cle-row-group-${cleGroupCodes.join('-')}`}
              className="m-grupo space-y-1"
            >
              {cleGroup.map(groupCourse => renderCourseRow(groupCourse, undefined, undefined, cleGroupCodes))}
            </div>
          )

          index += cleGroup.length - 1
          continue
        }
      }

      if (next && deps.isPairableProfessionalElective(current) && deps.isPairableProfessionalElective(next)) {
        rendered.push(
          <div
            key={`ep-row-pair-${current.code}-${next.code}`}
            className="m-grupo space-y-1"
          >
            {renderCourseRow(current, current.code, next)}
            {renderCourseRow(next, current.code, current)}
          </div>
        )
        index += 1
        continue
      }

      rendered.push(renderCourseRow(current))
    }

    return rendered
  }, [deps, renderCourseRow])

  return { renderSemesterCourses, renderSemesterCourseRows }
}

/** Boton pequeño (i) para ver u ocultar el detalle de un grupo de tarjetas (CLE, electivas en pareja). */
function GroupDetailButton({ active, label, onClick }: { active: boolean; label: string; theme: 'light' | 'dark'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => { event.stopPropagation(); onClick() }}
      aria-pressed={active}
      aria-label={active ? `Ocultar detalle de ${label}` : `Ver detalle de ${label}`}
      title={active ? `Ocultar detalle de ${label}` : `Ver detalle de ${label}`}
      className="m-grupo-detalle"
    >
      Ver detalle
    </button>
  )
}
