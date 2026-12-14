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

export type StageId = 'recon' | 'delivery' | 'exploit' | 'persist' | 'c2' | 'impact'

export const STAGES: { id: StageId; label: string; hint: string }[] = [
  { id: 'recon', label: 'شناسایی', hint: 'مهاجم هدف را می‌شناسد: ایمیل‌ها، سرویس‌های باز و نام‌ها' },
  { id: 'delivery', label: 'تحویل', hint: 'رسیدن طعمه، پیوست یا ترافیک مخرب به قربانی' },
  { id: 'exploit', label: 'بهره‌برداری', hint: 'سوءاستفاده از آسیب‌پذیری یا خطای کاربر' },
  { id: 'persist', label: 'ماندگاری', hint: 'جاگیری برای بقا پس از راه‌اندازی دوباره' },
  { id: 'c2', label: 'فرماندهی و کنترل', hint: 'ارتباط با مهاجم برای دریافت فرمان و ارسال داده' },
  { id: 'impact', label: 'اثر نهایی', hint: 'سرقت، رمزکردن، قطع سرویس یا شنود' }
]

export type Attack = {
  id: string
  label: string
  family: string
  blurb: string
  damage: string
  impact: number
  stages: Record<StageId, string[]>
}

export const ATTACKS: Attack[] = [
  {
    id: 'phishing',
    label: 'فیشینگ و سرقت اعتبار',
    family: 'مهندسی اجتماعی',
    blurb: 'ایمیلی جعلی کاربر را به صفحهٔ ورود قلابی می‌کشاند و گذرواژه را می‌دزدد.',
    damage: 'دسترسی به حساب کاربر و داده‌های آن',
    impact: 4,
    stages: { recon: ['recon-public'], delivery: ['phish-mail', 'user-click'], exploit: ['user-click'], persist: ['stolen-cred'], c2: ['c2-traffic'], impact: ['stolen-cred', 'exfil'] }
  },
  {
    id: 'ransomware',
    label: 'باج‌افزار',
    family: 'بدافزار',
    blurb: 'پیوست آلوده اجرا می‌شود، فایل‌ها را رمز می‌کند و باج می‌خواهد.',
    damage: 'از دست رفتن دسترسی به فایل‌ها و توقف کار',
    impact: 5,
    stages: { recon: ['recon-public'], delivery: ['malicious-attachment', 'user-click'], exploit: ['unpatched', 'user-click'], persist: ['persistence'], c2: ['c2-traffic'], impact: ['ransom-encrypt'] }
  },
  {
    id: 'worm',
    label: 'کرم شبکه',
    family: 'بدافزار',
    blurb: 'کرم بدون کمک کاربر از سرویس آسیب‌پذیر وارد می‌شود و در شبکه تکثیر می‌شود.',
    damage: 'آلودگی گستردهٔ دستگاه‌های شبکه',
    impact: 5,
    stages: { recon: ['scan'], delivery: ['open-service'], exploit: ['unpatched'], persist: ['persistence'], c2: ['lateral'], impact: ['lateral'] }
  },
  {
    id: 'trojan',
    label: 'تروجان دسترسی از راه دور',
    family: 'بدافزار',
    blurb: 'برنامه‌ای که ظاهر بی‌خطر دارد و مهاجم را پنهانی به سیستم راه می‌دهد.',
    damage: 'کنترل پنهان دستگاه و سرقت داده',
    impact: 4,
    stages: { recon: ['recon-public'], delivery: ['malicious-attachment', 'user-click'], exploit: ['user-click'], persist: ['persistence'], c2: ['c2-traffic'], impact: ['exfil'] }
  },
  {
    id: 'ddos',
    label: 'DDoS با بات‌نت',
    family: 'حملهٔ دسترس‌پذیری',
    blurb: 'هزاران دستگاه آلوده هم‌زمان درخواست می‌فرستند تا سرویس از کار بیفتد.',
    damage: 'قطع سرویس برای کاربران واقعی',
    impact: 3,
    stages: { recon: ['scan'], delivery: ['flood'], exploit: ['flood'], persist: [], c2: ['c2-traffic'], impact: ['flood'] }
  },
  {
    id: 'mitm',
    label: 'مرد میانی روی وای‌فای',
    family: 'حملهٔ شبکه',
    blurb: 'مهاجم در مسیر ارتباط ترافیک ساده را می‌خواند یا تغییر می‌دهد.',
    damage: 'شنود و دست‌کاری ارتباط',
    impact: 3,
    stages: { recon: ['plain-network'], delivery: ['plain-network'], exploit: ['plain-network'], persist: [], c2: [], impact: ['plain-network', 'exfil'] }
  },
  {
    id: 'spray',
    label: 'حدس رمز پخش‌شده',
    family: 'حمله به حساب',
    blurb: 'چند گذرواژهٔ رایج روی هزاران حساب امتحان می‌شود تا قفل حساب فعال نشود.',
    damage: 'تصرف حساب‌هایی با گذرواژهٔ ضعیف',
    impact: 3,
    stages: { recon: ['recon-public'], delivery: ['weak-pass'], exploit: ['weak-pass'], persist: ['stolen-cred'], c2: [], impact: ['stolen-cred'] }
  }
]

export type Control = { id: string; label: string; cost: number; blocks: Record<string, number>; detect: number; note: string }

export const CONTROLS: Control[] = [
  { id: 'mail', label: 'فیلتر ایمیل و جعبه‌شن پیوست', cost: 40, blocks: { 'phish-mail': 0.7, 'malicious-attachment': 0.75 }, detect: 0.1, note: 'پیش از رسیدن طعمه به کاربر' },
  { id: 'train', label: 'آموزش آگاهی کاربران', cost: 20, blocks: { 'user-click': 0.45, 'phish-mail': 0.2 }, detect: 0.1, note: 'کاهش کلیک روی طعمه' },
  { id: 'patch', label: 'وصلهٔ منظم نرم‌افزار', cost: 30, blocks: { unpatched: 0.85 }, detect: 0, note: 'بستن راه بهره‌برداری شناخته‌شده' },
  { id: 'edr', label: 'EDR و ضدبدافزار', cost: 60, blocks: { persistence: 0.7, 'malicious-attachment': 0.35, 'ransom-encrypt': 0.5 }, detect: 0.6, note: 'رفتار مشکوک روی دستگاه' },
  { id: 'allow', label: 'فهرست سفید برنامه‌ها', cost: 35, blocks: { 'malicious-attachment': 0.5, persistence: 0.4, unpatched: 0.2 }, detect: 0, note: 'فقط برنامهٔ مجاز اجرا شود' },
  { id: 'mfa', label: 'احراز هویت چندعاملی', cost: 15, blocks: { 'stolen-cred': 0.9, 'weak-pass': 0.7 }, detect: 0, note: 'گذرواژهٔ لو رفته به‌تنهایی کافی نیست' },
  { id: 'lockout', label: 'محدودسازی تلاش ورود', cost: 10, blocks: { 'weak-pass': 0.6 }, detect: 0.2, note: 'کند کردن حدس‌زدن' },
  { id: 'segment', label: 'بخش‌بندی شبکه', cost: 50, blocks: { lateral: 0.8, 'open-service': 0.5 }, detect: 0, note: 'جلوگیری از حرکت جانبی' },
  { id: 'egress', label: 'فیلتر ترافیک خروجی', cost: 35, blocks: { 'c2-traffic': 0.7, exfil: 0.6 }, detect: 0.3, note: 'قطع ارتباط با مهاجم' },
  { id: 'ids', label: 'IDS/IPS', cost: 55, blocks: { 'c2-traffic': 0.35, scan: 0.5, lateral: 0.3, flood: 0.3, 'open-service': 0.3 }, detect: 0.5, note: 'کشف الگوی حمله در شبکه' },
  { id: 'backup', label: 'پشتیبان جدا و آزموده', cost: 25, blocks: { 'ransom-encrypt': 0.9 }, detect: 0, note: 'بازیابی بدون پرداخت باج' },
  { id: 'cdn', label: 'CDN و محدودکنندهٔ نرخ', cost: 45, blocks: { flood: 0.85 }, detect: 0.2, note: 'جذب ترافیک سیل‌آسا' },
  { id: 'tls', label: 'TLS و HSTS', cost: 10, blocks: { 'plain-network': 0.92 }, detect: 0, note: 'رمزکردن مسیر ارتباط' }
]

export type StageResult = { id: StageId; label: string; tags: string[]; block: number; reach: number }

export type Evaluation = {
  stages: StageResult[]
  success: number
  detect: number
  stoppedAt: StageId | null
  outcome: 'stopped' | 'degraded' | 'breach'
  risk: number
}

const combine = (xs: number[]) => 1 - xs.reduce((p, x) => p * (1 - x), 1)

export const stageBlock = (tags: string[], chosen: Control[]): number => {
  if (!tags.length) return 0
  return combine(chosen.map((c) => Math.max(0, ...tags.map((t) => c.blocks[t] ?? 0))))
}

