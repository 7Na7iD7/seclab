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
