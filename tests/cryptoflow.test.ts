import { describe, expect, it } from 'vitest'
import { attack, attackAll, open, PRESETS, seal, setup, type Cfg } from '../src/core/cryptoflow'
import { fromUtf8, utf8 } from '../src/core/bytes'

const M = 'PAY 100 TO BOB'
const cfg = (o: Partial<Cfg>): Cfg => ({ enc: 'gcm', auth: 'none', keyEx: 'preshared', pinned: false, seq: false, ...o })

describe('round trip', () => {
  it.each(PRESETS)('$label opens what it sealed', async ({ cfg: c }) => {
    const s = await setup(c)
    const r = await open(s, await seal(s, utf8(M), 1))
    expect(r.ok).toBe(true)
    expect(fromUtf8(r.plain!)).toBe(M)
  })
})

describe('eavesdrop', () => {
  it('only plaintext leaks', async () => {
    expect((await attack(cfg({ enc: 'none' }), M, 'eavesdrop')).verdict).toBe('success')
    expect((await attack(cfg({ enc: 'ctr' }), M, 'eavesdrop')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'gcm' }), M, 'eavesdrop')).verdict).toBe('blocked')
  })
})

describe('tamper', () => {
  it('succeeds without integrity, with ctr alone, and with keyless hash', async () => {
    const a = await attack(cfg({ enc: 'none', auth: 'none' }), M, 'tamper')
    expect(a.verdict).toBe('success')
    expect(a.changed).toBe('PAY 200 TO BOB')
    expect((await attack(cfg({ enc: 'ctr' }), M, 'tamper')).changed).toBe('PAY 200 TO BOB')
    expect((await attack(cfg({ enc: 'ctr', auth: 'hash' }), M, 'tamper')).verdict).toBe('success')
  })
  it('is blocked by hmac, signature and gcm', async () => {
    expect((await attack(cfg({ enc: 'ctr', auth: 'hmac' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'ctr', auth: 'sign' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'gcm' }), M, 'tamper')).verdict).toBe('blocked')
    expect((await attack(cfg({ enc: 'none', auth: 'hmac' }), M, 'tamper')).verdict).toBe('blocked')
  })
})

describe('replay', () => {
  it('needs a sequence number', async () => {
    expect((await attack(cfg({ enc: 'gcm', seq: false }), M, 'replay')).verdict).toBe('success')
    expect((await attack(cfg({ enc: 'gcm', seq: true }), M, 'replay')).verdict).toBe('blocked')
  })
})

describe('mitm', () => {
  it('not applicable with a preshared key', async () => {
    expect((await attack(cfg({ keyEx: 'preshared' }), M, 'mitm')).verdict).toBe('na')
  })
  it('works on unauthenticated ecdh and fails when pinned', async () => {
    expect((await attack(cfg({ keyEx: 'ecdh' }), M, 'mitm')).verdict).toBe('success')
    expect((await attack(cfg({ keyEx: 'ecdh', pinned: true }), M, 'mitm')).verdict).toBe('blocked')
  })
})

describe('full stack', () => {
  it('blocks every applicable attack', async () => {
    const full = PRESETS.find((p) => p.id === 'full')!.cfg
    const r = await attackAll(full, M)
    expect(r.every((x) => x.verdict !== 'success')).toBe(true)
  })
  it('plaintext loses to every attack', async () => {
    const r = await attackAll(PRESETS[0].cfg, M)
    expect(r.filter((x) => x.verdict === 'success').length).toBe(3)
  })
})
