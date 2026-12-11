import CareerVersions, { type VersionGroup } from "@/components/malla/CareerVersions";
import { getAllCareerRoutes, getCareer, getFaculty, type CareerView } from "@/lib/catalog";
import { careerShortName } from "@/lib/catalogDisplay";
import { getCoursesDataset } from "@/lib/curriculum";
import { createCurriculumConfig, getCurriculumTotalCredits } from "@/lib/curriculumConfig";
import type { PensumEntry } from "@/lib/entryPreference";
import { getGeneralEducationComplianceOptions } from "@/lib/generaleducationrequirements";
import { resolveProgressStorageKey } from "@/lib/progressStorage";

export function generateStaticParams() {
  return getAllCareerRoutes();
}

const isLegacy = (view: CareerView) => /antigu|old|legacy/i.test(`${view.id} ${view.label}`);
const isHomologations = (view: CareerView) => view.kind !== "coursemap" || /homolog/i.test(`${view.id} ${view.label}`);

/** Con que matematicas se ingresa a una vista: del catalogo o, si no lo dice, de su nombre. */
function entryOf(view: CareerView): PensumEntry | null {
  if ("entry" in view && (view.entry === "calculo" || view.entry === "precalculo")) return view.entry;
  if (/ingreso con prec[aá]lculo/i.test(view.label)) return "precalculo";
  if (/ingreso con (c[aá]lculo|diferencial)/i.test(view.label)) return "calculo";
  return null;
}

const withoutEntry = (label: string) => label.replace(/\s*\(Ingreso con [^)]*\)/i, "").trim();

/** Periodo de ingreso de una vista: "Antes de 2025-2", "Desde 2026-2"... o vacio si no tiene. */
function periodTag(view: CareerView): string {
  const label = withoutEntry(view.label);
  const period = label.match(/20\d{2}(?:-\d{1,2})?/)?.[0];
  if (!period) return "";
  if (/antes de/i.test(label)) return `Antes de ${period}`;
  return `Desde ${period}`;
}

/** Nombre de la version sin repetir lo que ya dice la cinta. */
function versionTitle(view: CareerView): string {
  return withoutEntry(view.label)
    .replace(/\s*\((?:antes de\s*)?20\d{2}(?:-\d{1,2})?\)/i, "")
    .replace(/\s+en adelante$/i, "")
    .replace(/^Pensum desde\s+/i, "Pensum ")
    .trim();
}

const VERSION_NOUNS: Record<string, string> = { musica: "Énfasis", "lenguas-y-cultura": "Opción", economia: "Alternativa" };
const QUESTIONS: Record<string, string> = {
  musica: "¿Cuál es tu énfasis?",
  "lenguas-y-cultura": "¿Qué opción estudias?",
  economia: "¿Qué alternativa sigues?",
};

export default async function CareerMenuPage({
  params,
}: Readonly<{
  params: Promise<{ faculty: string; career: string }>;
}>) {
  const { faculty, career: careerId } = await params;

  const career = getCareer(faculty, careerId);
  const facultyInfo = getFaculty(faculty);

  if (!career || !facultyInfo) {
    return <div className="p-6">Carrera no encontrada.</div>;
  }

  const pensumViews = career.views.filter(view => !isHomologations(view));
  const homologationsView = career.views.find(isHomologations);
  const usesNewGeneralEducation = (view: CareerView) =>
    getGeneralEducationComplianceOptions((view as { ruleset?: string }).ruleset)?.cbuModel === "new-2026-2";
  const careerHasReform = pensumViews.some(usesNewGeneralEducation);

  const statsOf = (view: CareerView) => {
    const courses = getCoursesDataset(faculty, careerId, view.file).courses;
    const config = createCurriculumConfig({
      viewId: view.id,
      storageKey: resolveProgressStorageKey(faculty, careerId, view.id),
      ruleset: (view as { ruleset?: string }).ruleset,
      helpPanelId: (view as { helpPanelId?: string }).helpPanelId,
      counterpartViewId: (view as { counterpartViewId?: string }).counterpartViewId,
      faculty,
      career: careerId,
    });
    const semesters = courses.reduce((max, course) => (typeof course.semester === "number" && course.semester > max ? course.semester : max), 0);
    return { credits: getCurriculumTotalCredits(courses, config), semesters };
  };

  const describe = (view: CareerView, tag: string): string => {
    if (isLegacy(view)) {
      return career.id === "isis"
        ? "Con las reglas de transición del DISC para cursar materias nuevas."
        : `El plan anterior, para quienes entraron ${tag ? tag.toLowerCase() : "antes de la reforma"}.`;
    }
    if (usesNewGeneralEducation(view)) return "Con la reforma de educación general: Pensar, Comunicar y Colaborar, y los CBU nuevos.";
    if (careerHasReform) return "Con los CBU de antes de la reforma de educación general.";
    return "";
  };

  // Las versiones de ingreso (Calculo o Precalculo) de un mismo pensum van en una sola tarjeta.
  const groupKeyOf = (view: CareerView) =>
    ("variantGroup" in view ? (view.variantGroup as string | undefined) : undefined)
    ?? (entryOf(view) ? withoutEntry(view.label) : view.id);

  const groups: VersionGroup[] = [];
  for (const view of pensumViews) {
    const key = groupKeyOf(view);
    let group = groups.find(candidate => candidate.key === key);
    if (!group) {
      const tag = periodTag(view) || VERSION_NOUNS[career.id] || "Pensum";
      group = { key, tag, title: versionTitle(view), description: describe(view, periodTag(view)), legacy: isLegacy(view), variants: [] };
      groups.push(group);
    }
    const stats = statsOf(view);
    group.variants.push({
      entry: entryOf(view),
      href: `/${faculty}/${careerId}/${view.id}`,
      storageKey: resolveProgressStorageKey(faculty, careerId, view.id),
      credits: stats.credits,
      semesters: stats.semesters,
    });
  }

  // Lo mas reciente primero; los pensums antiguos al final.
  const startOf = (group: VersionGroup) => {
    const match = group.tag.match(/(20\d{2})(?:-(\d{1,2}))?/);
    return match ? Number(match[1]) * 100 + Number(match[2] ?? 0) : 0;
  };
  const hasPeriods = groups.some(group => startOf(group) > 0);
  if (hasPeriods) groups.sort((a, b) => Number(a.legacy) - Number(b.legacy) || startOf(b) - startOf(a));

  // "Desde 2025-2" no es cierto si despues salio otro pensum: queda "Entre 2025-2 y 2026-1".
  // Solo cuando ambos periodos dicen el semestre; con el año solo no se sabe donde termina.
  const previousPeriod = (period: string) => {
    const [year, term] = period.split("-").map(Number);
    const long = term >= 10;
    return term === (long ? 20 : 2) ? `${year}-${long ? 10 : 1}` : `${year - 1}-${long ? 20 : 2}`;
  };
  const starts = new Map(groups.map(group => [group, group.tag.startsWith("Desde ") ? group.tag.slice(6) : ""]));
  const current = groups.filter(group => !group.legacy && starts.get(group));
  current.forEach((group, index) => {
    const newer = current[index - 1];
    const from = starts.get(group)!, until = newer ? starts.get(newer)! : "";
    if (from.includes("-") && until.includes("-")) group.tag = `Entre ${from} y ${previousPeriod(until)}`;
  });

  // Si todas las versiones comparten la misma descripcion (los enfasis de Musica), se dice una vez.
  const sharedDescription = groups.length > 1 && groups.every(group => group.description === groups[0].description)
    ? groups[0].description
    : "";
  if (sharedDescription) groups.forEach(group => { group.description = ""; });

  return (
    <CareerVersions
      facultyId={faculty}
      facultyName={facultyInfo.name}
      careerName={careerShortName(career)}
      question={QUESTIONS[career.id] ?? (hasPeriods ? "¿Cuándo entraste a la carrera?" : "Escoge tu pensum")}
      groups={groups}
      note={sharedDescription}
      homologationsHref={homologationsView ? `/${faculty}/${careerId}/${homologationsView.id}` : undefined}
    />
  );
}
