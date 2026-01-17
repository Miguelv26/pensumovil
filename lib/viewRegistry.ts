export type ViewKind = "coursemap" | "homologations";

export type ViewDefinition =
  | { kind: "coursemap"; curriculumVersion: "old" | "2025" }
  | { kind: "homologations" };

export function resolveView(viewId: string): ViewDefinition | null {
  // SISTEMAS (por ahora). Luego puedes añadir más ids o hacerlo 100% data-driven con JSON.
  if (viewId === "nuevo") return { kind: "coursemap", curriculumVersion: "2025" };
  if (viewId === "antiguo") return { kind: "coursemap", curriculumVersion: "old" };
  if (viewId === "homologaciones") return { kind: "homologations" };

  return null;
}
