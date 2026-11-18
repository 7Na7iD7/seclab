import { describe, expect, it } from 'vitest'
import { ATTACKS, LAYERS, attacksCoveredBy, coverageOf, verdictFor, type LayerId } from '../src/core/c12-case'

const all = new Set<LayerId>(LAYERS.map((l) => l.id))

describe('case portal', () => {
  it('no defense means every attack succeeds', () => {
    for (const a of ATTACKS) expect(verdictFor(a, new Set()).r).toBe('fail')
    expect(coverageOf(new Set())).toBe(0)
  })
  it('full defense blocks everything', () => {
    for (const a of ATTACKS) expect(verdictFor(a, all).r).toBe('block')
    expect(coverageOf(all)).toBe(1)
  })
  it('logging alone only detects', () => {
    const r = verdictFor(ATTACKS.find((a) => a.id === 'sqli')!, new Set<LayerId>(['logging']))
    expect(r.r).toBe('detect')
  })
  it('every layer covers something', () => {
    for (const l of LAYERS) expect(attacksCoveredBy(l.id).length).toBeGreaterThan(0)
  })
})
