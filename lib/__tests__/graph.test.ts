import { describe, expect, it } from 'vitest'

import { buildIndexes, buildSubgraph } from '@/lib/graph'
import type { Course } from '@/lib/types'

function buildCourse(code: string, prereq: string[] = [], semester = 1): Course {
  return {
    code,
    name: code,
    credits: 3,
    prereq,
    coreq: [],
    category: ['Test'],
    semester,
  }
}

// Cadena lineal: A <- B <- C <- D  (B depende de A, C de B, D de C)
const CHAIN: Course[] = [
  buildCourse('A'),
  buildCourse('B', ['A']),
  buildCourse('C', ['B']),
  buildCourse('D', ['C']),
]

// Diamante: D depende de B y C, que a su vez dependen ambos de A.
// E depende de D. Se usa para verificar el nodo 'mixed' (a la vez prereq y dependent de A).
const DIAMOND: Course[] = [
  buildCourse('A'),
  buildCourse('B', ['A']),
  buildCourse('C', ['A']),
  buildCourse('D', ['B', 'C']),
  buildCourse('E', ['D']),
]

describe('buildSubgraph', () => {
  it('discovers ancestors with negative layers in Prereqs mode', () => {
    const indexes = buildIndexes(CHAIN)
    const subgraph = buildSubgraph('D', indexes, 'Prereqs', 10)

    const ids = subgraph.nodes.map(n => n.id).sort()
    expect(ids).toEqual(['A', 'B', 'C', 'D'])

    const selected = subgraph.nodes.find(n => n.id === 'D')
    expect(selected?.kind).toBe('selected')
    expect(subgraph.nodes.find(n => n.id === 'C')?.kind).toBe('prereq')
    expect(subgraph.layers.get('D')).toBe(0)
    expect(subgraph.layers.get('C')).toBeLessThan(0)
    expect(subgraph.layers.get('A')).toBeLessThan(subgraph.layers.get('C')!)
  })

  it('discovers descendants with positive layers in Dependents mode', () => {
    const indexes = buildIndexes(CHAIN)
    const subgraph = buildSubgraph('A', indexes, 'Dependents', 10)

    const ids = subgraph.nodes.map(n => n.id).sort()
    expect(ids).toEqual(['A', 'B', 'C', 'D'])
    expect(subgraph.nodes.find(n => n.id === 'B')?.kind).toBe('dependent')
    expect(subgraph.layers.get('B')).toBeGreaterThan(0)
    expect(subgraph.layers.get('D')).toBeGreaterThan(subgraph.layers.get('B')!)
  })

  it('respects the depth limit', () => {
    const indexes = buildIndexes(CHAIN)
    const subgraph = buildSubgraph('D', indexes, 'Prereqs', 1)

    const ids = subgraph.nodes.map(n => n.id).sort()
    expect(ids).toEqual(['C', 'D'])
  })

  it('classifies nodes as prereq or dependent (never both) in a valid Both-mode traversal', () => {
    // En un DAG de prerrequisitos real, un curso no puede ser a la vez ancestro y
    // descendiente del curso seleccionado (eso implicaria un ciclo). Este caso documenta
    // el comportamiento esperado con datos validos: cada nodo cae en prereq o dependent,
    // nunca 'mixed'.
    const indexes = buildIndexes(DIAMOND)
    const subgraph = buildSubgraph('D', indexes, 'Both', 10)

    const kinds = new Map(subgraph.nodes.map(n => [n.id, n.kind]))
    expect(kinds.get('D')).toBe('selected')
    expect(kinds.get('B')).toBe('prereq')
    expect(kinds.get('C')).toBe('prereq')
    expect(kinds.get('A')).toBe('prereq')
    expect(kinds.get('E')).toBe('dependent')
  })

  it('marks a node as mixed only when the data is cyclic (defensive branch, not valid curricula)', () => {
    // 'mixed' solo ocurre si un nodo es ancestro Y descendiente del curso seleccionado, lo
    // cual requiere un ciclo (A requiere B y B requiere A transitivamente). Un catalogo real
    // nunca deberia producir esto, pero se verifica que buildSubgraph no se rompe con datos
    // ciclicos y clasifica el nodo compartido como 'mixed' en vez de lanzar o duplicarlo.
    const CYCLE: Course[] = [buildCourse('X', ['Y']), buildCourse('Y', ['X'])]
    const indexes = buildIndexes(CYCLE)

    const subgraph = buildSubgraph('X', indexes, 'Both', 5)
    const kinds = new Map(subgraph.nodes.map(n => [n.id, n.kind]))

    expect(kinds.get('X')).toBe('selected')
    expect(kinds.get('Y')).toBe('mixed')
  })

  it('does not duplicate a prereq node reached through two different paths (diamond)', () => {
    // Desde D, A se alcanza tanto via B como via C: debe seguir apareciendo una sola vez.
    const indexes = buildIndexes(DIAMOND)
    const subgraph = buildSubgraph('D', indexes, 'Prereqs', 10)

    const aNodes = subgraph.nodes.filter(n => n.id === 'A')
    expect(aNodes).toHaveLength(1)
    expect(typeof subgraph.layers.get('A')).toBe('number')
  })

  it('does not duplicate a dependent node reached through two different paths (diamond)', () => {
    // Desde A, D se alcanza tanto via B como via C: debe seguir apareciendo una sola vez.
    const indexes = buildIndexes(DIAMOND)
    const subgraph = buildSubgraph('A', indexes, 'Dependents', 10)

    const dNodes = subgraph.nodes.filter(n => n.id === 'D')
    expect(dNodes).toHaveLength(1)
    expect(typeof subgraph.layers.get('D')).toBe('number')
  })

  it('does not crash when a course references a prereq code that has no matching course (dangling reference)', () => {
    const withGhost: Course[] = [buildCourse('Z', ['GHOST'])]
    const indexes = buildIndexes(withGhost)

    const subgraph = buildSubgraph('Z', indexes, 'Prereqs', 5)

    const ids = subgraph.nodes.map(n => n.id).sort()
    expect(ids).toEqual(['GHOST', 'Z'])
    expect(subgraph.nodes.find(n => n.id === 'GHOST')?.kind).toBe('prereq')
    // GHOST no tiene curso real (no aparece en courseMap), asi que no puede tener sus
    // propios prerrequisitos ni generar aristas salientes: no revienta, simplemente se ignora.
    expect(subgraph.edges).toEqual([{ id: 'GHOST->Z', source: 'GHOST', target: 'Z' }])
  })

  it('discovers the full transitive ancestor chain with depth: Infinity (real usage for the prereq-path overlay)', () => {
    const indexes = buildIndexes(CHAIN)
    const subgraph = buildSubgraph('D', indexes, 'Prereqs', Infinity)

    const ids = subgraph.nodes.map(n => n.id).sort()
    expect(ids).toEqual(['A', 'B', 'C', 'D'])
    expect(subgraph.edges).toEqual(
      expect.arrayContaining([
        { id: 'A->B', source: 'A', target: 'B' },
        { id: 'B->C', source: 'B', target: 'C' },
        { id: 'C->D', source: 'C', target: 'D' },
      ])
    )
    expect(subgraph.edges).toHaveLength(3)
  })

  it('only includes edges between discovered nodes', () => {
    const indexes = buildIndexes(CHAIN)
    const subgraph = buildSubgraph('C', indexes, 'Prereqs', 10)

    // C descubre A y B (sus prerrequisitos transitivos), pero no D (su dependiente).
    expect(subgraph.edges).toEqual(
      expect.arrayContaining([
        { id: 'A->B', source: 'A', target: 'B' },
        { id: 'B->C', source: 'B', target: 'C' },
      ])
    )
    expect(subgraph.edges.some(e => e.target === 'D' || e.source === 'D')).toBe(false)
  })
})
