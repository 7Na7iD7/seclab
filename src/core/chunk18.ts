export const severity = (s: number): 'none' | 'low' | 'medium' | 'high' | 'critical' => (s === 0 ? 'none' : s < 4 ? 'low' : s < 7 ? 'medium' : s < 9 ? 'high' : 'critical')

export const vecString = (v: Vec) => `CVSS:3.1/AV:${v.AV}/AC:${v.AC}/PR:${v.PR}/UI:${v.UI}/S:${v.S}/C:${v.C}/I:${v.I}/A:${v.A}`

export type Risk = { id: string; asset: string; threat: string; vuln: string; value: number; likelihood: number; impact: number; vec: Vec }

export type Control = { id: string; label: string; cost: number; targets: string[]; likelihood: number; impact: number; layer: 'prevent' | 'detect' | 'recover' }

const ARO = [0, 0.05, 0.2, 0.6, 1.5, 4]

export const ale = (value: number, likelihood: number, impact: number): number => {
  const li = Math.max(1, Math.min(5, likelihood))
  const lo = Math.floor(li)
  const hi = Math.min(5, lo + 1)
  const aro = ARO[lo] + (ARO[hi] - ARO[lo]) * (li - lo)
  return value * (Math.max(0.05, Math.min(5, impact)) / 5) * aro
}

export const residual = (r: Risk, chosen: Control[]): { likelihood: number; impact: number; ale: number } => {
  let l = r.likelihood
  let i = r.impact
  for (const c of chosen) {
    if (!c.targets.includes(r.id)) continue
    l = Math.max(1, l * (1 - c.likelihood))
    i = Math.max(1, i * (1 - c.impact))
  }
  return { likelihood: l, impact: i, ale: ale(r.value, l, i) }
}

export const totalAle = (risks: Risk[], chosen: Control[]) => risks.reduce((s, r) => s + residual(r, chosen).ale, 0)

export const optimize = (risks: Risk[], controls: Control[], budget: number): { ids: string[]; cost: number; ale: number } => {
  let best = { ids: [] as string[], cost: 0, ale: totalAle(risks, []) }
  const n = controls.length
  for (let m = 1; m < 1 << n; m++) {
    const set = controls.filter((_, k) => m & (1 << k))
    const cost = set.reduce((s, c) => s + c.cost, 0)
    if (cost > budget) continue
    const a = totalAle(risks, set)
    if (a < best.ale - 1e-9 || (Math.abs(a - best.ale) < 1e-9 && cost < best.cost)) best = { ids: set.map((c) => c.id), cost, ale: a }
  }
  return best
}

const v = (s: string): Vec => {
  const m = Object.fromEntries(s.split('/').map((x) => x.split(':'))) as Record<string, string>
  return m as unknown as Vec
}

export const RISKS: Risk[] = [
  { id: 'sqli', asset: 'پایگاه دادهٔ دانشجویان', threat: 'تزریق SQL', vuln: 'پرس‌وجوی الصاق‌شده در جست‌وجو', value: 900, likelihood: 4, impact: 5, vec: v('AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N') },
  { id: 'phish', asset: 'حساب کارمندان', threat: 'فیشینگ', vuln: 'نبود احراز هویت چندعاملی', value: 600, likelihood: 5, impact: 4, vec: v('AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:N') },
  { id: 'ransom', asset: 'سرور فایل', threat: 'باج‌افزار', vuln: 'نبود پشتیبان آفلاین', value: 800, likelihood: 3, impact: 5, vec: v('AV:N/AC:L/PR:N/UI:R/S:C/C:H/I:H/A:H') },
  { id: 'ddos', asset: 'درگاه وب', threat: 'DDoS', vuln: 'نبود محدودسازی نرخ', value: 300, likelihood: 3, impact: 3, vec: v('AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H') },
  { id: 'insider', asset: 'نمرات و ریز نمرات', threat: 'سوءاستفادهٔ داخلی', vuln: 'دسترسی بیش‌ازحد (IDOR)', value: 400, likelihood: 3, impact: 4, vec: v('AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N') },
  { id: 'wifi', asset: 'شبکهٔ بی‌سیم دانشکده', threat: 'اتصال به نقطهٔ دسترسی جعلی', vuln: 'WPA2-Personal با رمز مشترک', value: 150, likelihood: 4, impact: 2, vec: v('AV:A/AC:L/PR:N/UI:R/S:U/C:L/I:L/A:N') },
  { id: 'patch', asset: 'وب‌سرور', threat: 'سوءاستفاده از آسیب‌پذیری شناخته‌شده', vuln: 'وصله‌نشدن به‌موقع', value: 700, likelihood: 4, impact: 4, vec: v('AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H') },
  { id: 'lost', asset: 'لپ‌تاپ‌های کارکنان', threat: 'گم‌شدن یا سرقت', vuln: 'دیسک رمزنشده', value: 200, likelihood: 3, impact: 3, vec: v('AV:P/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N') }
]

export const CONTROLS: Control[] = [
  { id: 'waf', label: 'کد ایمن و پرس‌وجوی پارامتری + WAF', cost: 120, targets: ['sqli', 'ddos'], likelihood: 0.7, impact: 0.2, layer: 'prevent' },
  { id: 'mfa', label: 'احراز هویت چندعاملی', cost: 80, targets: ['phish', 'insider'], likelihood: 0.7, impact: 0.1, layer: 'prevent' },
  { id: 'backup', label: 'پشتیبان آفلاین 3-2-1', cost: 150, targets: ['ransom', 'ddos'], likelihood: 0, impact: 0.7, layer: 'recover' },
  { id: 'rate', label: 'محدودسازی نرخ و CDN', cost: 90, targets: ['ddos'], likelihood: 0.5, impact: 0.4, layer: 'prevent' },
  { id: 'rbac', label: 'کنترل دسترسی حداقل اختیار', cost: 70, targets: ['insider', 'sqli'], likelihood: 0.5, impact: 0.3, layer: 'prevent' },
  { id: 'wpa', label: 'WPA3-Enterprise', cost: 110, targets: ['wifi'], likelihood: 0.7, impact: 0.3, layer: 'prevent' },
  { id: 'patchmgmt', label: 'مدیریت وصله و اسکن آسیب‌پذیری', cost: 100, targets: ['patch', 'ransom'], likelihood: 0.6, impact: 0.1, layer: 'prevent' },
  { id: 'fde', label: 'رمزنگاری دیسک', cost: 40, targets: ['lost'], likelihood: 0, impact: 0.8, layer: 'recover' },
  { id: 'siem', label: 'پایش و SIEM', cost: 130, targets: ['sqli', 'phish', 'insider', 'patch', 'ransom'], likelihood: 0.15, impact: 0.35, layer: 'detect' },
  { id: 'train', label: 'آموزش و شبیه‌سازی فیشینگ', cost: 30, targets: ['phish'], likelihood: 0.4, impact: 0, layer: 'prevent' }
]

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
