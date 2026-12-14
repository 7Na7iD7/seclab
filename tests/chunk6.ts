describe('present timer', () => {
  it('formats clock', () => {
    expect(fmtClock(0)).toBe('00:00')
    expect(fmtClock(65_000)).toBe('01:05')
    expect(fmtClock(-125_000)).toBe('02:05')
  })
  it('accumulates elapsed across pause', () => {
    const s = usePresent.getState()
    s.reset()
    expect(elapsedMs({ running: true, startedAt: 1000, base: 500 }, 4000)).toBe(3500)
    expect(elapsedMs({ running: false, startedAt: 1000, base: 500 }, 4000)).toBe(500)
  })
  it('start and pause keep base', () => {
    const s = usePresent.getState()
    s.reset()
    s.start()
    expect(usePresent.getState().running).toBe(true)
    s.pause()
    expect(usePresent.getState().running).toBe(false)
    expect(usePresent.getState().base).toBeGreaterThanOrEqual(0)
    s.reset()
    expect(usePresent.getState().base).toBe(0)
  })
})

describe('deck notes', () => {
  it('builds intro, slides and quiz with unique keys', () => {
    const ch = CHAPTERS[0]
    const items = deckItems(ch)
    expect(items.length).toBe(ch.slides.length + 2)
    const keys = items.map((it) => noteKey(ch.n, it))
    expect(new Set(keys).size).toBe(keys.length)
    items.forEach((it) => expect(suggestedNotes(ch, it).length).toBeGreaterThan(0))
  })
})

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

import { describe, expect, it } from 'vitest'
import { useStore } from '../src/app/store'
import { usePrefs } from '../src/app/prefs'
import { parse } from '../src/app/router'

describe('settings store', () => {
  it('imports by merging and keeping best scores', () => {
    const s = useStore.getState()
    s.clear('all')
    s.setBest('c1', 70)
    s.importData({ visited: { '1.a': 1 }, best: { c1: 50, c2: 90 }, notes: { '1.a': 'x' } })
    const n = useStore.getState()
    expect(n.best).toEqual({ c1: 70, c2: 90 })
    expect(n.visited['1.a']).toBe(1)
    expect(n.notes['1.a']).toBe('x')
  })
  it('clears selectively', () => {
    const s = useStore.getState()
    s.importData({ visited: { a: 1 }, best: { c1: 1 }, notes: { a: 'n' } })
    s.clear('notes')
    expect(useStore.getState().notes).toEqual({})
    expect(Object.keys(useStore.getState().visited).length).toBeGreaterThan(0)
    s.clear('progress')
    expect(useStore.getState().best).toEqual({})
  })
  it('prefs reset restores defaults', () => {
    const p = usePrefs.getState()
    p.setLimit(45)
    p.setFontScale(2)
    usePrefs.getState().reset()
    expect(usePrefs.getState().limit).toBe(15)
    expect(usePrefs.getState().fontScale).toBe(1)
    expect(usePrefs.getState().themeMode).toBe('auto')
  })
  it('routes settings', () => {
    expect(parse('#/settings')).toEqual({ name: 'settings' })
  })
})

import { describe, expect, it } from 'vitest'
import { DICT_SIZE, FACTORS, STAFF, THREATS, crack, mfaBlocks, rankOf, rateFor, type Setup } from '../src/core/vault'

const base: Setup = { scheme: 'salted', iterations: 100000, cost: 12, power: 'gpu' }

describe('dictionary', () => {
  it('ranks common passwords early and unknown ones not at all', () => {
    expect(rankOf('123456')).toBe(1)
    expect(rankOf('password')).toBeLessThan(100)
    expect(rankOf('x7#Qm9!vLp2$')).toBeNull()
    expect(DICT_SIZE).toBeGreaterThan(5000)
  })
  it('finds patterned passwords', () => {
    expect(rankOf('Navid@1402')).not.toBeNull()
    expect(rankOf('Kurdistan2024!')).toBeNull()
  })
})

describe('cost', () => {
  it('plain text is instant', () => expect(crack('anything', { ...base, scheme: 'plain' }).seconds).toBe(0))
  it('unsalted tables crack dictionary words instantly', () => {
    const r = crack('password', { ...base, scheme: 'sha' })
    expect(r.via).toBe('table')
    expect(r.seconds).toBe(0)
  })
  it('pbkdf2 and slow hashes lower the rate', () => {
    expect(rateFor({ ...base, scheme: 'pbkdf2', iterations: 100000 })).toBe(1e5)
    expect(rateFor({ ...base, scheme: 'slow' })).toBeLessThan(2e4)
    expect(rateFor({ ...base, scheme: 'salted' })).toBe(1e10)
  })
  it('long random passwords survive a gpu on salted sha for centuries', () => {
    const r = crack('Zm4!kR8@tY1&uJ6#', base)
    expect(r.via).toBe('brute')
    expect(r.seconds).toBeGreaterThan(3.2e9 * 10)
  })
  it('more iterations never make it faster', () => {
    const a = crack('Kurdistan2024!', { ...base, scheme: 'pbkdf2', iterations: 1000 }).seconds
    const b = crack('Kurdistan2024!', { ...base, scheme: 'pbkdf2', iterations: 100000 }).seconds
    expect(b).toBeGreaterThan(a)
  })
  it('staff list has a mix of broken and surviving accounts', () => {
    const t = STAFF.map((s) => crack(s.pw, base).seconds)
    expect(t.filter((x) => x < 3600).length).toBeGreaterThan(3)
    expect(t.filter((x) => x > 3.15e7).length).toBeGreaterThan(2)
  })
})

describe('mfa', () => {
  it('fido blocks everything and password only blocks nothing', () => {
    for (const t of THREATS) {
      expect(mfaBlocks('fido', t.id)).toBe(true)
      expect(mfaBlocks('none', t.id)).toBe(false)
    }
  })
  it('sms loses to relay and simswap while totp loses only to relay', () => {
    expect(mfaBlocks('sms', 'simswap')).toBe(false)
    expect(mfaBlocks('totp', 'simswap')).toBe(true)
    expect(mfaBlocks('totp', 'relay')).toBe(false)
    expect(FACTORS.length).toBe(4)
  })
})
