export const fromB64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const toBin = (b: Uint8Array | number, width = 8): string =>
  typeof b === 'number' ? b.toString(2).padStart(width, '0') : Array.from(b, (x) => x.toString(2).padStart(8, '0')).join('')

export const concat = (...parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

export const xor = (a: Uint8Array, b: Uint8Array): Uint8Array => {
  const out = new Uint8Array(a.length)
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i % b.length]
  return out
}

export const constantTimeEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  let diff = a.length ^ b.length
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}

export const randomBytes = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n))

export const flipBit = (b: Uint8Array, bit: number): Uint8Array => {
  const out = b.slice()
  const i = Math.floor(bit / 8) % out.length
  out[i] ^= 1 << (7 - (bit % 8))
  return out
}

export const hamming = (a: Uint8Array, b: Uint8Array): number => {
  let n = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    let x = a[i] ^ b[i]
    while (x) {
      n += x & 1
      x >>= 1
    }
  }
  return n
}

export const buf = (u: Uint8Array): ArrayBuffer => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer

import { buf, concat } from './bytes'

const subtle = () => globalThis.crypto.subtle

export const gcmEncrypt = async (key: Uint8Array, iv: Uint8Array, data: Uint8Array): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(key), 'AES-GCM', false, ['encrypt'])
  return new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: buf(iv) }, k, buf(data)))
}

export const gcmDecrypt = async (key: Uint8Array, iv: Uint8Array, data: Uint8Array): Promise<Uint8Array | null> => {
  try {
    const k = await subtle().importKey('raw', buf(key), 'AES-GCM', false, ['decrypt'])
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: buf(iv) }, k, buf(data)))
  } catch {
    return null
  }
}

export const ctrCrypt = async (key: Uint8Array, counter: Uint8Array, data: Uint8Array): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(key), 'AES-CTR', false, ['encrypt'])
  return new Uint8Array(await subtle().encrypt({ name: 'AES-CTR', counter: buf(counter), length: 64 }, k, buf(data)))
}

export const ecbEncrypt = async (key: Uint8Array, data: Uint8Array): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(key), 'AES-CBC', false, ['encrypt'])
  const iv = new Uint8Array(16)
  const blocks: Uint8Array[] = []
  for (let i = 0; i < data.length; i += 16) {
    const block = new Uint8Array(16)
    block.set(data.subarray(i, i + 16))
    const out = new Uint8Array(await subtle().encrypt({ name: 'AES-CBC', iv: buf(iv) }, k, buf(block)))
    blocks.push(out.subarray(0, 16))
  }
  return concat(...blocks)
}

export const makeImage = (w: number, h: number): Uint8Array => {
  const img = new Uint8Array(w * h)
  const cx = w / 2
  const cy = h / 2
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx + 0.5, (y - cy + 0.5) * 1.15)
      const ring = d < h * 0.42 && d > h * 0.28
      const core = Math.abs(x - cx + 0.5) < 4 && Math.abs(y - cy + 0.5) < 4
      img[y * w + x] = ring || core ? 220 : 35
    }
  return img
}

export const caesar = (text: string, k: number): string =>
  text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97
    return String.fromCharCode(((((ch.charCodeAt(0) - base + k) % 26) + 26) % 26) + base)
  })

const FREQ = 'ETAOINSHRDLU'

export const englishScore = (s: string): number => {
  let n = 0
  for (const ch of s.toUpperCase()) {
    const i = FREQ.indexOf(ch)
    if (i >= 0) n += FREQ.length - i
  }
  return n
}

export const bestShift = (cipher: string): number => {
  let best = 0
  let score = -1
  for (let k = 0; k < 26; k++) {
    const s = englishScore(caesar(cipher, -k))
    if (s > score) {
      score = s
      best = k
    }
  }
  return best
}

export const lcg = (seed: number) => {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s
  }
}

export const keyspaceSeconds = (bits: number, guessesPerSecond = 1e12): number => Math.pow(2, bits) / 2 / guessesPerSecond

export const modpow = (base: bigint, exp: bigint, mod: bigint): bigint => {
  if (mod === 1n) return 0n
  let r = 1n
  let b = ((base % mod) + mod) % mod
  let e = exp
  while (e > 0n) {
    if (e & 1n) r = (r * b) % mod
    b = (b * b) % mod
    e >>= 1n
  }
  return r
}

export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))

export const modinv = (a: bigint, m: bigint): bigint | null => {
  let [r0, r1] = [((a % m) + m) % m, m]
  let [s0, s1] = [1n, 0n]
  while (r1 !== 0n) {
    const q = r0 / r1
    ;[r0, r1] = [r1, r0 - q * r1]
    ;[s0, s1] = [s1, s0 - q * s1]
  }
  return r0 === 1n ? ((s0 % m) + m) % m : null
}

export const isPrime = (n: bigint): boolean => {
  if (n < 2n) return false
  if (n < 4n) return true
  if (n % 2n === 0n) return false
  for (let i = 3n; i * i <= n; i += 2n) if (n % i === 0n) return false
  return true
}

export type RsaParams = {
  p: bigint
  q: bigint
  e: bigint
  n: bigint
  phi: bigint
  d: bigint | null
  errors: string[]
}

export const rsaParams = (p: bigint, q: bigint, e: bigint): RsaParams => {
  const errors: string[] = []
  if (!isPrime(p)) errors.push('p عدد اول نیست')
  if (!isPrime(q)) errors.push('q عدد اول نیست')
  if (p === q) errors.push('p و q باید متفاوت باشند')
  const n = p * q
  const phi = (p - 1n) * (q - 1n)
  if (e <= 1n || e >= phi) errors.push('باید ۱ < e < φ(n) باشد')
  else if (gcd(e, phi) !== 1n) errors.push('e باید نسبت به φ(n) اول باشد')
  const d = errors.length ? null : modinv(e, phi)
  return { p, q, e, n, phi, d, errors }
}

