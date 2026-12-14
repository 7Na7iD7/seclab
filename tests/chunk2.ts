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

import { describe, expect, it } from 'vitest'
import { sha256, hmac, pbkdf2 } from '../src/core/hash'
import { toHex } from '../src/core/bytes'
import { simulate } from '../src/core/c06-integrity'
import { avalanche } from '../src/core/c06-hash'

describe('hash vectors', () => {
  it('sha256 abc', async () => {
    expect(toHex(await sha256('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
  it('rfc4231 hmac', async () => {
    expect(toHex(await hmac('Jefe', 'what do ya want for nothing?'))).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'
    )
  })
  it('pbkdf2 is deterministic and salted', async () => {
    const a = toHex(await pbkdf2('pw', 'salt1', 1000))
    expect(a).toBe(toHex(await pbkdf2('pw', 'salt1', 1000)))
    expect(a).not.toBe(toHex(await pbkdf2('pw', 'salt2', 1000)))
  })
  it('avalanche flips about half', async () => {
    const r = await avalanche('SHA-256', 'amount=100', 3)
    expect(r.ratio).toBeGreaterThan(0.3)
    expect(r.ratio).toBeLessThan(0.7)
  })
  it('hmac rejects forged tag', async () => {
    const o = await simulate({ mech: 'hmac', key: 'k', original: 'amount=100', tampered: 'amount=900', trustedChannel: false })
    expect(o.accepted).toBe(false)
    const c = await simulate({ mech: 'crc', key: '', original: 'amount=100', tampered: 'amount=900', trustedChannel: false })
    expect(c.attackerWins).toBe(true)
  })
})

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

import { describe, expect, it } from 'vitest'
import { defaultPolicy, evaluate, evaluateAll, toggleIn } from '../src/core/c08-access'
import { DB, getGrade, isLeak, login, uiAllows } from '../src/core/c08-idor'
import { JOBS, assess, neededBy, sodCheck } from '../src/core/c08-privilege'

const ctx = { org: true, hour: 10 }

describe('access models', () => {
  const p = defaultPolicy()
  it('student cannot write grades under any model', () => {
    const d = evaluateAll(p, { user: 'ali', res: 'grades', act: 'write', ctx })
    for (const m of Object.keys(d) as (keyof typeof d)[]) expect(d[m].allow).toBe(false)
  })
  it('abac denies teacher write off-hours but rbac allows', () => {
    const q = { user: 'rad', res: 'grades' as const, act: 'write' as const, ctx: { org: true, hour: 22 } }
    expect(evaluate('rbac', p, q).allow).toBe(true)
    expect(evaluate('abac', p, q).allow).toBe(false)
  })
  it('mac uses clearance', () => {
    expect(evaluate('mac', p, { user: 'ali', res: 'grades', act: 'read', ctx }).allow).toBe(false)
    expect(evaluate('mac', p, { user: 'adm', res: 'grades', act: 'read', ctx }).allow).toBe(true)
  })
  it('toggleIn flips', () => {
    expect(toggleIn(['read'], 'write')).toEqual(['read', 'write'])
    expect(toggleIn(['read'], 'read')).toEqual([])
  })
})

describe('idor', () => {
  const s = login('ali', 'pass1234')
  it('rejects bad login', () => expect(login('ali', 'x')).toBeNull())
  it('leaks without owner check and blocks with it', () => {
    const open = getGrade(DB, s, 102, false)
    expect(isLeak(open, s)).toBe(true)
    expect(getGrade(DB, s, 102, true).status).toBe(403)
    expect(getGrade(DB, s, 101, true).status).toBe(200)
    expect(getGrade(DB, null, 101, true).status).toBe(401)
    expect(getGrade(DB, s, 999, true).status).toBe(404)
  })
  it('ui only shows own rows', () => {
    expect(uiAllows(DB, s, 101)).toBe(true)
    expect(uiAllows(DB, s, 102)).toBe(false)
  })
})

describe('privilege', () => {
  it('exact grant is ok, extra is over-privileged, missing is bad', () => {
    const job = JOBS[0]
    const need = neededBy(job)
    expect(assess(job, need).grade).toBe('ok')
    expect(assess(job, [...need, 'users.manage']).excess).toEqual(['users.manage'])
    expect(assess(job, []).grade).toBe('bad')
  })
  it('separation of duties', () => {
    expect(sodCheck({ requester: 'a', approver: 'a', enforce: true, approverCanApprove: true }).ok).toBe(false)
    expect(sodCheck({ requester: 'a', approver: 'b', enforce: true, approverCanApprove: true }).ok).toBe(true)
    expect(sodCheck({ requester: 'a', approver: 'a', enforce: false, approverCanApprove: true }).ok).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { abac, dac, fetchDoc, mac, rbac, type Req } from '../src/core/c08-models'

const base: Req = { role: 'teacher', userId: 't1', action: 'write', owner: 'sara', course: 'sec', assigned: ['sec'], label: 1, clearance: 2, device: 'org', hour: 10 }

describe('models', () => {
  it('rbac gives teacher write', () => expect(rbac(base)).toBe(true))
  it('rbac denies student write', () => expect(rbac({ ...base, role: 'student' })).toBe(false))
  it('abac limits teacher to assigned courses', () => {
    expect(abac(base)).toBe(true)
    expect(abac({ ...base, course: 'other' })).toBe(false)
  })
  it('abac blocks personal device writes', () => expect(abac({ ...base, device: 'personal' })).toBe(false))
  it('mac forbids writing down', () => expect(mac(base)).toBe(false))
  it('dac honors owner', () => {
    expect(dac({ ...base, userId: 'sara' }, [])).toBe(true)
    expect(dac(base, [])).toBe(false)
  })
})

