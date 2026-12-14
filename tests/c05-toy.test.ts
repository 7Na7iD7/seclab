import { describe, expect, it } from 'vitest'
import { dhPublic, factor, modpow, rsaSetup } from '../src/core/c05-toy'

describe('toy rsa', () => {
  it('matches the handout', () => {
    const r = rsaSetup(3n, 11n, 7n)
    expect(r.n).toBe(33n)
    expect(r.phi).toBe(20n)
    expect(r.d).toBe(3n)
    expect(modpow(5n, 7n, 33n)).toBe(14n)
    expect(modpow(14n, 3n, 33n)).toBe(5n)
  })
  it('factors small n', () => {
    expect(factor(33n)).toEqual([3n, 11n])
  })
  it('rejects bad input', () => {
    expect(rsaSetup(4n, 11n, 7n).error).toBeTruthy()
  })
})

describe('dh', () => {
  it('agrees', () => {
    const p = 23n
    const g = 5n
    const A = dhPublic(g, 6n, p)
    const B = dhPublic(g, 15n, p)
    expect(modpow(B, 6n, p)).toBe(modpow(A, 15n, p))
  })
})
