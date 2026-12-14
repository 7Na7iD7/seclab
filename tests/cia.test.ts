import { describe, expect, it } from 'vitest'
import { ASSETS, INCIDENTS, CONTROLS, grade, protection, residualHit, violated } from '../src/core/cia'

const inc = (id: string) => INCIDENTS.find((x) => x.id === id)!
const all = INCIDENTS.map((x) => x.id)

describe('cia model', () => {
  it('classifies incidents by violated property', () => {
    expect(violated(inc('eavesdrop'))).toEqual(['c'])
    expect(violated(inc('tamper'))).toEqual(['i'])
    expect(violated(inc('ddos'))).toEqual(['a'])
    expect(violated(inc('sqli'))).toEqual(['c', 'i'])
  })
  it('no incidents means full protection', () => {
    const p = protection(ASSETS[0], [], [])
    expect(p.prot).toEqual({ c: 100, i: 100, a: 100 })
    expect(p.overall).toBe(100)
  })
  it('controls only help the property they cover', () => {
    const base = protection(ASSETS[0], all, [])
    const withEnc = protection(ASSETS[0], all, ['enc'])
    expect(withEnc.prot.c).toBeGreaterThan(base.prot.c)
    expect(withEnc.prot.a).toBe(base.prot.a)
  })
  it('residual hit never increases', () => {
    for (const x of INCIDENTS) {
      const r = residualHit(x, CONTROLS)
      expect(r.c).toBeLessThanOrEqual(x.hit.c)
      expect(r.i).toBeLessThanOrEqual(x.hit.i)
      expect(r.a).toBeLessThanOrEqual(x.hit.a)
    }
  })
  it('all controls give better overall than none', () => {
    for (const a of ASSETS) {
      const none = protection(a, all, []).overall
      const full = protection(a, all, CONTROLS.map((c) => c.id)).overall
      expect(full).toBeGreaterThan(none)
    }
  })
  it('weakest property is the lowest', () => {
    const p = protection(ASSETS[1], ['ddos'], [])
    expect(p.weakest).toBe('a')
  })
  it('grades thresholds', () => {
    expect(grade(10)).toBe('weak')
    expect(grade(60)).toBe('fair')
    expect(grade(90)).toBe('good')
  })
})
