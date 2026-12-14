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

export const evaluate = (attack: Attack, ids: string[]): Evaluation => {
  const chosen = CONTROLS.filter((c) => ids.includes(c.id))
  let reach = 1
  let stoppedAt: StageId | null = null
  const stages = STAGES.map((s) => {
    const tags = attack.stages[s.id]
    const block = stageBlock(tags, chosen)
    reach *= 1 - block
    if (!stoppedAt && block >= 0.5) stoppedAt = s.id
    return { id: s.id, label: s.label, tags, block, reach }
  })
  const success = reach
  return {
    stages,
    success,
    detect: combine(chosen.map((c) => c.detect)),
    stoppedAt,
    outcome: success < 0.15 ? 'stopped' : success < 0.5 ? 'degraded' : 'breach',
    risk: success * attack.impact
  }
}

export const recommend = (attack: Attack, budget: number): { ids: string[]; cost: number; success: number } => {
  let best = { ids: [] as string[], cost: 0, success: evaluate(attack, []).success }
  const n = CONTROLS.length
  for (let m = 1; m < 1 << n; m++) {
    const set = CONTROLS.filter((_, k) => m & (1 << k))
    const cost = set.reduce((s, c) => s + c.cost, 0)
    if (cost > budget) continue
    const s = evaluate(attack, set.map((c) => c.id)).success
    if (s < best.success - 1e-9 || (Math.abs(s - best.success) < 1e-9 && cost < best.cost)) best = { ids: set.map((c) => c.id), cost, success: s }
  }
  return best
}

export const MALWARE: { name: string; spread: string; needsUser: boolean; needsHost: boolean; goal: string }[] = [
  { name: 'ویروس', spread: 'با اجرای فایل آلوده منتقل می‌شود', needsUser: true, needsHost: true, goal: 'تکثیر و آسیب به فایل‌ها' },
  { name: 'کرم', spread: 'خودکار از راه شبکه و آسیب‌پذیری', needsUser: false, needsHost: false, goal: 'تکثیر سریع و مصرف منابع' },
  { name: 'تروجان', spread: 'در قالب برنامهٔ بی‌خطر', needsUser: true, needsHost: false, goal: 'در پشتی و جاسوسی' },
  { name: 'باج‌افزار', spread: 'پیوست، آسیب‌پذیری یا دسترسی دزدیده', needsUser: true, needsHost: false, goal: 'رمزکردن داده و باج‌گیری' },
  { name: 'بات‌نت', spread: 'آلودگی دستگاه‌ها و فرمان از مرکز', needsUser: false, needsHost: false, goal: 'DDoS و ارسال هرزنامه' },
  { name: 'کی‌لاگر', spread: 'پنهان در نرم‌افزار آلوده', needsUser: true, needsHost: false, goal: 'ثبت کلیدهای فشرده‌شده' },
  { name: 'روت‌کیت', spread: 'پس از دسترسی اولیه نصب می‌شود', needsUser: false, needsHost: true, goal: 'پنهان‌ماندن در سطح سیستم‌عامل' }
]

export const TAG_FA: Record<string, string> = {
  'recon-public': 'اطلاعات عمومی',
  'phish-mail': 'ایمیل فریبنده',
  'user-click': 'کلیک کاربر',
  'malicious-attachment': 'پیوست مخرب',
  unpatched: 'نرم‌افزار وصله‌نشده',
  persistence: 'ماندگاری',
  'c2-traffic': 'ترافیک فرمان',
  'stolen-cred': 'اعتبار دزدیده‌شده',
  exfil: 'خروج داده',
  'ransom-encrypt': 'رمزکردن فایل‌ها',
  scan: 'پویش شبکه',
  'open-service': 'سرویس باز',
  lateral: 'حرکت جانبی',
  flood: 'سیل درخواست',
  'plain-network': 'شبکهٔ رمزنشده',
  'weak-pass': 'گذرواژهٔ ضعیف'
}
