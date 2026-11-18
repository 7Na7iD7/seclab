const enc = new TextEncoder()
const dec = new TextDecoder()

export const utf8 = (s: string): Uint8Array => enc.encode(s)

export const fromUtf8 = (b: Uint8Array): string => dec.decode(b)

export const toHex = (b: Uint8Array | ArrayBuffer): string =>
  Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('')

export const fromHex = (h: string): Uint8Array => {
  const clean = h.replace(/[^0-9a-f]/gi, '')
  const out = new Uint8Array(Math.floor(clean.length / 2))
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return out
}

export const toB64 = (b: Uint8Array | ArrayBuffer): string => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b)
  let s = ''
  for (const x of u) s += String.fromCharCode(x)
  return btoa(s)
}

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
