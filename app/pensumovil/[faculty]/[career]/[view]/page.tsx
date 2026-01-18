import PensumShell from "@/components/PensumShell";
import { getAllViewRoutes } from "@/lib/catalog";
import { resolveView } from "@/lib/viewRegistry";
import { getCoursesDataset } from "@/lib/curriculum";
import { getHomologationsDataset } from "@/lib/homologations";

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
    return <PensumShell mode="homologations" homologationsData={homologationsData} storageKey={storageKey} onBackHref={backTo} />;
  }

  // coursemap
  const dataset = getCoursesDataset(faculty, career, def.file);
  return (
    <PensumShell
      mode="coursemap"
      dataset={dataset}
      storageKey={storageKey}
      onBackHref={backTo}
    />
  );
}
