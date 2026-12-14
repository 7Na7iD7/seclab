export const NODES: Node[] = [
  { id: 'g1', label: 'گوشی مهمان', zone: 'guest', x: 60, y: 50 },
  { id: 'g2', label: 'لپ‌تاپ مهمان', zone: 'guest', x: 60, y: 130 },
  { id: 's1', label: 'رایانهٔ کارمند', zone: 'staff', x: 190, y: 50 },
  { id: 's2', label: 'لپ‌تاپ کارمند', zone: 'staff', x: 190, y: 130 },
  { id: 'w1', label: 'سرور وب', zone: 'servers', x: 320, y: 50 },
  { id: 'a1', label: 'سرور برنامه', zone: 'servers', x: 320, y: 130 },
  { id: 'd1', label: 'پایگاه داده مالی', zone: 'db', x: 450, y: 50, crown: true },
  { id: 'm1', label: 'ایستگاه مدیر', zone: 'admin', x: 450, y: 130, crown: true }
]

export const ALLOWED: [string, string][] = [
  ['s1', 'w1'],
  ['s2', 'w1'],
  ['w1', 'a1'],
  ['a1', 'd1'],
  ['m1', 'w1'],
  ['m1', 'a1'],
  ['m1', 'd1']
]

export function edges(segmented: boolean): [string, string][] {
  if (segmented) return ALLOWED
  const out: [string, string][] = []
  for (const a of NODES) for (const b of NODES) if (a.id !== b.id) out.push([a.id, b.id])
  return out
}

export function reachable(start: string, segmented: boolean): string[] {
  const es = edges(segmented)
  const seen = new Set<string>([start])
  const queue = [start]
  while (queue.length) {
    const cur = queue.shift() as string
    for (const [a, b] of es) {
      if (a === cur && !seen.has(b)) {
        seen.add(b)
        queue.push(b)
      }
    }
  }
  seen.delete(start)
  return [...seen]
}

export const crownReached = (start: string, segmented: boolean): string[] => {
  const r = reachable(start, segmented)
  return NODES.filter((n) => n.crown && r.includes(n.id)).map((n) => n.id)
}

export type WifiKind = 'open' | 'wep' | 'wpa2' | 'wpa3'

export const WIFI: Record<WifiKind, { label: string; base: number; note: string }> = {
  open: { label: 'باز (بدون رمز)', base: 90, note: 'ترافیک بدون رمزنگاری در هوا قابل شنود است.' },
  wep: { label: 'WEP', base: 85, note: 'منسوخ و در چند دقیقه قابل شکستن است.' },
  wpa2: { label: 'WPA2', base: 35, note: 'با رمز قوی مناسب است؛ رمز ضعیف قابل حدس‌زدن آفلاین است.' },
  wpa3: { label: 'WPA3', base: 15, note: 'احراز هویت مقاوم‌تر در برابر حدس رمز آفلاین.' }
}

export function wifiRisk(kind: WifiKind, strongPass: boolean, guestSeparated: boolean): number {
  let r = WIFI[kind].base
  if (kind === 'wpa2' || kind === 'wpa3') r += strongPass ? 0 : 25
  if (!guestSeparated) r += 15
  return Math.max(0, Math.min(100, r))
}

export const wifiTone = (r: number): 'ok' | 'warn' | 'bad' => (r < 35 ? 'ok' : r < 65 ? 'warn' : 'bad')

export type Prop = { label: string; vpn: boolean; tls: boolean }

export const PROPS: Prop[] = [
  { label: 'رمزنگاری مسیر بین دو نقطه', vpn: true, tls: true },
  { label: 'محافظت همهٔ برنامه‌های دستگاه', vpn: true, tls: false },
  { label: 'احراز هویت سرور مقصد (گواهی)', vpn: false, tls: true },
  { label: 'سالم‌بودن دستگاه کاربر', vpn: false, tls: false },
  { label: 'امن‌بودن خود سایت یا برنامه', vpn: false, tls: false },
  { label: 'پنهان‌کردن مقصد از شبکهٔ محلی', vpn: true, tls: false }
]

export type Posture = 'healthy' | 'outdated' | 'unmanaged'
export type Privilege = 'user' | 'admin'
export type Sensitivity = 'low' | 'mid' | 'high'
export type Network = 'office' | 'home' | 'public'
export type ZtInput = { mfa: boolean; posture: Posture; privilege: Privilege; sensitivity: Sensitivity; network: Network }
export type Decision = 'allow' | 'stepup' | 'deny'
export type ZtResult = { decision: Decision; deny: string[]; step: string[]; ok: string[] }

export function decide(i: ZtInput): ZtResult {
  const deny: string[] = []
  const step: string[] = []
  const ok: string[] = []
  if (i.posture === 'unmanaged' && i.sensitivity !== 'low') deny.push('دستگاه مدیریت‌نشده به منبع غیرعمومی دسترسی ندارد')
  if (i.posture === 'unmanaged' && i.privilege === 'admin') deny.push('دسترسی مدیریتی از دستگاه مدیریت‌نشده ممنوع است')
  if (i.network === 'public' && i.privilege === 'admin') deny.push('دسترسی مدیریتی از شبکهٔ عمومی ممنوع است')
  if (!i.mfa && i.sensitivity === 'high') step.push('منبع حساس است؛ تأیید هویت چندعاملی لازم است')
  if (!i.mfa && i.privilege === 'admin') step.push('دسترسی مدیریتی بدون چندعاملی پذیرفته نمی‌شود')
  if (!i.mfa && i.network === 'public' && i.sensitivity !== 'low') step.push('شبکهٔ عمومی؛ هویت باید دوباره تأیید شود')
  if (i.posture === 'outdated' && i.sensitivity === 'high') step.push('وضعیت دستگاه قدیمی است؛ پس از به‌روزرسانی دوباره بررسی شود')
  if (i.mfa) ok.push('چندعاملی انجام شده است')
  if (i.posture === 'healthy') ok.push('وضعیت دستگاه سالم است')
  if (i.sensitivity === 'low') ok.push('منبع کم‌حساسیت است')
  if (i.network === 'office') ok.push('محل شبکه فقط یکی از نشانه‌هاست، نه دلیل اعتماد')
  const decision: Decision = deny.length ? 'deny' : step.length ? 'stepup' : 'allow'
  return { decision, deny, step, ok }
}

export function perimeter(i: ZtInput, vpn: boolean): Decision {
  return i.network === 'office' || vpn ? 'allow' : 'deny'
}

export type SameSite = 'None' | 'Lax' | 'Strict'

export type CsrfCfg = { token: boolean; sameSite: SameSite; origin: boolean; attack: boolean }

export type Actor = 'victim' | 'evil' | 'bank'

export type Step = { from: Actor; to: Actor; label: string; tone: 'info' | 'ok' | 'bad' | 'warn' }

export type Outcome = { steps: Step[]; accepted: boolean; cookieSent: boolean; reason: string }

export const simulate = (cfg: CsrfCfg): Outcome => {
  const steps: Step[] = [{ from: 'victim', to: 'bank', label: 'ورود به سایت بانک؛ کوکی نشست ذخیره می‌شود', tone: 'ok' }]
  if (!cfg.attack) {
    steps.push({ from: 'victim', to: 'bank', label: 'انتقال وجه از خود صفحهٔ بانک (با کوکی و توکن)', tone: 'info' })
    steps.push({ from: 'bank', to: 'victim', label: 'پذیرفته شد؛ درخواست معتبر و آگاهانه است', tone: 'ok' })
    return { steps, accepted: true, cookieSent: true, reason: 'درخواست مشروع از مبدأ خود سایت است' }
  }
  steps.push({ from: 'victim', to: 'evil', label: 'بازدید از یک صفحهٔ مخرب در تب دیگر', tone: 'warn' })
  steps.push({ from: 'evil', to: 'victim', label: 'فرم انتقال وجه خودکار ارسال می‌شود', tone: 'bad' })
  const cookieSent = cfg.sameSite === 'None'
  steps.push({
    from: 'victim',
    to: 'bank',
    label: cookieSent ? 'مرورگر کوکی نشست را خودکار همراه درخواست می‌فرستد' : 'SameSite مانع ارسال کوکی در درخواست میان‌سایتی می‌شود',
    tone: cookieSent ? 'bad' : 'ok'
  })
  let reason = ''
  if (!cookieSent) reason = 'درخواست بدون کوکی رسید و احراز هویت نشد'
  else if (cfg.origin) reason = 'مبدأ درخواست (evil.example) با سایت بانک یکی نیست'
  else if (cfg.token) reason = 'توکن CSRF همراه درخواست نبود؛ مهاجم آن را نمی‌داند'
  const accepted = reason === ''
  steps.push({
    from: 'bank',
    to: 'victim',
    label: accepted ? 'پذیرفته شد: انتقال وجه بدون اطلاع کاربر انجام شد' : 'رد شد: ' + reason,
    tone: accepted ? 'bad' : 'ok'
  })
  return { steps, accepted, cookieSent, reason: accepted ? 'کوکی معتبر بود و هیچ بررسی مبدأ/توکنی وجود نداشت' : reason }
}

export type HardId = 'daily' | 'updates' | 'services' | 'perms' | 'nocrack' | 'av'

export const CHECKS: { id: HardId; label: string; hint: string; weight: number }[] = [
  { id: 'daily', label: 'کار روزانه با حساب غیرمدیر', hint: 'دسترسی مدیر فقط هنگام نیاز', weight: 22 },
  { id: 'updates', label: 'سیستم‌عامل و نرم‌افزارها به‌روز هستند', hint: 'وصله‌ها بر اساس ریسک نصب می‌شوند', weight: 22 },
  { id: 'services', label: 'سرویس‌های بلااستفاده غیرفعال شده‌اند', hint: 'سطح حمله کوچک‌تر می‌شود', weight: 16 },
  { id: 'perms', label: 'مجوز فایل‌ها و پوشه‌ها بر اساس نیاز واقعی', hint: 'نه بیشتر از لازم', weight: 16 },
  { id: 'nocrack', label: 'نرم‌افزار ناشناس/کرک‌شده و ماکروی غیرضروری اجرا نمی‌شود', hint: 'این‌ها سطح خطر را بالا می‌برند', weight: 16 },
  { id: 'av', label: 'آنتی‌ویروس/EDR فعال است', hint: 'یک لایهٔ دفاعی، نه جایگزین بقیه', weight: 8 }
]

export const score = (on: Record<HardId, boolean>): number => CHECKS.reduce((a, c) => a + (on[c.id] ? c.weight : 0), 0)

export const verdict = (on: Record<HardId, boolean>): 'avOnly' | 'weak' | 'fair' | 'strong' => {
  const s = score(on)
  const others = s - (on.av ? 8 : 0)
  if (on.av && others < 40) return 'avOnly'
  if (s < 50) return 'weak'
  if (s < 85) return 'fair'
  return 'strong'
}

export type FieldKind = 'quantity' | 'name' | 'email'

export type Layers = { validation: boolean; encoding: boolean; params: boolean }

export type FieldRule = { label: string; max: number; pattern: RegExp; hint: string; sample: string }

export const FIELD_RULES: Record<FieldKind, FieldRule> = {
  quantity: { label: 'تعداد کالا', max: 2, pattern: /^[1-9]\d?$/, hint: 'فقط عدد ۱ تا ۹۹', sample: '3' },
  name: { label: 'نام کالا', max: 20, pattern: /^[\p{L}\p{N} ._-]+$/u, hint: 'حروف، رقم و فاصله، حداکثر ۲۰ نویسه', sample: "O'Brien <b>Book</b>" },
  email: { label: 'ایمیل', max: 40, pattern: /^[^\s@<>'"]+@[^\s@<>'"]+\.[a-z]{2,}$/i, hint: 'قالب نشانی ایمیل', sample: 'ali@example.com' }
}

export type Validation = { ok: boolean; reasons: string[] }

export const validateInput = (kind: FieldKind, value: string): Validation => {
  const rule = FIELD_RULES[kind]
  const reasons: string[] = []
  if (value.length === 0) reasons.push('مقدار خالی است')
  if (value.length > rule.max) reasons.push('طول از حد مجاز بیشتر است')
  if (value.length > 0 && !rule.pattern.test(value)) reasons.push('قالب یا نوع مقدار مجاز نیست')
  return { ok: reasons.length === 0, reasons }
}

