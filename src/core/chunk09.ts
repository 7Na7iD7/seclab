export type Sev = 'critical' | 'high' | 'medium'

export type Pkg = {
  id: string
  name: string
  version: string
  parent: string | null
  vuln?: { sev: Sev; fixed: string }
  abandoned?: boolean
  sig: 'valid' | 'invalid' | 'unsigned'
  pinned: boolean
  verified: boolean
  removed: boolean
}

const mk = (id: string, version: string, parent: string | null, extra: Partial<Pkg> = {}): Pkg => ({
  id,
  name: id,
  version,
  parent,
  sig: 'valid',
  pinned: false,
  verified: false,
  removed: false,
  ...extra
})

export const initialPkgs = (): Pkg[] => [
  mk('web-framework', '4.1.0', null),
  mk('template-lib', '2.0.3', 'web-framework', { abandoned: true }),
  mk('http-parser', '1.3.0', 'web-framework', { vuln: { sev: 'high', fixed: '1.4.2' } }),
  mk('image-codec', '3.2.0', null, { vuln: { sev: 'critical', fixed: '3.3.1' } }),
  mk('zlib-wrapper', '1.0.0', 'image-codec', { sig: 'invalid' }),
  mk('date-utils', '0.9.5', null, { abandoned: true, sig: 'unsigned' }),
  mk('logger', '2.2.0', null)
]

const SEV_POINTS: Record<Sev, number> = { critical: 35, high: 22, medium: 10 }

export const riskOf = (p: Pkg): number => {
  if (p.removed) return 0
  let r = 0
  if (p.vuln) r += SEV_POINTS[p.vuln.sev]
  if (p.abandoned) r += 12
  r += p.verified ? (p.sig === 'invalid' ? 30 : 0) : 6
  if (!p.pinned) r += 2
  return r
}

export const totalRisk = (pkgs: Pkg[]): number => pkgs.reduce((a, p) => a + riskOf(p), 0)

export type Action = 'update' | 'pin' | 'verify' | 'remove'

export const apply = (pkgs: Pkg[], id: string, action: Action): Pkg[] =>
  pkgs.map((p) => {
    if (p.id !== id || p.removed) return p
    if (action === 'update') return p.vuln ? { ...p, version: p.vuln.fixed, vuln: undefined } : p
    if (action === 'pin') return { ...p, pinned: true }
    if (action === 'verify') return { ...p, verified: true }
    return { ...p, removed: true }
  })

export const childrenOf = (pkgs: Pkg[], id: string | null): Pkg[] => pkgs.filter((p) => p.parent === id)

import { encodeHtml } from './c10-input'

export { encodeHtml }

export type Ctx = 'html' | 'attr' | 'js' | 'url'

export const encodeAttr = (s: string): string => encodeHtml(s).replace(/`/g, '&#96;')

export const encodeJs = (s: string): string =>
  Array.from(s)
    .map((ch) => {
      if (/[A-Za-z0-9 ,._-]/.test(ch)) return ch
      const code = ch.codePointAt(0) as number
      return code < 256 ? '\\x' + code.toString(16).padStart(2, '0') : '\\u' + code.toString(16).padStart(4, '0')
    })
    .join('')

export const encodeUrl = (s: string): string => encodeURIComponent(s)

export const ENCODERS: Record<Ctx, (s: string) => string> = {
  html: encodeHtml,
  attr: encodeAttr,
  js: encodeJs,
  url: encodeUrl
}

export const CONTEXTS: { id: Ctx; label: string; place: string; rule: string }[] = [
  { id: 'html', label: 'متن صفحهٔ HTML', place: '<p>مقدار</p>', rule: 'کدگذاری HTML برای & < > " \'' },
  { id: 'attr', label: 'مقدار یک ویژگی (attribute)', place: '<input value="مقدار">', rule: 'کدگذاری HTML همراه با نقل‌قول‌ها' },
  { id: 'js', label: 'رشته‌ای داخل جاوااسکریپت', place: "var s = 'مقدار';", rule: 'گریز \\x و \\u برای نویسه‌های غیرحروفی' },
  { id: 'url', label: 'بخشی از نشانی (URL)', place: '/search?q=مقدار', rule: 'درصدگذاری (percent-encoding)' }
]

export const findTagLike = (s: string): string[] => s.match(/<\/?[a-zA-Z][^>]*>/g) ?? []

export type SnippetKind = 'inline' | 'handler' | 'same-origin' | 'cross-origin' | 'nonce-inline'

export type Snippet = { id: string; label: string; kind: SnippetKind }

export const SNIPPETS: Snippet[] = [
  { id: 's1', label: 'اسکریپت درون‌خطی در بدنهٔ صفحه', kind: 'inline' },
  { id: 's2', label: 'رویداد درون‌خطی روی یک دکمه (onclick)', kind: 'handler' },
  { id: 's3', label: 'فایل اسکریپت از دامنهٔ خود سایت', kind: 'same-origin' },
  { id: 's4', label: 'فایل اسکریپت از دامنهٔ خارجی', kind: 'cross-origin' },
  { id: 's5', label: 'اسکریپت درون‌خطی دارای nonce معتبر', kind: 'nonce-inline' }
]

export type Policy = 'none' | 'self' | 'strict'

export const POLICIES: Record<Policy, { label: string; header: string }> = {
  none: { label: 'بدون CSP', header: '—' },
  self: { label: "فقط خود سایت", header: "script-src 'self'" },
  strict: { label: 'سخت‌گیرانه با nonce', header: "script-src 'nonce-R4nd0m'" }
}

export const cspBlocks = (policy: Policy, kind: SnippetKind): boolean => {
  if (policy === 'none') return false
  if (policy === 'self') return kind !== 'same-origin'
  return kind !== 'nonce-inline'
}

export type LayerId = 'tls' | 'kdf' | 'mfa' | 'rbac' | 'safecode' | 'segment' | 'logging' | 'backup'
export type Effect = 'block' | 'detect'

export const LAYERS: { id: LayerId; label: string; hint: string }[] = [
  { id: 'tls', label: 'HTTPS/TLS', hint: 'محافظت از ارتباط وب' },
  { id: 'kdf', label: 'ذخیرهٔ گذرواژه با KDF و Salt', hint: 'verifier به‌جای رمز' },
  { id: 'mfa', label: 'MFA برای حساب‌های حساس', hint: 'عامل دوم' },
  { id: 'rbac', label: 'RBAC و مجوزدهی سمت سرور', hint: 'هر درخواست بررسی شود' },
  { id: 'safecode', label: 'پرس‌وجوی پارامتری و کدگذاری خروجی', hint: 'دفاع در برابر تزریق' },
  { id: 'segment', label: 'بخش‌بندی شبکه و محدودیت مدیریت', hint: 'جلوگیری از حرکت جانبی' },
  { id: 'logging', label: 'ثبت رخداد و پایش', hint: 'کشف و هشدار' },
  { id: 'backup', label: 'پشتیبان جدا و آزموده', hint: 'بازیابی' }
]

export type Attack = { id: string; label: string; note: string; by: Partial<Record<LayerId, Effect>> }

export const ATTACKS: Attack[] = [
  { id: 'sniff', label: 'شنود رمز و نشست روی شبکهٔ عمومی', note: 'مهاجم روی مسیر وب', by: { tls: 'block' } },
  { id: 'dbleak', label: 'افشای پایگاه داده و شکستن گذرواژه‌ها', note: 'هش ضعیف یا بدون نمک', by: { kdf: 'block', logging: 'detect' } },
  { id: 'stuffing', label: 'ورود با رمز لو رفتهٔ کاربر از سایت دیگر', note: 'استفادهٔ مجدد از رمز', by: { mfa: 'block', logging: 'detect' } },
  { id: 'idor', label: 'دانشجو با تغییر شناسه نمرهٔ دیگران را می‌بیند', note: 'Broken Access Control', by: { rbac: 'block', logging: 'detect' } },
  { id: 'sqli', label: 'تزریق SQL در فیلد جست‌وجو', note: 'ورودی به ساختار دستور راه می‌یابد', by: { safecode: 'block', logging: 'detect' } },
  { id: 'xss', label: 'XSS ذخیره‌شده در بخش نظرات', note: 'کد در مرورگر قربانی', by: { safecode: 'block', logging: 'detect' } },
  { id: 'lateral', label: 'حرکت جانبی از سرور وب به پایگاه داده', note: 'شبکه تخت', by: { segment: 'block', logging: 'detect' } },
  { id: 'insider', label: 'تغییر بی‌ردپای نمره توسط حساب دارای اختیار زیاد', note: 'سوءاستفاده از مجوز', by: { rbac: 'block', logging: 'detect' } },
  { id: 'ransom', label: 'باج‌افزار روی سرورها', note: 'دسترس‌پذیری داده', by: { backup: 'block', segment: 'detect', logging: 'detect' } },
  { id: 'adminpub', label: 'ورود مدیر از شبکهٔ عمومی', note: 'حساب پرقدرت', by: { mfa: 'block', segment: 'block', logging: 'detect' } }
]

export const verdictFor = (a: Attack, on: Set<LayerId>): { r: 'block' | 'detect' | 'fail'; by: LayerId[] } => {
  const hit = (Object.keys(a.by) as LayerId[]).filter((k) => on.has(k))
  const blockers = hit.filter((k) => a.by[k] === 'block')
  if (blockers.length) return { r: 'block', by: blockers }
  if (hit.length) return { r: 'detect', by: hit }
  return { r: 'fail', by: [] }
}

export const layerLabel = (id: LayerId): string => LAYERS.find((l) => l.id === id)?.label ?? id

export const coverageOf = (on: Set<LayerId>): number => ATTACKS.reduce((a, x) => a + (verdictFor(x, on).r === 'block' ? 1 : verdictFor(x, on).r === 'detect' ? 0.6 : 0), 0) / ATTACKS.length

export const attacksCoveredBy = (id: LayerId): { attack: Attack; effect: Effect }[] =>
  ATTACKS.filter((a) => a.by[id]).map((a) => ({ attack: a, effect: a.by[id] as Effect }))

export type Prop = 'c' | 'i' | 'a'
export type Hit = Record<Prop, number>

export const PROPS: { id: Prop; label: string; en: string; hint: string }[] = [
  { id: 'c', label: 'محرمانگی', en: 'Confidentiality', hint: 'فقط افراد مجاز اطلاعات را ببینند' },
  { id: 'i', label: 'یکپارچگی', en: 'Integrity', hint: 'اطلاعات بدون اجازه تغییر نکند' },
  { id: 'a', label: 'دسترس‌پذیری', en: 'Availability', hint: 'سرویس و داده در زمان نیاز در دسترس باشد' }
]

export type Asset = { id: string; label: string; blurb: string; weight: Hit }

export const ASSETS: Asset[] = [
  { id: 'records', label: 'سوابق پزشکی بیماران', blurb: 'نشت آن آبروی افراد را می‌برد و تغییرش جان را به خطر می‌اندازد.', weight: { c: 5, i: 4, a: 3 } },
  { id: 'payment', label: 'درگاه پرداخت', blurb: 'هر تغییر یا توقف آن مستقیم پول و اعتماد را از بین می‌برد.', weight: { c: 4, i: 5, a: 5 } },
  { id: 'news', label: 'سایت خبری', blurb: 'محتوای عمومی است ولی باید درست و همیشه باز باشد.', weight: { c: 1, i: 4, a: 4 } },
  { id: 'lab', label: 'داده‌های پژوهشی آزمایشگاه', blurb: 'سال‌ها کار؛ دست‌کاری آن نتیجه‌ها را بی‌اعتبار می‌کند.', weight: { c: 4, i: 5, a: 2 } }
]

export type Incident = { id: string; label: string; story: string; hit: Hit }

