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
