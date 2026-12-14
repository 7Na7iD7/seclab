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
