import { Course, Indexes, Subgraph, ViewMode, NodeKind, CourseStatus } from '@/lib/types'

export function buildIndexes(courses: Course[]): Indexes {
  const courseMap = new Map<string, Course>()
  courses.forEach(c => courseMap.set(c.code, c))

  const dependentsMap = new Map<string, string[]>()
  for (const c of courses) {
    for (const p of c.prereq) {
      if (!dependentsMap.has(p)) dependentsMap.set(p, [])
      dependentsMap.get(p)!.push(c.code)
    }
  }
  return { courseMap, dependentsMap }
}

export function buildSubgraph(
  startCode: string,
  indexes: Indexes,
  mode: ViewMode,
  depth: number
): Subgraph {
  const { courseMap, dependentsMap } = indexes
  const discovered = new Set<string>()
  const isPrereqNode = new Set<string>()
  const isDependentNode = new Set<string>()
  const layers = new Map<string, number>()

  discovered.add(startCode)
  layers.set(startCode, 0)

  if (mode === 'Prereqs' || mode === 'Both') {
    bfsPrereqs(startCode, courseMap, depth, discovered, isPrereqNode, layers)
  }
  if (mode === 'Dependents' || mode === 'Both') {
    bfsDependents(startCode, dependentsMap, depth, discovered, isDependentNode, layers)
  }

  const edges: Array<{ id: string; source: string; target: string }> = []

  // For every node in discovered, add edges that connect within discovered
  for (const code of discovered) {
    const c = courseMap.get(code)
    if (!c) continue
    for (const p of c.prereq) {
      if (discovered.has(p)) {
        edges.push({ id: `${p}->${code}`, source: p, target: code })
      }
    }
  }

  const nodes = Array.from(discovered).map(id => {
    const kind: NodeKind = id === startCode
      ? 'selected'
      : isPrereqNode.has(id) && isDependentNode.has(id)
        ? 'mixed'
        : isPrereqNode.has(id)
          ? 'prereq'
          : isDependentNode.has(id)
            ? 'dependent'
            : 'prereq' // default if isolated via prereq traversal
    return { id, kind }
  })

  return { nodes, edges, layers }
}

function bfsPrereqs(
  start: string,
  courseMap: Map<string, Course>,
  maxDepth: number,
  discovered: Set<string>,
  marker: Set<string>,
  layers: Map<string, number>
) {
  const q: Array<{ code: string; d: number }> = []
  q.push({ code: start, d: 0 })
  while (q.length) {
    const { code, d } = q.shift()!
    if (d >= maxDepth) continue
    const c = courseMap.get(code)
    if (!c) continue
    for (const p of c.prereq) {
      if (!discovered.has(p)) {
        discovered.add(p)
        layers.set(p, Math.min(-1 - d, layers.get(p) ?? Infinity))
        marker.add(p)
        q.push({ code: p, d: d + 1 })
      } else {
        marker.add(p)
        layers.set(p, Math.min(layers.get(p) ?? 0, -1 - d))
      }
    }
  }
}

function bfsDependents(
  start: string,
  dependentsMap: Map<string, string[]>,
  maxDepth: number,
  discovered: Set<string>,
  marker: Set<string>,
  layers: Map<string, number>
) {
  const q: Array<{ code: string; d: number }> = []
  q.push({ code: start, d: 0 })
  while (q.length) {
    const { code, d } = q.shift()!
    if (d >= maxDepth) continue
    const children = dependentsMap.get(code) ?? []
    for (const child of children) {
      if (!discovered.has(child)) {
        discovered.add(child)
        layers.set(child, Math.max(1 + d, layers.get(child) ?? -Infinity))
        marker.add(child)
        q.push({ code: child, d: d + 1 })
      } else {
        marker.add(child)
        layers.set(child, Math.max(layers.get(child) ?? 0, 1 + d))
      }
    }
  }
}

/**
 * Calculates which courses are unlocked based on completed courses
 * A course is unlocked if all its prerequisites are completed
 */
export function calculateCourseStatuses(
  completedCourses: Set<string>,
  indexes: Indexes
): Map<string, CourseStatus> {
  const statusMap = new Map<string, CourseStatus>()
  const { courseMap } = indexes

  for (const [code, course] of courseMap.entries()) {
    if (completedCourses.has(code)) {
      statusMap.set(code, 'completed')
    } else {
      // Check if all prerequisites are completed
      const allPrereqsCompleted = course.prereq.every(prereqCode => 
        completedCourses.has(prereqCode)
      )
      
      if (course.prereq.length === 0 || allPrereqsCompleted) {
        statusMap.set(code, 'unlocked')
      } else {
        statusMap.set(code, 'locked')
      }
    }
  }

  return statusMap
}

/**
 * Builds a full graph with all courses and their positions organized by semester
 */
export function buildFullGraph(
  indexes: Indexes,
  courseStatuses: Map<string, CourseStatus>
): { nodes: Array<{ id: string; status: CourseStatus }>; edges: Array<{ id: string; source: string; target: string }> } {
  const { courseMap } = indexes
  const nodes: Array<{ id: string; status: CourseStatus }> = []
  const edges: Array<{ id: string; source: string; target: string }> = []

  // Add all nodes
  for (const code of courseMap.keys()) {
    const status = courseStatuses.get(code) ?? 'locked'
    nodes.push({ id: code, status })
  }

  // Add all edges
  for (const [code, course] of courseMap.entries()) {
    for (const prereqCode of course.prereq) {
      if (courseMap.has(prereqCode)) {
        edges.push({ id: `${prereqCode}->${code}`, source: prereqCode, target: code })
      }
    }
  }

  return { nodes, edges }
}
