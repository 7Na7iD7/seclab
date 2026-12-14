import { sha } from './hash'
import { flipBit, hamming, toHex, toBin, utf8 } from './bytes'

export type HashAlgo = 'SHA-1' | 'SHA-256' | 'SHA-512'

export const ALGOS: HashAlgo[] = ['SHA-1', 'SHA-256', 'SHA-512']

export const algoBits = (a: HashAlgo): number => ({ 'SHA-1': 160, 'SHA-256': 256, 'SHA-512': 512 })[a]

export const digestAll = async (text: string): Promise<Record<HashAlgo, string>> => {
  const out = {} as Record<HashAlgo, string>
  for (const a of ALGOS) out[a] = toHex(await sha(a, text))
  return out
}

export type Avalanche = {
  before: string
  after: string
  diff: boolean[]
  changed: number
  total: number
  ratio: number
}

export const avalanche = async (algo: HashAlgo, text: string, bit: number): Promise<Avalanche> => {
  const a = utf8(text)
  const b = a.length ? flipBit(a, bit) : new Uint8Array([1])
  const [h1, h2] = await Promise.all([sha(algo, a), sha(algo, b)])
  const x = toBin(h1)
  const y = toBin(h2)
  const diff = x.split('').map((c, i) => c !== y[i])
  const changed = hamming(h1, h2)
  return { before: toHex(h1), after: toHex(h2), diff, changed, total: h1.length * 8, ratio: changed / (h1.length * 8) }
}

export const bitCount = (text: string): number => utf8(text).length * 8
