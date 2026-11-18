import { pbkdf2, sha256 } from './hash'
import { randomBytes, toHex, utf8 } from './bytes'

export const MAX_ITER = 600000

export const clampIter = (n: number): number => Math.max(1, Math.min(MAX_ITER, Math.floor(n) || 1))

export const timePbkdf2 = async (password: string, iterations: number): Promise<number> => {
  const salt = randomBytes(16)
  const t0 = performance.now()
  await pbkdf2(password, salt, clampIter(iterations))
  return performance.now() - t0
}

export const timeSha256 = async (password: string, rounds = 400): Promise<number> => {
  const t0 = performance.now()
  for (let i = 0; i < rounds; i++) await sha256(password + i)
  return (performance.now() - t0) / rounds
}

export const guessesPerSecond = (msPerGuess: number, parallel = 1): number => (msPerGuess > 0 ? (1000 / msPerGuess) * parallel : Infinity)

export const keyspace = (alphabet: number, length: number): number => Math.pow(alphabet, length)

export const secondsToExhaust = (space: number, rate: number): number => (rate > 0 ? space / rate : Infinity)

export const makeVerifier = async (password: string, salt: Uint8Array, iterations: number, pepper = ''): Promise<string> =>
  toHex(await pbkdf2(password + pepper, salt, clampIter(iterations)))

export const unsaltedHash = async (password: string): Promise<string> => toHex(await sha256(password))

export const saltedHash = async (password: string, salt: Uint8Array): Promise<string> => toHex(await sha256(toHex(salt) + password))

export const ALGORITHMS = [
  { name: 'Argon2id', kind: 'حافظه‌سخت و تنظیم‌پذیر', note: 'گزینهٔ مدرن؛ هزینهٔ زمان و حافظه را تنظیم می‌کنید', browser: false },
  { name: 'scrypt', kind: 'حافظه‌سخت', note: 'هزینهٔ پردازش و حافظه را بالا می‌برد', browser: false },
  { name: 'bcrypt', kind: 'کند و تنظیم‌پذیر', note: 'پارامتر هزینه (work factor) دارد', browser: false },
  { name: 'PBKDF2', kind: 'تکرار HMAC', note: 'در مرورگر (WebCrypto) در دسترس است؛ تعداد تکرار باید بالا باشد', browser: true }
]
