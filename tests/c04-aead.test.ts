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
