import { getCareerViews } from "@/lib/catalog";

export type ViewKind = "coursemap" | "homologations";

export type ResolvedView =
  | { kind: "coursemap"; file: string }
  | { kind: "homologations"; file: string };

export function resolveView(facultyId: string, careerId: string, viewId: string): ResolvedView | null {
  const views = getCareerViews(facultyId, careerId);
  const v = views.find(x => x.id === viewId) as any;
  if (!v) return null;

  if (v.kind === "coursemap") return { kind: "coursemap", file: v.file };
  if (v.kind === "homologations") return { kind: "homologations", file: v.file };

  return null;
}

