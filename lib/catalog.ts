import catalog from "@/data/faculties/index.json";

export type Catalog = typeof catalog;
export type Faculty = Catalog["faculties"][number];
export type Career = Faculty["careers"][number];
export type CareerView = Career["views"][number];

export function getFaculties(): Faculty[] {
  return catalog.faculties;
}

export function getFaculty(facultyId: string): Faculty | undefined {
  return catalog.faculties.find(f => f.id === facultyId);
}

export function getCareer(facultyId: string, careerId: string): Career | undefined {
  const faculty = getFaculty(facultyId);
  return faculty?.careers.find(c => c.id === careerId);
}

export function getCareerViews(facultyId: string, careerId: string): CareerView[] {
  return getCareer(facultyId, careerId)?.views ?? [];
}

/** Para export estático (Next export) */
export function getAllCareerRoutes() {
  const routes: { faculty: string; career: string }[] = [];
  for (const f of catalog.faculties) {
    for (const c of f.careers) {
      routes.push({ faculty: f.id, career: c.id });
    }
  }
  return routes;
}

export function getAllViewRoutes() {
  const routes: { faculty: string; career: string; view: string }[] = [];
  for (const f of catalog.faculties) {
    for (const c of f.careers) {
      for (const v of c.views) {
        routes.push({ faculty: f.id, career: c.id, view: v.id });
      }
    }
  }
  return routes;
}
