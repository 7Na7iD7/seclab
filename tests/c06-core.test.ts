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
