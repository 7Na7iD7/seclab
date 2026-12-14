import { buf, concat, utf8 } from './bytes'

const subtle = () => globalThis.crypto.subtle

type Data = Uint8Array | string

const bytes = (d: Data): Uint8Array => (typeof d === 'string' ? utf8(d) : d)

export const sha = async (algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', data: Data): Promise<Uint8Array> =>
  new Uint8Array(await subtle().digest(algo, buf(bytes(data))))

export const sha256 = (data: Data): Promise<Uint8Array> => sha('SHA-256', data)

export const hmac = async (
  key: Data,
  data: Data,
  hash: 'SHA-1' | 'SHA-256' | 'SHA-512' = 'SHA-256'
): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(bytes(key)), { name: 'HMAC', hash }, false, ['sign'])
  return new Uint8Array(await subtle().sign('HMAC', k, buf(bytes(data))))
}

export const pbkdf2 = async (
  password: Data,
  salt: Data,
  iterations: number,
  bits = 256,
  hash: 'SHA-256' | 'SHA-512' = 'SHA-256'
): Promise<Uint8Array> => {
  const k = await subtle().importKey('raw', buf(bytes(password)), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(
    await subtle().deriveBits({ name: 'PBKDF2', hash, salt: buf(bytes(salt)), iterations }, k, bits)
  )
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

export const crc32 = (data: Data): number => {
  const b = bytes(data)
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export const simpleChecksum = (data: Data): number => {
  const b = bytes(data)
  let s = 0
  for (const x of b) s = (s + x) & 0xffff
  return s
}

export const concatBytes = concat
