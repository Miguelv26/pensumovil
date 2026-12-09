import Link from "next/link";
import { getCareer, getAllCareerRoutes } from "@/lib/catalog";
import { getCoursesDataset } from "@/lib/curriculum";
import { createCurriculumConfig, getCurriculumTotalCredits } from "@/lib/curriculumConfig";
import { getGeneralEducationComplianceOptions } from "@/lib/generaleducationrequirements";
import { resolveProgressStorageKey } from "@/lib/progressStorage";
import PensumVariantCard, { type PensumEntry, type PensumVariant } from "@/components/PensumVariantCard";

export function generateStaticParams() {
  return getAllCareerRoutes();
}

export default async function CareerMenuPage({
  params,
}: Readonly<{
  params: Promise<{ faculty: string; career: string }>;
}>) {
  const { faculty, career: careerId } = await params;

  const career = getCareer(faculty, careerId);

  if (!career) {
    return <div className="p-6">Carrera no encontrada.</div>;
  }

  const getViewPriority = (view: (typeof career.views)[number]) => {
    const source = `${view.id} ${view.label}`.toLowerCase();
    // El periodo solo cuenta pegado al año ("2026-2", "2026-20"): un número suelto del nombre
    // ("9 semestres") no debe subir la prioridad de una vista.
    const yearMatch = source.match(/(20\d{2})(?:-(\d{1,2})\b)?/);
    const year = yearMatch ? Number(yearMatch[1]) : 0;
    const period = yearMatch?.[2] ? Number(yearMatch[2]) : 0;

    let score = year * 10 + period;

    if (view.kind === "coursemap") {
      score += 100000;
    }
    if (source.includes("antigu") || source.includes("old") || source.includes("legacy")) {
      score -= 5000;
    }
    if (source.includes("homolog")) {
      score -= 10000;
    }

    return score;
  };

  // Las vistas con el mismo `variantGroup` (ingreso con Calculo o con Precalculo) se muestran
  // como una sola tarjeta con un interruptor.
  const variantGroupOf = (view: (typeof career.views)[number]) =>
    "variantGroup" in view ? (view.variantGroup as string | undefined) : undefined;
  const isGroupLead = (view: (typeof career.views)[number], index: number) => {
    const group = variantGroupOf(view);
    return !group || career.views.findIndex((other) => variantGroupOf(other) === group) === index;
  };
  const groupViews = (view: (typeof career.views)[number]) => {
    const group = variantGroupOf(view);
    return group ? career.views.filter((other) => variantGroupOf(other) === group) : [view];
  };

  const primaryView = [...career.views].sort((a, b) => getViewPriority(b) - getViewPriority(a))[0];
  const primaryGroup = primaryView ? variantGroupOf(primaryView) : undefined;
  const secondaryViews = career.views.filter(
    (v, index) => v.id !== primaryView?.id && (!primaryGroup || variantGroupOf(v) !== primaryGroup) && isGroupLead(v, index)
  );

  const primaryCourses = primaryView?.kind === "coursemap"
    ? getCoursesDataset(faculty, careerId, primaryView.file).courses
    : [];

  const resolveViewTotalCredits = (view: (typeof career.views)[number], viewCourses: typeof primaryCourses) => {
    if (view.kind !== "coursemap") return 0;

    const curriculumConfig = createCurriculumConfig({
      viewId: view.id,
      storageKey: resolveProgressStorageKey(faculty, careerId, view.id),
      ruleset: (view as any).ruleset,
      helpPanelId: (view as any).helpPanelId,
      counterpartViewId: (view as any).counterpartViewId,
      faculty,
      career: careerId,
    });

    return getCurriculumTotalCredits(viewCourses, curriculumConfig);
  };

  const primaryTotalCredits = primaryView
    ? resolveViewTotalCredits(primaryView, primaryCourses)
    : 0;
  const primaryTotalSemesters = primaryCourses.reduce((maxSemester, course) => {
    const semester = typeof course.semester === "number" ? course.semester : 0;
    return semester > maxSemester ? semester : maxSemester;
  }, 0);

  const getCurriculumTypeLabel = (viewId: string, label: string) => {
    const source = `${viewId} ${label}`.toLowerCase();
    const yearMatch = source.match(/(20\d{2})/);
    const year = yearMatch ? Number(yearMatch[1]) : null;
    const isLegacy = source.includes("antigu") || source.includes("old") || source.includes("legacy");

    if (isLegacy) return "No reformado";
    if (year !== null && year < 2025) return "No reformado";
    return "Reformado";
  };

  const primaryTypeLabel = primaryView
    ? getCurriculumTypeLabel(primaryView.id, primaryView.label)
    : "Reformado";

  const getViewStats = (view: (typeof career.views)[number]) => {
    if (view.kind !== "coursemap") {
      return null;
    }

    const viewCourses = getCoursesDataset(faculty, careerId, view.file).courses;
    const totalCredits = resolveViewTotalCredits(view, viewCourses);
    const totalSemesters = viewCourses.reduce((maxSemester, course) => {
      const semester = typeof course.semester === "number" ? course.semester : 0;
      return semester > maxSemester ? semester : maxSemester;
    }, 0);

    return {
      typeLabel: getCurriculumTypeLabel(view.id, view.label),
      totalCredits,
      totalSemesters,
    };
  };

  const getViewDescription = (label: string, viewId: string, ruleset?: string) => {
    const id = viewId.toLowerCase();
    const normalized = label.toLowerCase();
    const isNewGeneralEducation = getGeneralEducationComplianceOptions(ruleset)?.cbuModel === "new-2026-2";

    if (id.includes("homolog") || normalized.includes("homolog")) {
      return "Compara equivalencias y revisa transiciones entre trayectorias curriculares. (Recomendado revisar si entraste antes de 2025)";
    }
    if (id.includes("antigu") || normalized.includes("antigu") || normalized.includes("legacy")) {
      return "Plan previo para estudiantes admitidos bajo estructura anterior.";
    }
    if (id.includes("2026") || normalized.includes("reforma") || isNewGeneralEducation) {
      return "Vista de reforma curricular para analizar cambios académicos y secuencias. ";
    }
    return "Ruta principal para seguimiento académico, prerrequisitos y planeación de avance. (Recomendado si entraste en 2025)";
  };

  const buildVariants = (views: (typeof career.views)[number][]): PensumVariant[] =>
    views.map((view) => {
      const stats = getViewStats(view);
      return {
        entry: ("entry" in view && view.entry === "precalculo" ? "precalculo" : "calculo") as PensumEntry,
        href: `/${faculty}/${careerId}/${view.id}`,
        description: getViewDescription(view.label, view.id, (view as any).ruleset),
        typeLabel: stats?.typeLabel ?? "",
        totalCredits: stats?.totalCredits ?? 0,
        totalSemesters: stats?.totalSemesters ?? 0,
      };
    });
  const groupTitle = (view: (typeof career.views)[number]) => view.label.replace(/\s*\(Ingreso con [^)]*\)/i, "").trim();

  return (
    <main className="menu-shell min-h-[100svh] p-3 sm:p-4 lg:p-5 flex items-start justify-center">
      <section className="menu-panel w-full max-w-[1380px] rounded-3xl p-4 sm:p-6 lg:p-6">
        <div className="mb-4 flex items-center gap-3 menu-animate">
          <Link href={`/${faculty}`} className="menu-chip" aria-label="Volver al selector de carrera">
            ← Cambiar carrera
          </Link>
        </div>

        <p className="menu-breadcrumb text-[11px] sm:text-xs font-semibold uppercase mb-2 menu-animate menu-animate-delay-1">
          Programas / {career.name} / Versiones de Pensum
        </p>
        <h1 className="menu-heading text-2xl sm:text-4xl lg:text-[2.75rem] font-bold mb-2 menu-animate menu-animate-delay-1">
          Selecciona la versión de pensum que quieres explorar
        </h1>
        <p className="menu-subheading text-sm sm:text-[0.95rem] mb-5 max-w-3xl menu-animate menu-animate-delay-2">
          Elige la vista que necesitas para explorar esta carrera. Puedes entrar al plan principal, revisar variantes y
          usar el módulo de homologaciones.
        </p>

        <div className="grid gap-4 menu-animate menu-animate-delay-2">
          {primaryView && groupViews(primaryView).length > 1 && (
            <PensumVariantCard feature title={groupTitle(primaryView)} variants={buildVariants(groupViews(primaryView))} />
          )}
          {primaryView && groupViews(primaryView).length <= 1 && (
            <Link
              href={`/${faculty}/${careerId}/${primaryView.id}`}
              className="menu-option-card menu-option-card--feature group min-h-[220px]"
              aria-label={`Abrir ${primaryView.label}`}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="menu-badge">Pensum</span>
                <span className="menu-link text-xl" aria-hidden="true">◈</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold menu-copy-strong mb-2">{primaryView.label}</h2>
              <p className="text-sm menu-copy max-w-xl mb-3">
                {getViewDescription(primaryView.label, primaryView.id, (primaryView as any).ruleset)}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                <div className="menu-stat-card p-3">
                  <p className="menu-stat-label mb-1">Tipo</p>
                  <p className="text-base font-bold menu-copy-strong">{primaryTypeLabel}</p>
                </div>
                <div className="menu-stat-card p-3">
                  <p className="menu-stat-label mb-1">Créditos</p>
                  <p className="text-base font-bold menu-copy-strong">{primaryTotalCredits}</p>
                </div>
                <div className="menu-stat-card p-3 col-span-2 sm:col-span-1">
                  <p className="menu-stat-label mb-1">Semestres</p>
                  <p className="text-base font-bold menu-copy-strong">{primaryTotalSemesters}</p>
                </div>
              </div>
              <div className="mt-auto pt-2 flex items-center justify-between gap-3">
                <span className="menu-button">Seleccionar vista</span>
                <span className="text-sm font-semibold menu-link group-hover:opacity-80">Ver detalle →</span>
              </div>
            </Link>
          )}
        </div>

        {secondaryViews.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4 menu-animate menu-animate-delay-3">
            {secondaryViews.map((view) => {
              const isHomologations = view.id.toLowerCase().includes("homolog") || view.label.toLowerCase().includes("homolog");
              const viewStats = isHomologations ? null : getViewStats(view);

              if (groupViews(view).length > 1) {
                return <PensumVariantCard key={view.id} title={groupTitle(view)} variants={buildVariants(groupViews(view))} />;
              }

              return (
                <Link
                  key={view.id}
                  href={`/${faculty}/${careerId}/${view.id}`}
                  className={`menu-option-card group min-h-[220px] flex flex-col ${isHomologations ? "border-emerald-400/45 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-100/70 to-sky-50/70 dark:from-emerald-950/45 dark:to-slate-950/70" : ""}`}
                  aria-label={`Abrir ${view.label}`}
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <span className="menu-badge">{isHomologations ? "Homologaciones" : "Pensum"}</span>
                    <span className={`text-lg ${isHomologations ? "menu-success" : "menu-copy-muted"}`} aria-hidden="true">
                      {isHomologations ? "✦" : "⋯"}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold menu-copy-strong mb-2">{view.label}</h2>
                  <p className="text-sm menu-copy mb-3">{getViewDescription(view.label, view.id, (view as any).ruleset)}</p>

                  {viewStats && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                      <div className="menu-stat-card p-2">
                        <p className="menu-stat-label mb-1">Tipo</p>
                        <p className="text-xs font-bold menu-copy-strong">{viewStats.typeLabel}</p>
                      </div>
                      <div className="menu-stat-card p-2">
                        <p className="menu-stat-label mb-1">Créditos</p>
                        <p className="text-xs font-bold menu-copy-strong">{viewStats.totalCredits}</p>
                      </div>
                      <div className="menu-stat-card p-2 col-span-2 sm:col-span-1">
                        <p className="menu-stat-label mb-1">Semestres</p>
                        <p className="text-xs font-bold menu-copy-strong">{viewStats.totalSemesters}</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-auto pt-2 text-sm font-semibold menu-link group-hover:opacity-80">
                    {isHomologations ? "Explorar Homologaciones →" : "Explorar versión →"}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
