import PensumShell from "@/components/PensumShell";
import { getAllViewRoutes } from "@/lib/catalog";
import { resolveView } from "@/lib/viewRegistry";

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

  const def = resolveView(view);

  if (!def) {
    return (
      <div className="p-6">
        Vista no encontrada: <b>{view}</b>
      </div>
    );
  }

  if (def.kind === "homologations") {
    return <PensumShell mode="homologations" onBackHref={backTo} />;
  }

  // coursemap
  return (
    <PensumShell
      mode="coursemap"
      curriculumVersion={def.curriculumVersion}
      onBackHref={backTo}
    />
  );
}
