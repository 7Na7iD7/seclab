import { describe, expect, it } from 'vitest'
import { modinv, modpow, rsaParams, rsaTable, trialFactor, dhPublic, dhShared } from '../src/core/c05-rsa'
import { scan } from '../src/core/c05-secrets'
import { validateCert } from '../src/core/c05-tls'

describe('toy rsa', () => {
  it('matches the handout example', () => {
    const r = rsaParams(3n, 11n, 7n)
    expect(r.n).toBe(33n)
    expect(r.phi).toBe(20n)
    expect(r.d).toBe(3n)
    expect(modpow(5n, 7n, 33n)).toBe(14n)
    expect(modpow(14n, 3n, 33n)).toBe(5n)
  })
  it('rejects bad parameters', () => {
    expect(rsaParams(4n, 11n, 7n).errors.length).toBeGreaterThan(0)
    expect(rsaParams(3n, 11n, 5n).errors.length).toBeGreaterThan(0)
  })
  it('round trips every message', () => {
    const rows = rsaTable(33n, 7n, 3n)
    expect(rows.every((x) => x.m === x.back)).toBe(true)
  })
  it('inverse and factoring', () => {
    expect(modinv(7n, 20n)).toBe(3n)
    expect(trialFactor(10403n).factor).toBe(101n)
  })
  it('diffie hellman', () => {
    const a = dhPublic(5n, 6n, 23n)
    const b = dhPublic(5n, 15n, 23n)
    expect(a).toBe(8n)
    expect(b).toBe(19n)
    expect(dhShared(b, 6n, 23n)).toBe(2n)
    expect(dhShared(a, 15n, 23n)).toBe(2n)
  })
})

describe('secrets and tls', () => {
  it('finds secrets', () => {
    const f = scan('const k = "AKIAABCDEFGHIJKLMNOP"\npassword = "hunter2222"\nok = 1')
    expect(f.map((x) => x.rule.id)).toEqual(expect.arrayContaining(['aws', 'kv']))
    expect(scan('const a = 1')).toHaveLength(0)
  })
  it('validates certs', () => {
    expect(validateCert({ expired: false, wrongDomain: false, untrustedCa: false, brokenChain: false }).safe).toBe(true)
    expect(validateCert({ expired: true, wrongDomain: false, untrustedCa: false, brokenChain: false }).safe).toBe(false)
  })
})
