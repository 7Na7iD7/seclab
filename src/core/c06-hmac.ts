import { hmac } from './hash'
import { constantTimeEqual, fromHex, toHex } from './bytes'

export const makeTag = async (key: string, message: string): Promise<string> => toHex(await hmac(key, message))

export const verifyTag = async (key: string, message: string, tagHex: string): Promise<boolean> => {
  const expected = await hmac(key, message)
  return constantTimeEqual(expected, fromHex(tagHex))
}

export const leadingMatch = (a: string, b: string): number => {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return i
}

export const parseAmount = (message: string): number | null => {
  const m = /amount\s*=\s*(\d+)/i.exec(message)
  return m ? Number(m[1]) : null
}
