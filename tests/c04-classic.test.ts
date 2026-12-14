import { describe, expect, it } from 'vitest'
import { bestShift, caesar, lcg } from '../src/core/c04-classic'

describe('caesar', () => {
  it('encrypts HELLO with k=3', () => {
    expect(caesar('HELLO', 3)).toBe('KHOOR')
    expect(caesar('KHOOR', -3)).toBe('HELLO')
  })
  it('finds shift', () => {
    expect(bestShift(caesar('THE SECURITY OF A SYSTEM RESTS ON THE KEY', 7))).toBe(7)
  })
})

describe('lcg', () => {
  it('is deterministic', () => {
    expect(lcg(5)()).toBe(lcg(5)())
  })
})
