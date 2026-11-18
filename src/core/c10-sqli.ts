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
