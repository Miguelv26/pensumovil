import { getCareerViews } from "@/lib/catalog";
import type { CurriculumRuleset } from "@/lib/types";

export type ViewKind = "coursemap" | "homologations";

export type ResolvedView =
  | {
      kind: "coursemap"
      id: string
      file: string
      ruleset?: CurriculumRuleset
      helpPanelId?: string | null
      counterpartViewId?: string
      homologationsViewId?: string
      referenceCurriculumViewId?: string
      isReferenceCurriculum?: boolean
    }
  | {
      kind: "homologations"
      id: string
      file: string
      ruleset: CurriculumRuleset
      referenceCurriculumViewId: string
    };

type ResolvedCoursemapWithRuleset = Extract<ResolvedView, { kind: 'coursemap' }> & {
  ruleset: CurriculumRuleset
}

function resolveHomologationsReferenceCoursemap(
  views: ReturnType<typeof getCareerViews>,
  homologationsViewId: string,
  explicitReferenceCurriculumViewId?: string
): ResolvedCoursemapWithRuleset {
  if (explicitReferenceCurriculumViewId) {
    const explicitReference = views.find(v => v.id === explicitReferenceCurriculumViewId)
    if (!explicitReference || explicitReference.kind !== 'coursemap') {
      throw new Error(
        `Invalid referenceCurriculumViewId for homologations view "${homologationsViewId}": ` +
          `"${explicitReferenceCurriculumViewId}" is not a coursemap view.`
      )
    }

    const explicitRuleset = 'ruleset' in explicitReference
      ? (explicitReference.ruleset as CurriculumRuleset | undefined)
      : undefined
    if (!explicitRuleset) {
      throw new Error(
        `Missing ruleset in explicit reference coursemap "${explicitReferenceCurriculumViewId}" ` +
          `for homologations view "${homologationsViewId}".`
      )
    }

    return {
      kind: 'coursemap',
      id: explicitReference.id,
      file: explicitReference.file,
      ruleset: explicitRuleset,
      helpPanelId: 'helpPanelId' in explicitReference ? (explicitReference.helpPanelId as string | null | undefined) : undefined,
      counterpartViewId: 'counterpartViewId' in explicitReference ? (explicitReference.counterpartViewId as string | undefined) : undefined,
      homologationsViewId: 'homologationsViewId' in explicitReference ? (explicitReference.homologationsViewId as string | undefined) : undefined,
      referenceCurriculumViewId: 'referenceCurriculumViewId' in explicitReference ? (explicitReference.referenceCurriculumViewId as string | undefined) : undefined,
      isReferenceCurriculum: 'isReferenceCurriculum' in explicitReference ? (explicitReference.isReferenceCurriculum as boolean | undefined) : undefined,
    }
  }

  const linkedReference = views.find(
    v =>
      v.kind === 'coursemap' &&
      'homologationsViewId' in v &&
      v.homologationsViewId === homologationsViewId &&
      'isReferenceCurriculum' in v &&
      v.isReferenceCurriculum === true
  )

  if (!linkedReference || linkedReference.kind !== 'coursemap') {
    throw new Error(
      `Missing homologations reference metadata for view "${homologationsViewId}". ` +
        `Define "referenceCurriculumViewId" on the homologations view, ` +
        `or mark one linked coursemap with "isReferenceCurriculum: true".`
    )
  }

  const linkedRuleset = 'ruleset' in linkedReference
    ? (linkedReference.ruleset as CurriculumRuleset | undefined)
    : undefined
  if (!linkedRuleset) {
    throw new Error(
      `Missing ruleset in linked reference coursemap "${linkedReference.id}" ` +
        `for homologations view "${homologationsViewId}".`
    )
  }

  return {
    kind: 'coursemap',
    id: linkedReference.id,
    file: linkedReference.file,
    ruleset: linkedRuleset,
    helpPanelId: 'helpPanelId' in linkedReference ? (linkedReference.helpPanelId as string | null | undefined) : undefined,
    counterpartViewId: 'counterpartViewId' in linkedReference ? (linkedReference.counterpartViewId as string | undefined) : undefined,
    homologationsViewId: 'homologationsViewId' in linkedReference ? (linkedReference.homologationsViewId as string | undefined) : undefined,
    referenceCurriculumViewId: 'referenceCurriculumViewId' in linkedReference ? (linkedReference.referenceCurriculumViewId as string | undefined) : undefined,
    isReferenceCurriculum: 'isReferenceCurriculum' in linkedReference ? (linkedReference.isReferenceCurriculum as boolean | undefined) : undefined,
  }
}

export type ResolvedCoursemapRelations = {
  homologationsView: Extract<ResolvedView, { kind: 'homologations' }> | null
  referenceCurriculumView: Extract<ResolvedView, { kind: 'coursemap' }> | null
}

export function resolveView(facultyId: string, careerId: string, viewId: string): ResolvedView | null {
  const views = getCareerViews(facultyId, careerId);
  const v = views.find(x => x.id === viewId);
  if (!v) return null;

  if (v.kind === "coursemap") {
    return {
      kind: "coursemap",
      id: v.id,
      file: v.file,
      ruleset: 'ruleset' in v ? (v.ruleset as CurriculumRuleset | undefined) : undefined,
      helpPanelId: 'helpPanelId' in v ? (v.helpPanelId as string | null | undefined) : undefined,
      counterpartViewId: 'counterpartViewId' in v ? (v.counterpartViewId as string | undefined) : undefined,
      homologationsViewId: 'homologationsViewId' in v ? (v.homologationsViewId as string | undefined) : undefined,
      referenceCurriculumViewId: 'referenceCurriculumViewId' in v ? (v.referenceCurriculumViewId as string | undefined) : undefined,
      isReferenceCurriculum: 'isReferenceCurriculum' in v ? (v.isReferenceCurriculum as boolean | undefined) : undefined,
    };
  }
  if (v.kind === "homologations") {
    const explicitReferenceCurriculumViewId = 'referenceCurriculumViewId' in v
      ? (v.referenceCurriculumViewId as string | undefined)
      : undefined
    const referenceCoursemap = resolveHomologationsReferenceCoursemap(views, v.id, explicitReferenceCurriculumViewId)

    return {
      kind: 'homologations',
      id: v.id,
      file: v.file,
      ruleset: referenceCoursemap.ruleset,
      referenceCurriculumViewId: referenceCoursemap.id,
    }
  }

  return null;
}

export function resolveCoursemapRelations(facultyId: string, careerId: string, viewId: string): ResolvedCoursemapRelations {
  const current = resolveView(facultyId, careerId, viewId)

  if (!current || current.kind !== 'coursemap') {
    return {
      homologationsView: null,
      referenceCurriculumView: null,
    }
  }

  const views = getCareerViews(facultyId, careerId)

  const homologationsById = current.homologationsViewId
    ? resolveView(facultyId, careerId, current.homologationsViewId)
    : null
  const homologationsView = homologationsById?.kind === 'homologations' ? homologationsById : null

  const referenceById = current.referenceCurriculumViewId
    ? resolveView(facultyId, careerId, current.referenceCurriculumViewId)
    : null
  const referenceFallback = views
    .filter(v => v.kind === 'coursemap')
    .map(v => resolveView(facultyId, careerId, v.id))
    .find(v => v?.kind === 'coursemap' && v.isReferenceCurriculum)
  const rawReferenceCurriculumView = (referenceById?.kind === 'coursemap' ? referenceById : referenceFallback) ?? null
  const referenceCurriculumView = rawReferenceCurriculumView?.kind === 'coursemap' ? rawReferenceCurriculumView : null

  return {
    homologationsView,
    referenceCurriculumView,
  }
}

