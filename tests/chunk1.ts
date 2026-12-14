import { describe, expect, it } from 'vitest'
import { DEFAULT_POLICY, FULL_ABAC, TUNED_RBAC, RESOURCES, USERS, decide, findings, fit, intended, matrix, type Ctx, type Policy } from '../src/core/access'

const work: Ctx = { device: 'org', hour: 10 }
const u = (id: string) => USERS.find((x) => x.id === id)!
const r = (id: string) => RESOURCES.find((x) => x.id === id)!
const full: Policy = { ...DEFAULT_POLICY, abac: FULL_ABAC }

describe('ground truth', () => {
  it('students read only their own transcript', () => {
    expect(intended(u('sara'), r('tr-sara'), 'read', work)).toBe(true)
    expect(intended(u('sara'), r('tr-reza'), 'read', work)).toBe(false)
    expect(intended(u('sara'), r('tr-sara'), 'write', work)).toBe(false)
  })
  it('teachers only touch their own course', () => {
    expect(intended(u('karimi'), r('gr-c1'), 'write', work)).toBe(true)
    expect(intended(u('karimi'), r('gr-c2'), 'write', work)).toBe(false)
  })
  it('writes need an org device and night access is for admins only', () => {
    expect(intended(u('karimi'), r('gr-c1'), 'write', { device: 'personal', hour: 10 })).toBe(false)
    expect(intended(u('karimi'), r('gr-c1'), 'read', { device: 'org', hour: 3 })).toBe(false)
    expect(intended(u('omid'), r('log'), 'read', { device: 'org', hour: 3 })).toBe(true)
  })
})

describe('models', () => {
  it('rbac alone lets a student read everyone transcript role-wide and teacher cross courses', () => {
    expect(decide('rbac', DEFAULT_POLICY, u('sara'), r('tr-reza'), 'read', work)).toBe(true)
    expect(decide('rbac', DEFAULT_POLICY, u('karimi'), r('gr-c2'), 'write', work)).toBe(true)
  })
  it('abac fixes both', () => {
    expect(decide('abac', full, u('sara'), r('tr-reza'), 'read', work)).toBe(false)
    expect(decide('abac', full, u('karimi'), r('gr-c2'), 'write', work)).toBe(false)
    expect(decide('abac', full, u('karimi'), r('gr-c1'), 'write', work)).toBe(true)
  })
  it('mac follows read-up and write-equal', () => {
    expect(decide('mac', DEFAULT_POLICY, u('karimi'), r('ex-c1'), 'read', work)).toBe(false)
    expect(decide('mac', DEFAULT_POLICY, u('omid'), r('tr-sara'), 'read', work)).toBe(true)
    expect(decide('mac', DEFAULT_POLICY, u('omid'), r('tr-sara'), 'write', work)).toBe(false)
  })
  it('dac gives the owner everything and grantees only read', () => {
    expect(decide('dac', DEFAULT_POLICY, u('sara'), r('tr-sara'), 'delete', work)).toBe(true)
    expect(decide('dac', DEFAULT_POLICY, u('nasim'), r('tr-sara'), 'write', work)).toBe(false)
  })
})

describe('fit', () => {
  it('full abac matches the intent better than every other model', () => {
    const f = (m: 'dac' | 'mac' | 'rbac' | 'abac', p: Policy) => fit(m, p, work).score
    expect(f('abac', full)).toBeGreaterThan(f('rbac', DEFAULT_POLICY))
    expect(f('abac', full)).toBeGreaterThan(f('mac', DEFAULT_POLICY))
    expect(f('abac', full)).toBeGreaterThan(f('dac', DEFAULT_POLICY))
  })
  it('counts add up', () => {
    const x = fit('rbac', DEFAULT_POLICY, work)
    expect(x.correct + x.over + x.under).toBe(x.total)
    expect(x.over).toBeGreaterThan(0)
  })
  it('full abac on a bloated role table still over-grants, but less than rbac alone', () => {
    expect(fit('abac', full, work).over).toBeGreaterThan(0)
    expect(fit('abac', full, work).over).toBeLessThan(fit('rbac', DEFAULT_POLICY, work).over)
  })
  it('abac on a least-privilege role table matches the intent exactly in every context', () => {
    const p: Policy = { ...DEFAULT_POLICY, rbac: TUNED_RBAC, abac: FULL_ABAC }
    for (const c of [work, { device: 'personal' as const, hour: 10 }, { device: 'org' as const, hour: 3 }]) expect(fit('abac', p, c).score).toBe(1)
  })
  it('finds separation of duty violations for the unconstrained admin role', () => {
    expect(findings('rbac', DEFAULT_POLICY, work).some((x) => x.kind === 'sod' && x.user === 'omid')).toBe(true)
    expect(matrix('abac', full, work).sara['tr-sara'].read.allow).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { ctrCrypt, ecbEncrypt, gcmDecrypt, gcmEncrypt, makeImage } from '../src/core/c04-aead'
import { flipBit, fromHex, fromUtf8, randomBytes, toHex, utf8 } from '../src/core/bytes'

describe('aes-gcm', () => {
  it('round trips', async () => {
    const key = randomBytes(32)
    const iv = randomBytes(12)
    const ct = await gcmEncrypt(key, iv, utf8('مبلغ پرداخت ۱۰۰ هزار تومان'))
    const pt = await gcmDecrypt(key, iv, ct)
    expect(fromUtf8(pt!)).toBe('مبلغ پرداخت ۱۰۰ هزار تومان')
  })
  it('rejects tampered ciphertext and wrong key', async () => {
    const key = randomBytes(16)
    const iv = randomBytes(12)
    const ct = await gcmEncrypt(key, iv, utf8('hello world'))
    expect(await gcmDecrypt(key, iv, flipBit(ct, 3))).toBeNull()
    expect(await gcmDecrypt(randomBytes(16), iv, ct)).toBeNull()
  })
})

describe('aes-ctr', () => {
  it('silently accepts tampering by flipping the same plaintext bit', async () => {
    const key = randomBytes(16)
    const ctr = randomBytes(16)
    const pt = utf8('pay 100')
    const ct = await ctrCrypt(key, ctr, pt)
    const back = await ctrCrypt(key, ctr, flipBit(ct, 0))
    expect(back[0]).toBe(pt[0] ^ 0x80)
    expect(toHex(back.subarray(1))).toBe(toHex(pt.subarray(1)))
  })
  it('counter reuse leaks xor of plaintexts', async () => {
    const key = randomBytes(16)
    const ctr = randomBytes(16)
    const p1 = utf8('attack at dawn!!')
    const p2 = utf8('retreat at noon!')
    const c1 = await ctrCrypt(key, ctr, p1)
    const c2 = await ctrCrypt(key, ctr, p2)
    for (let i = 0; i < 16; i++) expect(c1[i] ^ c2[i]).toBe(p1[i] ^ p2[i])
  })
})

describe('ecb emulation', () => {
  it('matches the FIPS-197 vector', async () => {
    const key = fromHex('000102030405060708090a0b0c0d0e0f')
    const out = await ecbEncrypt(key, fromHex('00112233445566778899aabbccddeeff'))
    expect(toHex(out)).toBe('69c4e0d86a7b0430d8cdb78070b4c55a')
  })
  it('maps equal blocks to equal ciphertext blocks', async () => {
    const key = randomBytes(16)
    const out = await ecbEncrypt(key, new Uint8Array(48))
    expect(toHex(out.subarray(0, 16))).toBe(toHex(out.subarray(16, 32)))
    expect(toHex(out.subarray(16, 32))).toBe(toHex(out.subarray(32, 48)))
  })
  it('builds an image of the requested size', () => {
    expect(makeImage(48, 32)).toHaveLength(48 * 32)
  })
})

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

