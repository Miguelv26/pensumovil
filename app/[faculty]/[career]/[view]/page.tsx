import PensumShell from "@/components/PensumShell";
import { getAllViewRoutes } from "@/lib/catalog";
import { resolveView } from "@/lib/viewRegistry";
import { getCoursesDataset } from "@/lib/curriculum";
import { getHomologationsDataset } from "@/lib/homologations";
import { createCurriculumConfig } from "@/lib/curriculumConfig";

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
  const storageKey = `${faculty}-${career}-${view}`;
  const curriculumConfig = createCurriculumConfig({ viewId: view, storageKey });

  const def = resolveView(faculty, career, view);

  if (!def) {
    return (
      <div className="p-6">
        Vista no encontrada: <b>{view}</b>
      </div>
    );
  }

  if (def.kind === "homologations") {
    const homologationsData = getHomologationsDataset(faculty, career, def.file);
    return <PensumShell mode="homologations" homologationsData={homologationsData} storageKey={storageKey} curriculumConfig={curriculumConfig} onBackHref={backTo} />;
  }

  // coursemap - también cargar homologations data para ReverseHomologationModal
  const dataset = getCoursesDataset(faculty, career, def.file);
  let referenceNewCurriculumCourses = undefined;
  
  // Buscar la vista de homologations para obtener el archivo correcto
  const homologationsDef = resolveView(faculty, career, 'homologaciones');
  let homologationsData = undefined;
  if (homologationsDef && homologationsDef.kind === 'homologations') {
    homologationsData = getHomologationsDataset(faculty, career, homologationsDef.file);
  }

  // Buscar dataset del pensum nuevo para funcionalidades de homologación en vista antigua.
  if (view === 'nuevo') {
    referenceNewCurriculumCourses = dataset.courses;
  } else {
    const newViewDef = resolveView(faculty, career, 'nuevo');
    if (newViewDef && newViewDef.kind === 'coursemap') {
      referenceNewCurriculumCourses = getCoursesDataset(faculty, career, newViewDef.file).courses;
    }
  }
  
  return (
    <PensumShell
      mode="coursemap"
      dataset={dataset}
      homologationsData={homologationsData}
      referenceNewCurriculumCourses={referenceNewCurriculumCourses}
      storageKey={storageKey}
      curriculumConfig={curriculumConfig}
      onBackHref={backTo}
    />
  );
}

