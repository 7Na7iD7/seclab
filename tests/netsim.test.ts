import { describe, expect, it } from 'vitest'
import { buildPreset, defaultFlows, matchRule, objectives, route, simulate } from '../src/core/netsim'

const run = (id: string) => {
  const t = buildPreset(id)
  return { t, r: simulate(t, defaultFlows(t)) }
}

describe('routing', () => {
  it('finds a path through the switch', () => {
    const t = buildPreset('flat')
    expect(route(t, 'atk', 'db')).toEqual(['atk', 'net', 'sw', 'db'])
  })
  it('returns null without a route', () => {
    const t = buildPreset('flat')
    t.links = t.links.filter(([a, b]) => !(a === 'sw' && b === 'db'))
    expect(route(t, 'atk', 'db')).toBeNull()
  })
})

describe('rules', () => {
  it('uses the first matching rule', () => {
    const rules = [
      { id: 'a', action: 'deny' as const, from: '*', to: 'web', port: 443 },
      { id: 'b', action: 'allow' as const, from: '*', to: 'web', port: 443 }
    ]
    expect(matchRule(rules, 'x', 'web', 443)?.id).toBe('a')
    expect(matchRule(rules, 'x', 'web', 22)).toBeUndefined()
  })
})

describe('flat network', () => {
  const { t, r } = run('flat')
  it('is fully compromised and leaks data', () => {
    expect(r.compromisedAt.web).toBeDefined()
    expect(r.compromisedAt.db).toBeDefined()
    expect(r.leaked).toBe(true)
  })
  it('suffers a drop in availability under flood', () => {
    expect(r.availability).toBeLessThan(0.9)
  })
  it('fails the objectives', () => {
    expect(objectives(t, r).filter((o) => o.ok).length).toBeLessThan(3)
  })
})

describe('open firewall', () => {
  it('changes nothing by itself', () => {
    const { r } = run('open-fw')
    expect(r.compromisedAt.web).toBeDefined()
    expect(r.leaked).toBe(true)
  })
})

describe('hardened', () => {
  const { t, r } = run('hardened')
  it('blocks the intrusion and exfiltration', () => {
    expect(r.compromisedAt.web).toBeUndefined()
    expect(r.leaked).toBe(false)
  })
  it('keeps legitimate traffic available', () => {
    expect(r.availability).toBeGreaterThanOrEqual(0.9)
  })
  it('raises alerts and passes all objectives', () => {
    expect(r.alerts.length).toBeGreaterThan(0)
    expect(objectives(t, r).every((o) => o.ok)).toBe(true)
  })
  it('is deterministic', () => {
    expect(simulate(t, defaultFlows(t)).availability).toBe(r.availability)
  })
})

describe('rate limit only', () => {
  it('stops brute force but not an exploit', () => {
    const t = buildPreset('open-fw')
    const fw = t.nodes.find((n) => n.id === 'fw')!
    fw.rateLimit = 2
    const flows = defaultFlows(t).filter((f) => f.kind === 'brute')
    expect(simulate(t, flows).compromisedAt.web).toBeUndefined()
    const ex = defaultFlows(t).filter((f) => f.kind === 'exploit')
    expect(simulate(t, ex).compromisedAt.web).toBeDefined()
  })
  it('stops exfil with a deny-egress rule even after compromise', () => {
    const t = buildPreset('open-fw')
    const fw = t.nodes.find((n) => n.id === 'fw')!
    fw.rules = [{ id: 'x', action: 'deny', from: 'db', to: 'atk', port: 0 }]
    expect(simulate(t, defaultFlows(t)).leaked).toBe(false)
  })
})
