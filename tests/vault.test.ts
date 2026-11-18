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
