import { describe, expect, it } from 'vitest'
import { CONTROLS, RISKS, ale, cvss, optimize, residual, severity, totalAle, type Vec } from '../src/core/risk'

const vec = (o: Partial<Vec>): Vec => ({ AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'H', I: 'H', A: 'H', ...o })

describe('cvss 3.1', () => {
  it('matches published scores', () => {
    expect(cvss(vec({}))).toBe(9.8)
    expect(cvss(vec({ UI: 'R', S: 'C', C: 'L', I: 'L', A: 'N' }))).toBe(6.1)
    expect(cvss(vec({ AV: 'L', PR: 'L' }))).toBe(7.8)
    expect(cvss(vec({ S: 'C' }))).toBe(10)
    expect(cvss(vec({ C: 'N', I: 'N', A: 'N' }))).toBe(0)
  })
  it('maps severities', () => {
    expect(severity(0)).toBe('none')
    expect(severity(3.9)).toBe('low')
    expect(severity(6.1)).toBe('medium')
    expect(severity(7.8)).toBe('high')
    expect(severity(9.8)).toBe('critical')
  })
})

describe('risk model', () => {
  it('loss grows with likelihood and impact', () => {
    expect(ale(100, 4, 4)).toBeGreaterThan(ale(100, 3, 4))
    expect(ale(100, 4, 4)).toBeGreaterThan(ale(100, 4, 3))
  })
  it('controls only touch their targets and never go below one', () => {
    const c = CONTROLS.find((x) => x.id === 'fde')!
    const lost = RISKS.find((r) => r.id === 'lost')!
    const sqli = RISKS.find((r) => r.id === 'sqli')!
    expect(residual(lost, [c]).impact).toBeLessThan(lost.impact)
    expect(residual(sqli, [c])).toMatchObject({ likelihood: sqli.likelihood, impact: sqli.impact })
    expect(residual(lost, CONTROLS).impact).toBeGreaterThanOrEqual(1)
  })
  it('more controls never raise total loss', () => {
    const a = totalAle(RISKS, [])
    const b = totalAle(RISKS, CONTROLS.slice(0, 3))
    expect(b).toBeLessThanOrEqual(a)
  })
})

describe('optimizer', () => {
  it('buys nothing with no budget', () => expect(optimize(RISKS, CONTROLS, 0).ids).toEqual([]))
  it('respects the budget and improves with more money', () => {
    const small = optimize(RISKS, CONTROLS, 200)
    const big = optimize(RISKS, CONTROLS, 500)
    expect(small.cost).toBeLessThanOrEqual(200)
    expect(big.cost).toBeLessThanOrEqual(500)
    expect(big.ale).toBeLessThanOrEqual(small.ale)
    expect(small.ale).toBeLessThan(totalAle(RISKS, []))
  })
})
