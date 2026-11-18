import { crc32, hmac, sha256, simpleChecksum } from './hash'
import { toHex, utf8 } from './bytes'

export type Mech = 'checksum' | 'crc' | 'hash' | 'hmac'

export const compute = async (mech: Mech, key: string, msg: string): Promise<string> => {
  if (mech === 'checksum') return simpleChecksum(msg).toString(16).padStart(4, '0')
  if (mech === 'crc') return crc32(msg).toString(16).padStart(8, '0')
  if (mech === 'hash') return toHex(await sha256(msg))
  return toHex(await hmac(utf8(key), msg))
}

export type Attack = {
  mech: Mech
  key: string
  original: string
  tampered: string
  trustedChannel: boolean
}

export type Outcome = {
  originalTag: string
  forgedTag: string
  receivedTag: string
  expectedTag: string
  accepted: boolean
  changed: boolean
  attackerWins: boolean
}

export const simulate = async (a: Attack): Promise<Outcome> => {
  const originalTag = await compute(a.mech, a.key, a.original)
  const forgedTag = await compute(a.mech, a.mech === 'hmac' ? 'attacker-guess' : '', a.tampered)
  const protectedTag = a.mech === 'hmac' || a.trustedChannel
  const receivedTag = protectedTag ? originalTag : forgedTag
  const expectedTag = await compute(a.mech, a.key, a.tampered)
  const accepted = receivedTag === expectedTag
  const changed = a.original !== a.tampered
  return { originalTag, forgedTag, receivedTag, expectedTag, accepted, changed, attackerWins: accepted && changed }
}
