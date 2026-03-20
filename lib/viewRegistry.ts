import { getCareerViews } from "@/lib/catalog";
import type { CurriculumRuleset } from "@/lib/types";

export type ViewKind = "coursemap" | "homologations";

export type ResolvedView =
  | {
      kind: "coursemap"
      id: string
      file: string
      ruleset?: CurriculumRuleset
      helpPanelId?: string
      counterpartViewId?: string
      homologationsViewId?: string
      referenceCurriculumViewId?: string
      isReferenceCurriculum?: boolean
    }
  | { kind: "homologations"; file: string };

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
      helpPanelId: 'helpPanelId' in v ? (v.helpPanelId as string | undefined) : undefined,
      counterpartViewId: 'counterpartViewId' in v ? (v.counterpartViewId as string | undefined) : undefined,
      homologationsViewId: 'homologationsViewId' in v ? (v.homologationsViewId as string | undefined) : undefined,
      referenceCurriculumViewId: 'referenceCurriculumViewId' in v ? (v.referenceCurriculumViewId as string | undefined) : undefined,
      isReferenceCurriculum: 'isReferenceCurriculum' in v ? (v.isReferenceCurriculum as boolean | undefined) : undefined,
    };
  }
  if (v.kind === "homologations") return { kind: "homologations", file: v.file };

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
  const homologationsFallback = views
    .filter(v => v.kind === 'homologations')
    .map(v => resolveView(facultyId, careerId, v.id))
    .find(v => v?.kind === 'homologations')
  const rawHomologationsView = (homologationsById?.kind === 'homologations' ? homologationsById : homologationsFallback) ?? null
  const homologationsView = rawHomologationsView?.kind === 'homologations' ? rawHomologationsView : null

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

