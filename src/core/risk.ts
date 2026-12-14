export type Vec = { AV: 'N' | 'A' | 'L' | 'P'; AC: 'L' | 'H'; PR: 'N' | 'L' | 'H'; UI: 'N' | 'R'; S: 'U' | 'C'; C: 'H' | 'L' | 'N'; I: 'H' | 'L' | 'N'; A: 'H' | 'L' | 'N' }

const roundUp = (x: number) => {
  const i = Math.round(x * 100000)
  return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10
}

export const cvss = (v: Vec): number => {
  const av = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }[v.AV]
  const ac = { L: 0.77, H: 0.44 }[v.AC]
  const changed = v.S === 'C'
  const pr = { N: 0.85, L: changed ? 0.68 : 0.62, H: changed ? 0.5 : 0.27 }[v.PR]
  const ui = { N: 0.85, R: 0.62 }[v.UI]
  const cia = { H: 0.56, L: 0.22, N: 0 }
  const iss = 1 - (1 - cia[v.C]) * (1 - cia[v.I]) * (1 - cia[v.A])
  const impact = changed ? 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15) : 6.42 * iss
  const expl = 8.22 * av * ac * pr * ui
  if (impact <= 0) return 0
  return roundUp(Math.min(changed ? 1.08 * (impact + expl) : impact + expl, 10))
}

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
