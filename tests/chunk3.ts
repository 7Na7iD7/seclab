describe('idor', () => {
  it('leaks without owner check', () => expect(fetchDoc(102, 'sara', false)).not.toBe('forbidden'))
  it('blocks with owner check', () => expect(fetchDoc(102, 'sara', true)).toBe('forbidden'))
})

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

import { describe, expect, it } from 'vitest'
import { attack, attackAll, open, PRESETS, seal, setup, type Cfg } from '../src/core/cryptoflow'
import { fromUtf8, utf8 } from '../src/core/bytes'

const M = 'PAY 100 TO BOB'
const cfg = (o: Partial<Cfg>): Cfg => ({ enc: 'gcm', auth: 'none', keyEx: 'preshared', pinned: false, seq: false, ...o })

describe('round trip', () => {
  it.each(PRESETS)('$label opens what it sealed', async ({ cfg: c }) => {
    const s = await setup(c)
    const r = await open(s, await seal(s, utf8(M), 1))
    expect(r.ok).toBe(true)
    expect(fromUtf8(r.plain!)).toBe(M)
  })
})

describe('eavesdrop', () => {
  it('only plaintext leaks', async () => {
    expect((await attack(cfg({ enc: 'none' }), M, 'eavesdrop')).verdict).toBe('success')
    expect((await attack(cfg({ enc: 'ctr' }), M, 'eavesdrop')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'gcm' }), M, 'eavesdrop')).verdict).toBe('blocked')
  })
})

describe('tamper', () => {
  it('succeeds without integrity, with ctr alone, and with keyless hash', async () => {
    const a = await attack(cfg({ enc: 'none', auth: 'none' }), M, 'tamper')
    expect(a.verdict).toBe('success')
    expect(a.changed).toBe('PAY 200 TO BOB')
    expect((await attack(cfg({ enc: 'ctr' }), M, 'tamper')).changed).toBe('PAY 200 TO BOB')
    expect((await attack(cfg({ enc: 'ctr', auth: 'hash' }), M, 'tamper')).verdict).toBe('success')
  })
  it('is blocked by hmac, signature and gcm', async () => {
    expect((await attack(cfg({ enc: 'ctr', auth: 'hmac' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'ctr', auth: 'sign' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'gcm' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'none', auth: 'hmac' }), M, 'tamper')).verdict).toBe('blocked')
  })
})

