export type EvKind = 'login_ok' | 'login_fail' | 'page' | 'export' | 'user_create' | 'log_clear' | 'priv_use'

export type LogEv = { t: number; kind: EvKind; user: string; ip: string; mb?: number; evil: boolean; note: string }

export type RuleId = 'brute' | 'offhours' | 'newadmin' | 'bulk' | 'logtamper'

export const RULES: { id: RuleId; label: string; hint: string }[] = [
  { id: 'brute', label: 'ورود ناموفق مکرر', hint: 'ده شکست از یک نشانی در پنج دقیقه' },
  { id: 'offhours', label: 'ورود مدیر خارج از ساعت کاری', hint: 'ورود موفق حساب admin بین ۰۰:۰۰ و ۰۶:۰۰' },
  { id: 'newadmin', label: 'ساخت حساب مدیر جدید', hint: 'ایجاد کاربر پرمجوز خارج از پنجرهٔ تغییر' },
  { id: 'bulk', label: 'خروج انبوه داده', hint: 'صدور خروجی بیش از ۱۰۰ مگابایت' },
  { id: 'logtamper', label: 'پاک‌شدن گزارش‌ها', hint: 'حذف یا بازنویسی لاگ' }
]

export type Containment = 'none' | 'manual' | 'auto'

export type Plan = { rules: RuleId[]; containment: Containment; analystDelay: number; logsRemote: boolean }

export const DEFAULT_PLAN: Plan = { rules: [], containment: 'none', analystDelay: 45, logsRemote: false }

const mulberry = (a: number) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const ATTACKER = '185.220.101.7'

export const makeLog = (seed = 7): LogEv[] => {
  const r = mulberry(seed)
  const out: LogEv[] = []
  const users = ['sara', 'reza', 'karimi', 'ahmadi', 'nasim', 'mina']
  for (let i = 0; i < 420; i++) {
    const t = Math.floor(r() * 1440)
    const wake = t > 330 && t < 1380
    if (!wake && r() < 0.8) continue
    const u = users[Math.floor(r() * users.length)]
    const ip = `10.0.${Math.floor(r() * 4)}.${10 + Math.floor(r() * 80)}`
    const k = r()
    if (k < 0.07) out.push({ t, kind: 'login_fail', user: u, ip, evil: false, note: 'رمز اشتباه' })
    else if (k < 0.3) out.push({ t, kind: 'login_ok', user: u, ip, evil: false, note: 'ورود موفق' })
    else if (k < 0.97) out.push({ t, kind: 'page', user: u, ip, evil: false, note: 'مشاهدهٔ صفحه' })
    else out.push({ t, kind: 'export', user: u, ip, mb: 2 + Math.floor(r() * 8), evil: false, note: 'خروجی گزارش' })
  }
  for (let i = 0; i < 48; i++) out.push({ t: 130 + Math.floor(i / 12) + (i % 12) * 0.08, kind: 'login_fail', user: 'admin', ip: ATTACKER, evil: true, note: 'حدس رمز admin' })
  out.push({ t: 135, kind: 'login_ok', user: 'admin', ip: ATTACKER, evil: true, note: 'ورود موفق با رمز حدس‌زده' })
  out.push({ t: 140, kind: 'user_create', user: 'admin', ip: ATTACKER, evil: true, note: 'ساخت حساب مدیر پنهان «svc-backup2»' })
  out.push({ t: 151, kind: 'export', user: 'admin', ip: ATTACKER, mb: 520, evil: true, note: 'خروجی کامل پایگاه دانشجویان' })
  out.push({ t: 160, kind: 'log_clear', user: 'admin', ip: ATTACKER, evil: true, note: 'پاک‌کردن گزارش‌ها' })
  return out.sort((a, b) => a.t - b.t)
}

export type Alert = { rule: RuleId; t: number; ev: LogEv }

export const detect = (log: LogEv[], rules: RuleId[]): Alert[] => {
  const out: Alert[] = []
  const on = new Set(rules)
  if (on.has('brute')) {
    const by = new Map<string, number[]>()
    let fired = new Set<string>()
    for (const e of log) {
      if (e.kind !== 'login_fail') continue
      const a = (by.get(e.ip) ?? []).filter((x) => e.t - x <= 5)
      a.push(e.t)
      by.set(e.ip, a)
      if (a.length >= 10 && !fired.has(e.ip)) {
        fired.add(e.ip)
        out.push({ rule: 'brute', t: e.t, ev: e })
      }
    }
    fired = new Set()
  }
  for (const e of log) {
    if (on.has('offhours') && e.kind === 'login_ok' && e.user === 'admin' && e.t < 360) out.push({ rule: 'offhours', t: e.t, ev: e })
    if (on.has('newadmin') && e.kind === 'user_create') out.push({ rule: 'newadmin', t: e.t, ev: e })
    if (on.has('bulk') && e.kind === 'export' && (e.mb ?? 0) > 100) out.push({ rule: 'bulk', t: e.t, ev: e })
    if (on.has('logtamper') && e.kind === 'log_clear') out.push({ rule: 'logtamper', t: e.t, ev: e })
  }
  return out.sort((a, b) => a.t - b.t)
}

export type Outcome = {
  alerts: Alert[]
  detectedAt: number | null
  containedAt: number | null
  firstEvil: number
  dwell: number | null
  exfilMb: number
  persisted: boolean
  evidenceLost: boolean
  falsePositives: number
  attackerStopped: boolean
}

export const respond = (log: LogEv[], plan: Plan): Outcome => {
  const alerts = detect(log, plan.rules)
  const evil = log.filter((e) => e.evil)
  const firstEvil = Math.min(...evil.map((e) => e.t))
  const real = alerts.filter((a) => a.ev.evil)
  const detectedAt = real.length ? real[0].t : null
  let containedAt: number | null = null
  if (detectedAt !== null && plan.containment !== 'none') containedAt = detectedAt + (plan.containment === 'auto' ? 0.5 : plan.analystDelay)
  const after = (e: LogEv) => containedAt === null || e.t < containedAt
  const happened = evil.filter(after)
  const login = evil.find((e) => e.kind === 'login_ok')!
  const loggedIn = happened.some((e) => e === login)
  const exfilMb = happened.filter((e) => e.kind === 'export').reduce((s, e) => s + (e.mb ?? 0), 0)
  const persisted = happened.some((e) => e.kind === 'user_create')
  const tampered = happened.some((e) => e.kind === 'log_clear')
  return {
    alerts,
    detectedAt,
    containedAt,
    firstEvil,
    dwell: detectedAt === null ? null : detectedAt - firstEvil,
    exfilMb,
    persisted,
    evidenceLost: tampered && !plan.logsRemote,
    falsePositives: alerts.filter((a) => !a.ev.evil).length,
    attackerStopped: containedAt !== null && !loggedIn
  }
}

export type Backup = { intervalH: number; offline: boolean; tested: boolean; sizeGb: number; speedGbH: number }

export type Restore = { ok: boolean; rpoH: number; rtoH: number; reason: string }

export const ransomRestore = (b: Backup): Restore => {
  const rpoH = b.intervalH
  const copy = b.offline ? 0 : 1
  if (copy) return { ok: false, rpoH, rtoH: Infinity, reason: 'نسخهٔ پشتیبان متصل بود و باج‌افزار آن را هم رمز کرد' }
  const rebuild = b.tested ? 1 : 6
  const rtoH = b.sizeGb / Math.max(1, b.speedGbH) + rebuild
  return { ok: true, rpoH, rtoH, reason: b.tested ? 'بازیابی آزموده‌شده و سریع' : 'بازیابی هرگز آزموده نشده بود و گام‌های ناشناخته زمان را بالا برد' }
}

export const PHASES = [
  { id: 'prep', label: 'آماده‌سازی', text: 'سیاست، تیم، ابزار، لاگ متمرکز و تمرین' },
  { id: 'ident', label: 'شناسایی', text: 'هشدار، تأیید و تعیین دامنهٔ رخداد' },
  { id: 'contain', label: 'مهار', text: 'جدا کردن حساب، نشانی یا میزبان آلوده' },
  { id: 'erad', label: 'ریشه‌کنی', text: 'حذف درِ پشتی، وصله و تغییر رمزها' },
  { id: 'recover', label: 'بازیابی', text: 'بازگرداندن سرویس از پشتیبان سالم' },
  { id: 'lessons', label: 'درس‌آموخته', text: 'گزارش، علت ریشه‌ای و بهبود' }
] as const
