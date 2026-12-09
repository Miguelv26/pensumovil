'use client'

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
  const isDark = theme === 'dark'
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="text-3xl font-extrabold leading-none text-amber-500">{progressPercent}%</p>
        <div className="text-right">
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {completedCredits} de {totalCredits} créditos
          </p>
          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>De {progressCareerLabel}</p>
        </div>
      </div>
      <div className={`mt-2 h-2 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
        <div className="h-2 rounded-full bg-amber-400 transition-all" style={{ width: `${progressPercent}%` }} />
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
    </div>
  )
}
