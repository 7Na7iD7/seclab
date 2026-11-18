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

const HTML_MAP: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const encodeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => HTML_MAP[c])

export const buildNaive = (value: string): string => "SELECT * FROM items WHERE name = '" + value + "'"

export const buildBound = (value: string): { text: string; params: string[] } => ({
  text: 'SELECT * FROM items WHERE name = ?',
  params: [value]
})

export type Exposure = { id: 'logic' | 'markup' | 'sql'; label: string }

export const exposures = (kind: FieldKind, value: string, layers: Layers): Exposure[] => {
  const out: Exposure[] = []
  if (value === '') return out
  if (!layers.validation && !validateInput(kind, value).ok)
    out.push({ id: 'logic', label: 'مقدار نامعتبر بدون هیچ بررسی وارد منطق برنامه می‌شود' })
  if (!layers.encoding && /[<>&"']/.test(value))
    out.push({ id: 'markup', label: 'مرورگر ممکن است بخشی از متن را «کد» تفسیر کند (XSS)' })
  if (!layers.params && /['";]|--/.test(value))
    out.push({ id: 'sql', label: 'ساختار دستور SQL می‌تواند تغییر کند (SQL Injection)' })
  return out
}
