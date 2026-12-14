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

import { hmac } from './hash'

export const hotp = async (secret: Uint8Array, counter: number, digits = 6): Promise<string> => {
  const msg = new Uint8Array(8)
  let c = counter
  for (let i = 7; i >= 0; i--) {
    msg[i] = c & 0xff
    c = Math.floor(c / 256)
  }
  const h = await hmac(secret, msg, 'SHA-1')
  const o = h[h.length - 1] & 0x0f
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]
  return String(bin % 10 ** digits).padStart(digits, '0')
}

export const totp = (secret: Uint8Array, seconds: number, digits = 6, step = 30): Promise<string> =>
  hotp(secret, Math.floor(seconds / step), digits)

export const COMMON = ['password', '123456', '12345678', 'qwerty', 'abc123', 'letmein', 'admin', 'iloveyou', 'welcome', 'password1', '111111', '123456789', 'qwerty123', 'passw0rd']

export type PolicyCheck = { id: string; label: string; ok: boolean; note: string }

export const policyChecks = (pw: string, user: string): PolicyCheck[] => {
  const low = pw.toLowerCase()
  const u = user.trim().toLowerCase()
  return [
    { id: 'min', label: 'حداقل ۸ نویسه', ok: pw.length >= 8, note: 'کف الزامی' },
    { id: 'long', label: 'طول ۱۵ نویسه یا بیشتر', ok: pw.length >= 15, note: 'برای رمز تنها عامل توصیه می‌شود' },
    { id: 'max', label: 'تا ۶۴ نویسه مجاز است', ok: pw.length <= 64, note: 'سقف کوتاه، عبارت‌های رمز را ناممکن می‌کند' },
    { id: 'common', label: 'در فهرست رمزهای رایج نیست', ok: !COMMON.includes(low), note: 'مقایسه با فهرست رمزهای لو رفته' },
    { id: 'ctx', label: 'شامل نام کاربری نیست', ok: u.length < 3 || !low.includes(u), note: 'رمزهای وابسته به زمینه حدس‌پذیرند' },
    { id: 'rep', label: 'تکرار یا توالی ساده نیست', ok: !/^(.)\1+$/.test(pw) && !/(0123|1234|2345|abcd|qwer)/i.test(pw), note: 'الگوهای ساده' }
  ]
}

export const poolSize = (pw: string): number => {
  let n = 0
  if (/[a-z]/.test(pw)) n += 26
  if (/[A-Z]/.test(pw)) n += 26
  if (/[0-9]/.test(pw)) n += 10
  if (/[^a-zA-Z0-9]/.test(pw)) n += 33
  return n
}

export const entropyBits = (pw: string): number => (pw.length === 0 ? 0 : Math.log2(poolSize(pw) || 1) * pw.length)

export type Role = 'student' | 'teacher' | 'registrar' | 'admin'
export type Res = 'grades' | 'projects'
export type Act = 'read' | 'write'
export type Model = 'acl' | 'dac' | 'mac' | 'rbac' | 'abac'

export type Subject = { id: string; name: string; role: Role }
export type Ctx = { org: boolean; hour: number }
export type Request = { user: string; res: Res; act: Act; ctx: Ctx }

export type Policy = {
  acl: Record<Res, Record<string, Act[]>>
  owner: Record<Res, string>
  grants: Record<Res, Record<string, Act[]>>
  clearance: Record<string, number>
  label: Record<Res, number>
  rbac: Record<Role, string[]>
}

export type Reason = { text: string; pass: boolean }
export type Decision = { allow: boolean; reasons: Reason[] }

export const SUBJECTS: Subject[] = [
  { id: 'ali', name: 'علی (دانشجو)', role: 'student' },
  { id: 'rad', name: 'دکتر راد (استاد)', role: 'teacher' },
  { id: 'reg', name: 'مریم (کارشناس آموزش)', role: 'registrar' },
  { id: 'adm', name: 'رضا (مدیر سامانه)', role: 'admin' }
]

export const RES_LABEL: Record<Res, string> = { grades: 'نمره‌ها', projects: 'پروژه‌ها' }
export const ACT_LABEL: Record<Act, string> = { read: 'خواندن', write: 'نوشتن' }
export const ROLE_LABEL: Record<Role, string> = {
  student: 'دانشجو',
  teacher: 'استاد',
  registrar: 'کارشناس آموزش',
  admin: 'مدیر'
}
export const LEVELS = ['عمومی', 'داخلی', 'محرمانه', 'بسیار محرمانه']
export const SENSITIVITY: Record<Res, 'low' | 'high'> = { grades: 'high', projects: 'low' }
export const WORK_START = 8
export const WORK_END = 16

export const RES_LIST: Res[] = ['grades', 'projects']
export const ACT_LIST: Act[] = ['read', 'write']
export const ROLE_LIST: Role[] = ['student', 'teacher', 'registrar', 'admin']
export const MODELS: Model[] = ['acl', 'dac', 'mac', 'rbac', 'abac']

export const subjectOf = (id: string): Subject => SUBJECTS.find((s) => s.id === id) || SUBJECTS[0]

const perm = (r: Res, a: Act) => r + ':' + a

export function defaultPolicy(): Policy {
  const rbac: Record<Role, string[]> = {
    student: [perm('grades', 'read'), perm('projects', 'read'), perm('projects', 'write')],
    teacher: [perm('grades', 'read'), perm('grades', 'write'), perm('projects', 'read'), perm('projects', 'write')],
    registrar: [perm('grades', 'read'), perm('projects', 'read')],
    admin: [perm('grades', 'read'), perm('projects', 'read'), perm('projects', 'write')]
  }
  const acl: Policy['acl'] = { grades: {}, projects: {} }
  for (const s of SUBJECTS) {
    for (const r of RES_LIST) {
      acl[r][s.id] = ACT_LIST.filter((a) => rbac[s.role].includes(perm(r, a)))
    }
  }
  const owner: Policy['owner'] = { grades: 'reg', projects: 'rad' }
  const grants: Policy['grants'] = { grades: {}, projects: {} }
  for (const s of SUBJECTS) {
    for (const r of RES_LIST) {
      grants[r][s.id] = s.id === owner[r] ? [] : [...acl[r][s.id]]
    }
  }
  return {
    acl,
    owner,
    grants,
    clearance: { ali: 1, rad: 2, reg: 2, adm: 3 },
    label: { grades: 2, projects: 1 },
    rbac
  }
}

export const inWorkingHours = (h: number) => h >= WORK_START && h < WORK_END

