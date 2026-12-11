import PensumShell from "@/components/PensumShell";
import { getAllViewRoutes } from "@/lib/catalog";
import { resolveCoursemapRelations, resolveView } from "@/lib/viewRegistry";
import { resolveCareersCareer } from "@/lib/careerCatalogResolver";
import { getCoursesDataset } from "@/lib/curriculum";
import { getHomologationsDataset } from "@/lib/homologations";
import { createCurriculumConfig } from "@/lib/curriculumConfig";
import { getScienceElectivesDataset } from "@/lib/scienceElectives";
import { getEngineeringElectivesDataset } from "@/lib/engineeringElectives";
import { resolveProgressStorageKey } from "@/lib/progressStorage";

export function generateStaticParams() {
  return getAllViewRoutes();
}

export default async function CareerViewPage({
  params,
}: {
  params: Promise<{ faculty: string; career: string; view: string }>;
}) {
  const { faculty, career, view } = await params;
  const backTo = `/${faculty}/${career}`;
  // Las versiones con Calculo y con Precalculo de un pensum comparten el avance guardado.
  const storageKey = resolveProgressStorageKey(faculty, career, view);

  const def = resolveView(faculty, career, view);
  const careerDefForLabels = resolveCareersCareer(faculty, career);
  const careerLabel = careerDefForLabels?.name;
  const viewLabel = careerDefForLabels?.views.find(v => v.viewId === view)?.label;

  if (!def) {
    return (
      <div className="p-6">
        Vista no encontrada: <b>{view}</b>
      </div>
    );
  }

  const curriculumConfig = createCurriculumConfig({
    viewId: view,
    storageKey,
    ruleset: def.ruleset,
    helpPanelId: def.kind === 'coursemap' ? def.helpPanelId : undefined,
    counterpartViewId: def.kind === 'coursemap' ? def.counterpartViewId : undefined,
    // NUEVO: pasar metadata de catalogo para resolver ruleset/contraparte de forma declarativa
    faculty,
    career,
  });

  if (def.kind === "homologations") {
    const homologationsData = getHomologationsDataset(faculty, career, def.file);
    const careerDef = careerDefForLabels
    const coursemapViews = (careerDef?.views ?? []).filter(v => v.kind === 'coursemap')
    const sourceView = (def.referenceCurriculumViewId
      ? coursemapViews.find(v => v.viewId === def.referenceCurriculumViewId)
      : undefined) ?? coursemapViews.find(v => v.isReferenceCurriculum) ?? coursemapViews[0]
    const targetView = (sourceView?.counterpartViewId
      ? coursemapViews.find(v => v.viewId === sourceView.counterpartViewId)
      : undefined) ?? coursemapViews.find(v => v.viewId !== sourceView?.viewId)
    const homologationsView = (careerDef?.views ?? []).find(v => v.kind === 'homologations' && v.viewId === def.id)

    const sourceLabel = sourceView?.label ?? 'Vista de referencia'
    const targetLabel = targetView?.label ?? 'Vista relacionada'
    const homologationsTitle = homologationsView?.label ?? 'Homologaciones'
    const homologationsDescription = `Consulta equivalencias entre ${sourceLabel} y ${targetLabel}.`

    return (
      <PensumShell
        mode="homologations"
        homologationsData={homologationsData}
        homologationsSourceViewLabel={sourceLabel}
        homologationsTargetViewLabel={targetLabel}
        homologationsTitle={homologationsTitle}
        homologationsDescription={homologationsDescription}
        storageKey={storageKey}
        curriculumConfig={curriculumConfig}
        onBackHref={backTo}
        careerLabel={careerLabel}
      />
    );
  }

  // coursemap - también cargar homologations data para ReverseHomologationModal
  const dataset = getCoursesDataset(faculty, career, def.file);
  const scienceElectivesData = getScienceElectivesDataset(faculty, career);
  const engineeringElectivesData = getEngineeringElectivesDataset(faculty, career);
  let referenceNewCurriculumCourses = undefined;
  const relations = resolveCoursemapRelations(faculty, career, view)
  
  // Resolver vistas relacionadas desde metadata declarativa del catálogo.
  const homologationsDef = relations.homologationsView;
  let homologationsData = undefined;
  if (homologationsDef) {
    homologationsData = getHomologationsDataset(faculty, career, homologationsDef.file);
  }

  // Resolver dataset de referencia curricular sin hardcode de IDs de vista.
  const referenceView = relations.referenceCurriculumView
  if (referenceView) {
    referenceNewCurriculumCourses = referenceView.id === view
      ? dataset.courses
      : getCoursesDataset(faculty, career, referenceView.file).courses
  }
  
  return (
    <PensumShell
      mode="coursemap"
      dataset={dataset}
      scienceElectivesData={scienceElectivesData}
      engineeringElectivesData={engineeringElectivesData}
      homologationsData={homologationsData}
      referenceNewCurriculumCourses={referenceNewCurriculumCourses}
      storageKey={storageKey}
      curriculumConfig={curriculumConfig}
      careerLabel={careerLabel}
      viewLabel={viewLabel}
      onBackHref={backTo}
      editsBase={{ faculty, career, view }}
    />
  );
}

