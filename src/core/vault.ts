import { poolSize } from './c07-auth'

export type Scheme = 'plain' | 'sha' | 'salted' | 'pbkdf2' | 'slow'
export type Power = 'laptop' | 'gpu' | 'cluster'

export type Setup = { scheme: Scheme; iterations: number; cost: number; power: Power }

export const POWER: Record<Power, { rate: number; label: string }> = {
  laptop: { rate: 1e7, label: 'لپ‌تاپ' },
  gpu: { rate: 1e10, label: 'کارت گرافیک قدرتمند' },
  cluster: { rate: 1e12, label: 'خوشهٔ چند GPU' }
}

export const SCHEMES: { id: Scheme; label: string; note: string }[] = [
  { id: 'plain', label: 'متن ساده', note: 'گذرواژه همان‌طور که هست ذخیره شده؛ با نشت پایگاه داده همه چیز لو می‌رود.' },
  { id: 'sha', label: 'SHA-256 بدون نمک', note: 'سریع و جدول‌های پیش‌محاسبه‌شده (رنگین‌کمان) همهٔ کاربران را هم‌زمان می‌شکنند.' },
  { id: 'salted', label: 'SHA-256 با نمک', note: 'نمک جدول‌های مشترک را بی‌اثر می‌کند ولی هر حدس هنوز بسیار ارزان است.' },
  { id: 'pbkdf2', label: 'PBKDF2 با تکرار', note: 'هزینهٔ هر حدس با تعداد تکرار بالا می‌رود.' },
  { id: 'slow', label: 'bcrypt / Argon2', note: 'کند و حافظه‌بر؛ شتاب‌دهندهٔ سخت‌افزاری سود کمی می‌برد.' }
]

export const WORDS = [
  'password', 'admin', 'qwerty', 'letmein', 'welcome', 'iloveyou', 'monkey', 'dragon', 'football', 'master', 'login', 'abc', 'test', 'user', 'secret',
  'ali', 'reza', 'navid', 'sara', 'mohammad', 'hossein', 'zahra', 'iran', 'tehran', 'sanandaj', 'kurdistan', 'salam', 'khoda', 'azad', 'university',
  'computer', 'network', 'internet', 'hello', 'love', 'sunshine', 'princess', 'shadow', 'summer', 'winter', 'mypass', 'pass', 'root', 'guest', 'student'
]

const LEET: Record<string, string> = { a: '@', e: '3', i: '1', o: '0', s: '$' }
const leet = (w: string) => w.replace(/[aeios]/g, (c) => LEET[c])
const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

function* candidates(): Generator<string> {
  for (const n of ['123456', '12345678', '123456789', '111111', '000000', '1234', '12345', '654321', '123123', 'qwerty123']) yield n
  for (const w of WORDS) yield w
  for (const w of WORDS) yield cap(w)
  for (const w of WORDS) for (const s of ['1', '12', '123', '1234', '12345', '!', '@', '#']) yield w + s
  for (const w of WORDS) for (const s of ['1', '123', '1234', '!', '@123']) yield cap(w) + s
  for (const w of WORDS) for (let d = 0; d < 100; d++) yield w + d
  for (const w of WORDS) yield leet(w)
  for (const w of WORDS) yield cap(leet(w))
  for (const w of WORDS) for (let y = 1360; y <= 1405; y++) yield w + y
  for (const w of WORDS) for (let y = 1995; y <= 2026; y++) yield w + y
  for (const w of WORDS) for (let y = 1360; y <= 1405; y++) yield cap(w) + '@' + y
  for (const w of WORDS) for (let y = 1995; y <= 2026; y++) yield cap(w) + '@' + y
}

export const rankOf = (pw: string): number | null => {
  let i = 0
  for (const c of candidates()) {
    i++
    if (c === pw) return i
  }
  return null
}

export const DICT_SIZE = (() => {
  let n = 0
  for (const _ of candidates()) n++
  return n
})()

export const rateFor = (s: Setup): number => {
  const base = POWER[s.power].rate
  if (s.scheme === 'plain') return Infinity
  if (s.scheme === 'sha' || s.scheme === 'salted') return base
  if (s.scheme === 'pbkdf2') return base / Math.max(1, s.iterations)
  return Math.max(1, (base / 1e10) * 4e7 / 2 ** s.cost)
}

export type CrackResult = { via: 'plain' | 'table' | 'dict' | 'brute'; guesses: number; seconds: number; space: number }

export const crack = (pw: string, s: Setup): CrackResult => {
  if (s.scheme === 'plain') return { via: 'plain', guesses: 0, seconds: 0, space: 0 }
  const rank = rankOf(pw)
  const rate = rateFor(s)
  if (rank !== null) {
    if (s.scheme === 'sha') return { via: 'table', guesses: rank, seconds: 0, space: DICT_SIZE }
    return { via: 'dict', guesses: rank, seconds: rank / rate, space: DICT_SIZE }
  }
  const space = Math.pow(poolSize(pw) || 1, pw.length)
  return { via: 'brute', guesses: space / 2, seconds: space / 2 / rate, space }
}

export type Factor = 'none' | 'sms' | 'totp' | 'fido'
export type Threat = 'stuffing' | 'phishing' | 'relay' | 'simswap'

export const FACTORS: { id: Factor; label: string }[] = [
  { id: 'none', label: 'فقط گذرواژه' },
  { id: 'sms', label: 'گذرواژه + پیامک' },
  { id: 'totp', label: 'گذرواژه + TOTP' },
  { id: 'fido', label: 'کلید امنیتی FIDO2' }
]

export const THREATS: { id: Threat; label: string; note: string }[] = [
  { id: 'stuffing', label: 'پر کردن اعتبار (نشت‌های قبلی)', note: 'مهاجم گذرواژهٔ نشت‌یافته را در سایت شما امتحان می‌کند' },
  { id: 'phishing', label: 'فیشینگ ساده (فقط گذرواژه)', note: 'صفحهٔ جعلی گذرواژه را می‌گیرد و بعداً استفاده می‌کند' },
  { id: 'relay', label: 'فیشینگ بازپخش لحظه‌ای', note: 'صفحهٔ جعلی گذرواژه و کد را هم‌زمان به سایت واقعی می‌رساند' },
  { id: 'simswap', label: 'سیم‌سواپ', note: 'مهاجم شمارهٔ قربانی را به سیم‌کارت خود منتقل می‌کند' }
]

export const mfaBlocks = (f: Factor, t: Threat): boolean => {
  if (f === 'none') return false
  if (f === 'fido') return true
  if (t === 'stuffing' || t === 'phishing') return true
  if (t === 'relay') return false
  return f !== 'sms'
}

export const STAFF: { name: string; pw: string }[] = [
  { name: 'علی', pw: '123456' },
  { name: 'سارا', pw: 'password' },
  { name: 'رضا', pw: 'reza1370' },
  { name: 'نوید', pw: 'Navid@1402' },
  { name: 'مریم', pw: 'sanandaj' },
  { name: 'حسین', pw: 'P@ssw0rd' },
  { name: 'زهرا', pw: 'Kurdistan2024!' },
  { name: 'کامران', pw: 'qwerty' },
  { name: 'نیلوفر', pw: 'Tr0ub4dor&3' },
  { name: 'پارسا', pw: 'correct horse battery staple' },
  { name: 'آرمان', pw: 'x7#Qm9!vLp2$' },
  { name: 'دنیا', pw: 'Zm4!kR8@tY1&uJ6#' }
]
