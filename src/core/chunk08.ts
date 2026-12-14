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

export type Owner = 'buffer' | 'flag' | 'control'

export const LAYOUT: Owner[] = ['buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'buffer', 'flag', 'flag', 'control', 'control']

export const BUFFER_SIZE = 8

export type Cell = { owner: Owner; value: string | null; corrupted: boolean }

export type Status = 'ok' | 'truncated' | 'corrupted' | 'exception'

export type WriteResult = { cells: Cell[]; status: Status; overflow: number; beyond: number }

export const simulateWrite = (input: string, opt: { bounds: boolean; memorySafe: boolean }): WriteResult => {
  const chars = Array.from(input)
  const cells: Cell[] = LAYOUT.map((owner, i) => ({ owner, value: owner === 'buffer' ? null : i < 10 ? '0' : '#', corrupted: false }))
  if (opt.memorySafe && chars.length > BUFFER_SIZE) return { cells, status: 'exception', overflow: 0, beyond: 0 }
  const limit = opt.bounds || opt.memorySafe ? BUFFER_SIZE : LAYOUT.length
  const n = Math.min(chars.length, limit)
  for (let i = 0; i < n; i++) {
    cells[i].value = chars[i]
    cells[i].corrupted = i >= BUFFER_SIZE
  }
  const overflow = Math.max(0, n - BUFFER_SIZE)
  const beyond = opt.bounds || opt.memorySafe ? 0 : Math.max(0, chars.length - LAYOUT.length)
  const status: Status = overflow > 0 ? 'corrupted' : chars.length > n ? 'truncated' : 'ok'
  return { cells, status, overflow, beyond }
}

export type MisId = 'creds' | 'debug' | 'errors' | 'admin' | 'testpages' | 'secrets'

export const ITEMS: { id: MisId; label: string; weight: number; fix: string }[] = [
  { id: 'creds', label: 'حساب‌های پیش‌فرض با گذرواژهٔ پیش‌فرض', weight: 22, fix: 'تغییر یا حذف حساب‌های پیش‌فرض' },
  { id: 'debug', label: 'صفحهٔ اشکال‌زدایی (debug) در محیط واقعی', weight: 18, fix: 'خاموش‌کردن debug در محیط تولید' },
  { id: 'errors', label: 'پیام خطای مفصل برای کاربر', weight: 12, fix: 'پیام عمومی برای کاربر و جزئیات فقط در لاگ' },
  { id: 'admin', label: 'درگاه مدیریتی باز به اینترنت', weight: 18, fix: 'محدودکردن دسترسی مدیریتی' },
  { id: 'testpages', label: 'صفحه/حساب آزمایشی باقی‌مانده', weight: 10, fix: 'حذف حساب و صفحهٔ آزمایشی' },
  { id: 'secrets', label: 'اسرار نرم‌افزاری (secret) داخل کد یا مخزن', weight: 12, fix: 'مدیریت صحیح اسرار' }
]

export const AUTHZ_WEIGHT = 30

export type OwaspState = { on: Record<MisId, boolean>; serverAuthz: boolean }

export const exposure = (s: OwaspState): number => {
  let sum = ITEMS.reduce((a, it) => a + (s.on[it.id] ? it.weight : 0), 0)
  if (!s.serverAuthz) sum += AUTHZ_WEIGHT
  return Math.min(100, sum)
}

export const levelOf = (score: number): 'low' | 'mid' | 'high' => (score < 25 ? 'low' : score < 60 ? 'mid' : 'high')

export const fixes = (s: OwaspState): string[] => {
  const out = ITEMS.filter((it) => s.on[it.id]).map((it) => it.fix)
  if (!s.serverAuthz) out.push('اعمال مجوزدهی در سمت سرور برای هر درخواست')
  return out
}

export type Row = { name: string; category: string; price: number; visible: 0 | 1 }

export const ROWS: Row[] = [
  { name: 'Python Handbook', category: 'books', price: 180, visible: 1 },
  { name: 'Network Basics', category: 'books', price: 150, visible: 1 },
  { name: 'Screwdriver Set', category: 'tools', price: 90, visible: 1 },
  { name: 'Cable Tester', category: 'tools', price: 120, visible: 1 },
  { name: 'Puzzle Cube', category: 'toys', price: 40, visible: 1 },
  { name: 'Staff Only Prototype', category: 'internal', price: 999, visible: 0 }
]

export const PRE = "SELECT name, price FROM products WHERE category = '"
export const POST = "' AND visible = 1"
export const PREPARED = 'SELECT name, price FROM products WHERE category = ? AND visible = 1'

export const buildNaive = (value: string): string => PRE + value + POST

export type Kind = 'data' | 'structure'

export const classify = (input: string): { ch: string; kind: Kind }[] => {
  const out: { ch: string; kind: Kind }[] = []
  let inLit = true
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (c === "'") {
      if (inLit && input[i + 1] === "'") {
        out.push({ ch: c, kind: 'data' }, { ch: c, kind: 'data' })
        i++
      } else {
        out.push({ ch: c, kind: 'structure' })
        inLit = !inLit
      }
    } else out.push({ ch: c, kind: inLit ? 'data' : 'structure' })
  }
  return out
}

export type Result = { ok: true; rows: Row[] } | { ok: false; error: string }

type Masked = { text: string; lits: string[] } | { error: string }

const mask = (sql: string): Masked => {
  let text = ''
  const lits: string[] = []
  let i = 0
  while (i < sql.length) {
    const c = sql[i]
    if (c === "'") {
      let j = i + 1
      let lit = ''
      let closed = false
      while (j < sql.length) {
        if (sql[j] === "'") {
          if (sql[j + 1] === "'") {
            lit += "'"
            j += 2
            continue
          }
          closed = true
          break
        }
        lit += sql[j]
        j++
      }
      if (!closed) return { error: 'رشتهٔ نقل‌قول‌دار بسته نشده است' }
      lits.push(lit)
      text += '§' + (lits.length - 1) + '§'
      i = j + 1
      continue
    }
    if (c === '-' && sql[i + 1] === '-') break
    text += c
    i++
  }
  return { text, lits }
}

const ATOM = /^(\w+|§\d+§)\s*=\s*(\w+|§\d+§)$/

export const runQuery = (sql: string): Result => {
  const m = mask(sql)
  if ('error' in m) return { ok: false, error: m.error }
  const found = /^SELECT name, price FROM products WHERE (.+)$/i.exec(m.text.trim())
  if (!found) return { ok: false, error: 'خطای نحوی در دستور' }
  const groups = found[1].split(/\s+OR\s+/i).map((g) => g.split(/\s+AND\s+/i).map((a) => a.trim()))
  const resolve = (tok: string, row: Row): string => {
    const lit = /^§(\d+)§$/.exec(tok)
    if (lit) return m.lits[+lit[1]]
    if (/^\d+$/.test(tok)) return tok
    if (tok === 'name' || tok === 'category' || tok === 'price' || tok === 'visible') return String(row[tok])
    throw new Error('ستون یا واژهٔ ناشناخته')
  }
  try {
    const rows = ROWS.filter((row) =>
      groups.some((g) =>
        g.every((atom) => {
          const a = ATOM.exec(atom)
          if (!a) throw new Error('خطای نحوی در شرط')
          return resolve(a[1], row) === resolve(a[2], row)
        })
      )
    )
    return { ok: true, rows }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

export const runPrepared = (value: string): Result => ({
  ok: true,
  rows: ROWS.filter((r) => r.category === value && r.visible === 1)
})

