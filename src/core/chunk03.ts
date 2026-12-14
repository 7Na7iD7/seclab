export const rsaTable = (n: bigint, e: bigint, d: bigint): { m: bigint; c: bigint; back: bigint }[] => {
  const rows: { m: bigint; c: bigint; back: bigint }[] = []
  for (let m = 0n; m < n; m++) {
    const c = modpow(m, e, n)
    rows.push({ m, c, back: modpow(c, d, n) })
  }
  return rows
}

export const trialFactor = (n: bigint, limit = 5_000_000n): { factor: bigint | null; steps: number } => {
  if (n % 2n === 0n) return { factor: 2n, steps: 1 }
  let steps = 1
  for (let i = 3n; i * i <= n && i < limit; i += 2n) {
    steps++
    if (n % i === 0n) return { factor: i, steps }
  }
  return { factor: null, steps }
}

export const dhPublic = (g: bigint, secret: bigint, p: bigint): bigint => modpow(g, secret, p)

export const dhShared = (pub: bigint, secret: bigint, p: bigint): bigint => modpow(pub, secret, p)

export type SecretRule = { id: string; name: string; re: RegExp; severity: 'high' | 'med' }

export const RULES: SecretRule[] = [
  { id: 'aws', name: 'کلید دسترسی AWS', re: /\bAKIA[0-9A-Z]{16}\b/g, severity: 'high' },
  { id: 'pem', name: 'کلید خصوصی PEM', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, severity: 'high' },
  { id: 'gh', name: 'توکن GitHub', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, severity: 'high' },
  { id: 'jwt', name: 'توکن JWT', re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g, severity: 'med' },
  { id: 'url', name: 'گذرواژه در نشانی اتصال', re: /\b[a-z]+:\/\/[^\s:@/]+:[^\s@/]+@[^\s'"]+/gi, severity: 'high' },
  {
    id: 'kv',
    name: 'مقدار حساس ثابت در کد',
    re: /(?:password|passwd|secret|api[_-]?key|token)\w*\s*[:=]\s*['"][^'"\s]{6,}['"]/gi,
    severity: 'high'
  }
]

export type Finding = { rule: SecretRule; line: number; text: string }

export const mask = (s: string): string => (s.length <= 8 ? '••••' : s.slice(0, 4) + '••••' + s.slice(-2))

export const scan = (code: string): Finding[] => {
  const out: Finding[] = []
  code.split('\n').forEach((ln, i) => {
    for (const rule of RULES) {
      const re = new RegExp(rule.re.source, rule.re.flags)
      let m: RegExpExecArray | null
      while ((m = re.exec(ln))) {
        out.push({ rule, line: i + 1, text: mask(m[0]) })
        if (m[0].length === 0) re.lastIndex++
      }
    }
  })
  return out
}

export type CertFlags = { expired: boolean; wrongDomain: boolean; untrustedCa: boolean; brokenChain: boolean }

export type CertCheck = { id: keyof CertFlags | 'ok'; label: string; pass: boolean }

export const validateCert = (f: CertFlags): { checks: CertCheck[]; safe: boolean } => {
  const checks: CertCheck[] = [
    { id: 'expired', label: 'تاریخ اعتبار گواهی', pass: !f.expired },
    { id: 'wrongDomain', label: 'تطابق نام دامنه با گواهی', pass: !f.wrongDomain },
    { id: 'brokenChain', label: 'زنجیرهٔ امضا تا ریشه', pass: !f.brokenChain },
    { id: 'untrustedCa', label: 'ریشه در فروشگاه اعتماد', pass: !f.untrustedCa }
  ]
  return { checks, safe: checks.every((c) => c.pass) }
}

export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))

export const modpow = (b: bigint, e: bigint, m: bigint): bigint => {
  let r = 1n
  let x = b % m
  let k = e
  while (k > 0n) {
    if (k & 1n) r = (r * x) % m
    x = (x * x) % m
    k >>= 1n
  }
  return r
}

export const isPrime = (n: bigint): boolean => {
  if (n < 2n) return false
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false
  return true
}

export const modinv = (e: bigint, phi: bigint): bigint | null => {
  for (let d = 1n; d < phi; d++) if ((e * d) % phi === 1n) return d
  return null
}

export type Rsa = { n: bigint; phi: bigint; d: bigint | null; error?: string }

export const rsaSetup = (p: bigint, q: bigint, e: bigint): Rsa => {
  if (!isPrime(p) || !isPrime(q)) return { n: p * q, phi: 0n, d: null, error: 'p و q باید اول باشند.' }
  if (p === q) return { n: p * q, phi: 0n, d: null, error: 'p و q باید متفاوت باشند.' }
  const phi = (p - 1n) * (q - 1n)
  if (e <= 1n || e >= phi || gcd(e, phi) !== 1n) return { n: p * q, phi, d: null, error: 'e باید با φ(n) نسبت به هم اول باشد.' }
  return { n: p * q, phi, d: modinv(e, phi) }
}

export const factor = (n: bigint): [bigint, bigint] | null => {
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return [i, n / i]
  return null
}

export const dhPublic = (g: bigint, secret: bigint, p: bigint): bigint => modpow(g, secret, p)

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

