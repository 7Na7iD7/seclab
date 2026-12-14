describe('replay', () => {
  it('needs a sequence number', async () => {
    expect((await attack(cfg({ enc: 'gcm', seq: false }), M, 'replay')).verdict).toBe('success')
    expect((await attack(cfg({ enc: 'gcm', seq: true }), M, 'replay')).verdict).toBe('blocked')
  })
})

describe('mitm', () => {
  it('not applicable with a preshared key', async () => {
    expect((await attack(cfg({ keyEx: 'preshared' }), M, 'mitm')).verdict).toBe('na')
  })
  it('works on unauthenticated ecdh and fails when pinned', async () => {
    expect((await attack(cfg({ keyEx: 'ecdh' }), M, 'mitm')).verdict).toBe('success')
    expect((await attack(cfg({ keyEx: 'ecdh', pinned: true }), M, 'mitm')).verdict).toBe('blocked')
  })
})

describe('full stack', () => {
  it('blocks every applicable attack', async () => {
    const full = PRESETS.find((p) => p.id === 'full')!.cfg
    const r = await attackAll(full, M)
    expect(r.every((x) => x.verdict !== 'success')).toBe(true)
  })
  it('plaintext loses to every attack', async () => {
    const r = await attackAll(PRESETS[0].cfg, M)
    expect(r.filter((x) => x.verdict === 'success').length).toBe(3)
  })
})

import { describe, expect, it } from 'vitest'
import { DEFAULT_PLAN, RULES, detect, makeLog, ransomRestore, respond, type Plan } from '../src/core/ir'

const log = makeLog()
const all = RULES.map((r) => r.id)
const plan = (o: Partial<Plan>): Plan => ({ ...DEFAULT_PLAN, ...o })

describe('log', () => {
  it('is deterministic and contains the campaign', () => {
    expect(makeLog(7)).toEqual(makeLog(7))
    expect(log.filter((e) => e.evil).some((e) => e.kind === 'export' && (e.mb ?? 0) > 100)).toBe(true)
    expect(log.every((e, i) => i === 0 || log[i - 1].t <= e.t)).toBe(true)
  })
})

describe('detection', () => {
  it('without rules nothing is seen', () => {
    const o = respond(log, plan({}))
    expect(o.detectedAt).toBeNull()
    expect(o.exfilMb).toBe(520)
    expect(o.persisted).toBe(true)
  })
  it('brute force rule fires early and without false positives', () => {
    const a = detect(log, ['brute'])
    expect(a.length).toBe(1)
    expect(a[0].ev.evil).toBe(true)
    expect(a[0].t).toBeLessThan(135)
  })
  it('bulk export alert is late', () => {
    const a = detect(log, ['bulk'])
    expect(a[0].t).toBeGreaterThanOrEqual(151)
  })
})

describe('response', () => {
  it('auto containment on the brute rule stops the attacker before login', () => {
    const o = respond(log, plan({ rules: ['brute'], containment: 'auto' }))
    expect(o.attackerStopped).toBe(true)
    expect(o.exfilMb).toBe(0)
    expect(o.persisted).toBe(false)
  })
  it('manual containment after the bulk alert is too late to prevent loss', () => {
    const o = respond(log, plan({ rules: ['bulk'], containment: 'manual', analystDelay: 30 }))
    expect(o.exfilMb).toBe(520)
  })
  it('all rules with a fast analyst beat only late rules', () => {
    const fast = respond(log, plan({ rules: all, containment: 'manual', analystDelay: 5 }))
    const late = respond(log, plan({ rules: ['bulk'], containment: 'manual', analystDelay: 5 }))
    expect(fast.exfilMb).toBeLessThanOrEqual(late.exfilMb)
    expect(fast.dwell!).toBeLessThan(late.dwell!)
  })
  it('remote logs preserve evidence', () => {
    expect(respond(log, plan({ rules: [] })).evidenceLost).toBe(true)
    expect(respond(log, plan({ rules: [], logsRemote: true })).evidenceLost).toBe(false)
  })
})

describe('ransomware recovery', () => {
  const b = { intervalH: 24, offline: false, tested: false, sizeGb: 500, speedGbH: 100 }
  it('connected backups die with the servers', () => expect(ransomRestore(b).ok).toBe(false))
  it('offline and tested backups recover faster', () => {
    const a = ransomRestore({ ...b, offline: true })
    const c = ransomRestore({ ...b, offline: true, tested: true })
    expect(a.ok && c.ok).toBe(true)
    expect(c.rtoH).toBeLessThan(a.rtoH)
    expect(c.rpoH).toBe(24)
  })
})

import { describe, expect, it } from 'vitest'
import { ATTACKS, CONTROLS, evaluate, recommend, stageBlock } from '../src/core/killchain'

const atk = (id: string) => ATTACKS.find((a) => a.id === id)!

describe('kill chain', () => {
  it('every attack succeeds without defenses', () => {
    for (const a of ATTACKS) {
      const e = evaluate(a, [])
      expect(e.success).toBe(1)
      expect(e.outcome).toBe('breach')
      expect(e.stoppedAt).toBeNull()
    }
  })
  it('adding a control never raises success', () => {
    for (const a of ATTACKS) {
      let prev = 1
      const ids: string[] = []
      for (const c of CONTROLS) {
        ids.push(c.id)
        const s = evaluate(a, ids).success
        expect(s).toBeLessThanOrEqual(prev + 1e-12)
        prev = s
      }
    }
  })
  it('matching control stops matching attack', () => {
    expect(evaluate(atk('mitm'), ['tls']).outcome).toBe('stopped')
    expect(evaluate(atk('ddos'), ['cdn']).stoppedAt).toBe('delivery')
    expect(evaluate(atk('spray'), ['mfa', 'lockout']).outcome).toBe('stopped')
    expect(evaluate(atk('ransomware'), ['backup']).stoppedAt).toBe('impact')
  })
  it('unrelated control does nothing', () => {
    expect(evaluate(atk('mitm'), ['backup']).success).toBe(1)
  })
  it('empty stage has zero block', () => {
    expect(stageBlock([], CONTROLS)).toBe(0)
  })
  it('recommend respects budget and beats nothing', () => {
    const r = recommend(atk('ransomware'), 60)
    expect(r.cost).toBeLessThanOrEqual(60)
    expect(r.success).toBeLessThan(1)
    expect(recommend(atk('ransomware'), 0).ids).toEqual([])
  })
  it('detection grows with monitoring controls', () => {
    expect(evaluate(atk('worm'), []).detect).toBe(0)
    expect(evaluate(atk('worm'), ['ids', 'edr']).detect).toBeGreaterThan(0.7)
  })
})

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

