import { describe, expect, it } from 'vitest'
import { utf8 } from '../src/core/bytes'
import { entropyBits, policyChecks, totp } from '../src/core/c07-auth'

describe('totp', () => {
  it('matches RFC 6238 vector', async () => {
    const k = utf8('12345678901234567890')
    expect(await totp(k, 59, 8)).toBe('94287082')
    expect(await totp(k, 1111111109, 8)).toBe('07081804')
  })
  it('is stable within a step', async () => {
    const k = utf8('12345678901234567890')
    expect(await totp(k, 60)).toBe(await totp(k, 89))
  })
})

describe('policy', () => {
  it('flags common passwords', () => {
    expect(policyChecks('password', 'ali').find((c) => c.id === 'common')?.ok).toBe(false)
  })
  it('accepts a passphrase', () => {
    expect(policyChecks('blue-horse-staple-battery', 'ali').every((c) => c.ok)).toBe(true)
  })
  it('entropy grows with length', () => {
    expect(entropyBits('abcdefgh')).toBeLessThan(entropyBits('abcdefghij'))
  })
})
