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
