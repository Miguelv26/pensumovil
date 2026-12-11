'use client'

import { DISCLAIMER } from '@/lib/contact'
import type { AreaProgress } from '@/lib/areaProgress'
import type { CourseAccent } from '@/lib/courseAccents'
import type { GeneralEducationProgress } from '@/lib/generaleducationrequirements'
import type { ManualCheckId, ManualRequirement } from '@/lib/manualRequirements'
import AreaProgressSection from './AreaProgressSection'
import GeneralEducationChecklist from './GeneralEducationChecklist'
import type { TransitionChecklistData } from './TransitionChecklistSection'
import IsisInfraTransitionSection, { type IsisInfraTransitionData } from './IsisInfraTransitionSection'

export type ProgressPanelProps = {
  progressPercent: number
  completedCredits: number
  totalCredits: number
  progressCareerLabel: string
  theme: 'dark' | 'light'
  // null si el ruleset no esta registrado en CAREER_GENERAL_EDUCATION_COMPLIANCE.
  generalEducationProgress?: GeneralEducationProgress[] | null
  generalEducationManualItems?: ManualRequirement[]
  onToggleGeneralEducationManualCheck?: (id: ManualCheckId) => void
  onOpenGeneralEducationInfo?: () => void
  generalEducationTransition?: TransitionChecklistData | null
  // Transicion del DISC (pensum antiguo de Sistemas): escenario de infraestructura y caja de ISIS-3302.
  infraTransition?: IsisInfraTransitionData | null
  areaProgress?: AreaProgress[]
  areaAccents?: Record<string, CourseAccent>
}

/** Pestaña "Progreso": avance total, requisitos de grado y avance por área. */
export default function ProgressPanel({
  progressPercent,
  completedCredits,
  totalCredits,
  progressCareerLabel,
  theme,
  generalEducationProgress,
  generalEducationManualItems = [],
  onToggleGeneralEducationManualCheck,
  onOpenGeneralEducationInfo,
  generalEducationTransition,
  infraTransition,
  areaProgress = [],
  areaAccents,
}: Readonly<ProgressPanelProps>) {
  return (
    <div className="m-progreso">
      <p className="m-progreso-num">{completedCredits}</p>
      <p className="m-progreso-sub">de {totalCredits} créditos de {progressCareerLabel}</p>
      <div className="m-progreso-barra" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de la carrera">
        <span style={{ width: `${progressPercent}%` }} />
      </div>
      {infraTransition && <IsisInfraTransitionSection data={infraTransition} theme={theme} />}
      {generalEducationProgress && generalEducationProgress.length > 0 && (
        <GeneralEducationChecklist
          items={generalEducationProgress}
          manualItems={generalEducationManualItems}
          onToggleManualCheck={onToggleGeneralEducationManualCheck}
          onOpenInfo={onOpenGeneralEducationInfo}
          theme={theme}
          transition={generalEducationTransition}
          defaultOpen
        />
      )}
      <AreaProgressSection areas={areaProgress} areaAccents={areaAccents} theme={theme} defaultOpen />
      <p className="m-aviso-legal">{DISCLAIMER}</p>
    </div>
  )
}
