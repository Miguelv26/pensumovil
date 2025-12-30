import { Course, CoursesDataset } from '@/lib/types'

export function validateDataset(ds: CoursesDataset): {
  missingCodes: string[]
  cycles: string[][]
} {
  const codes = new Set(ds.courses.map(c => c.code))
  const referenced = new Set<string>()

  for (const c of ds.courses) {
    for (const p of c.prereq) referenced.add(p)
    for (const p of c.coreq) referenced.add(p)
  }

  const missingCodes = Array.from(referenced).filter(r => !codes.has(r)).sort()

  // Build adjacency prereq -> course for cycle detection
  const adj = new Map<string, string[]>()
  for (const c of ds.courses) {
    for (const p of c.prereq) {
      if (!adj.has(p)) adj.set(p, [])
      adj.get(p)!.push(c.code)
    }
  }
  for (const k of codes) if (!adj.has(k)) adj.set(k, [])

  const cycles: string[][] = []
  const color = new Map<string, number>() // 0=unseen,1=visiting,2=done
  const stack: string[] = []

  function dfs(u: string) {
    color.set(u, 1)
    stack.push(u)
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? 0
      if (c === 0) {
        dfs(v)
      } else if (c === 1) {
        // found back-edge, record cycle path
        const idx = stack.indexOf(v)
        if (idx !== -1) cycles.push([...stack.slice(idx), v])
      }
    }
    stack.pop()
    color.set(u, 2)
  }

  for (const k of codes) if ((color.get(k) ?? 0) === 0) dfs(k)

  return { missingCodes, cycles }
}

