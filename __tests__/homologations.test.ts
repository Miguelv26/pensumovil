import { getOldEquivalents, getNewEquivalents } from '@/lib/homologations'

// Ejemplos de uso - many-to-many y casos inversos

const tests = [
  {
    name: 'many-to-many: ISIS-1611 → [ISIS-3302, ISIS-1404]',
    fn: () => {
      const result = getOldEquivalents('ISIS-1611')
      return result.join(',') === 'ISIS-3302,ISIS-1404'
    },
  },
  {
    name: 'many-to-many: ISIS-2611 → [ISIS-3301, ISIS-3302, ISIS-3XXX]',
    fn: () => {
      const result = getOldEquivalents('ISIS-2611')
      return result.join(',') === 'ISIS-3301,ISIS-3302,ISIS-3XXX'
    },
  },
  {
    name: 'reverse: ISIS-3302 ← [ISIS-1611, ISIS-2611, ISIS-3311]',
    fn: () => {
      const result = getNewEquivalents('ISIS-3302')
      return result.join(',') === 'ISIS-1611,ISIS-2611,ISIS-3311'
    },
  },
  {
    name: 'reverse placeholder: ISIS-3XXX ← [ISIS-2611, ISIS-3311, ISIS-3212]',
    fn: () => {
      const result = getNewEquivalents('ISIS-3XXX')
      return result.join(',') === 'ISIS-2611,ISIS-3311,ISIS-3212'
    },
  },
]

export function runTests() {
  let passed = 0
  tests.forEach(t => {
    if (t.fn()) {
      console.log(`✓ ${t.name}`)
      passed++
    } else {
      console.log(`✗ ${t.name}`)
    }
  })
  console.log(`\n${passed}/${tests.length} passed`)
  return passed === tests.length
}

export { tests }
