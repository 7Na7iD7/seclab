import { describe, expect, it } from 'vitest'
import { defaultRules, evaluate, findShadowed, type Rule } from '../src/core/c09-firewall'
import { MATRIX, coverage, totalCoverage } from '../src/core/c09-defense'
import { crownReached, reachable } from '../src/core/c09-segment'
import { decide, perimeter } from '../src/core/c09-zerotrust'
import { wifiRisk } from '../src/core/c09-wifi'

describe('firewall', () => {
  const rules = defaultRules()
  it('first match wins and default deny', () => {
    expect(evaluate(rules, { proto: 'tcp', port: 443, src: 'internet', dst: 'dmz' })).toEqual({ action: 'allow', index: 0 })
    expect(evaluate(rules, { proto: 'udp', port: 9, src: 'internet', dst: 'db' })).toEqual({ action: 'deny', index: -1 })
  })
  it('order matters', () => {
    const r: Rule[] = [
      { id: 1, action: 'deny', proto: 'any', port: 'any', src: 'any', dst: 'any' },
      { id: 2, action: 'allow', proto: 'tcp', port: 443, src: 'any', dst: 'dmz' }
    ]
    expect(evaluate(r, { proto: 'tcp', port: 443, src: 'internet', dst: 'dmz' }).action).toBe('deny')
    expect(findShadowed(r)).toEqual([{ index: 1, by: 0, redundant: false }])
  })
  it('default rules have no shadowed rule', () => {
    expect(findShadowed(rules).map((s) => s.index)).toEqual([])
  })
})

describe('defense tools', () => {
  it('no tools means no coverage', () => expect(totalCoverage([])).toBe(0))
  it('waf blocks sqli, edr does not', () => {
    expect(coverage('sqli', ['waf']).caps.block).toEqual(['waf'])
    expect(coverage('sqli', ['edr']).caps.block).toEqual([])
  })
  it('all tools cover every event fully except where none block', () => {
    expect(Object.keys(MATRIX).length).toBe(5)
    expect(coverage('scan', ['ids', 'ips', 'siem']).score).toBe(1)
  })
})

describe('segmentation', () => {
  it('flat network reaches everything', () => expect(reachable('g1', false).length).toBe(7))
  it('segmented guest reaches nothing', () => expect(reachable('g1', true)).toEqual([]))
  it('staff pivot reaches db via servers but not admin', () => {
    expect(crownReached('s1', true)).toEqual(['d1'])
    expect(crownReached('s1', false)).toEqual(['d1', 'm1'])
  })
})

describe('zero trust', () => {
  const base = { mfa: true, posture: 'healthy' as const, privilege: 'user' as const, sensitivity: 'high' as const, network: 'home' as const }
  it('allows healthy mfa user from home', () => expect(decide(base).decision).toBe('allow'))
  it('step-up without mfa', () => expect(decide({ ...base, mfa: false }).decision).toBe('stepup'))
  it('denies unmanaged device even in office', () => {
    expect(decide({ ...base, posture: 'unmanaged', network: 'office' }).decision).toBe('deny')
    expect(perimeter({ ...base, posture: 'unmanaged', network: 'office' }, false)).toBe('allow')
  })
})

describe('wifi', () => {
  it('ranks wpa3 below wep and penalises shared guest network', () => {
    expect(wifiRisk('wpa3', true, true)).toBeLessThan(wifiRisk('wep', true, true))
    expect(wifiRisk('wpa2', true, false)).toBeGreaterThan(wifiRisk('wpa2', true, true))
  })
})
