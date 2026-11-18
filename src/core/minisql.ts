export type Cell = string | number
export type Table = { cols: string[]; rows: Cell[][] }
export type Db = Record<string, Table>
export type Out = { columns: string[]; rows: Cell[][] }

export class SqlError extends Error {}

type Tok = { t: 'str' | 'num' | 'id' | 'op' | 'sym' | 'param'; v: string }

const tokenize = (sql: string): Tok[] => {
  const out: Tok[] = []
  let i = 0
  while (i < sql.length) {
    const c = sql[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (c === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++
      continue
    }
    if (c === '#') {
      while (i < sql.length && sql[i] !== '\n') i++
      continue
    }
    if (c === "'") {
      let s = ''
      i++
      let closed = false
      while (i < sql.length) {
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") {
            s += "'"
            i += 2
            continue
          }
          closed = true
          i++
          break
        }
        s += sql[i++]
      }
      if (!closed) throw new SqlError('Unclosed quotation mark after the character string')
      out.push({ t: 'str', v: s })
      continue
    }
    const num = /^\d+(\.\d+)?/.exec(sql.slice(i))
    if (num) {
      out.push({ t: 'num', v: num[0] })
      i += num[0].length
      continue
    }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(sql.slice(i))
    if (id) {
      out.push({ t: 'id', v: id[0] })
      i += id[0].length
      continue
    }
    const op = /^(<=|>=|<>|!=|=|<|>)/.exec(sql.slice(i))
    if (op) {
      out.push({ t: 'op', v: op[0] })
      i += op[0].length
      continue
    }
    if ('(),*;'.includes(c)) {
      out.push({ t: 'sym', v: c })
      i++
      continue
    }
    if (c === '?') {
      out.push({ t: 'param', v: '?' })
      i++
      continue
    }
    throw new SqlError(`Unexpected character '${c}'`)
  }
  return out
}

type Opd = { k: 'col'; n: string } | { k: 'lit'; v: Cell }
type Expr = { k: 'or'; a: Expr; b: Expr } | { k: 'and'; a: Expr; b: Expr } | { k: 'not'; a: Expr } | { k: 'cmp'; op: string; l: Opd; r: Opd } | { k: 'val'; v: Opd }
type Sel = { items: ({ k: 'star' } | Opd)[]; table: string; where?: Expr }

const KW = new Set(['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'LIKE', 'UNION', 'ALL'])

class Parser {
  p = 0
  constructor(
    private toks: Tok[],
    private params: Cell[]
  ) {}
  private peek = (): Tok | undefined => this.toks[this.p]
  private isKw = (k: string) => {
    const t = this.peek()
    return !!t && t.t === 'id' && t.v.toUpperCase() === k
  }
  private eatKw = (k: string) => {
    if (!this.isKw(k)) throw new SqlError(`Syntax error: expected ${k}${this.peek() ? ` near '${this.peek()!.v}'` : ' at end of input'}`)
    this.p++
  }
  private isSym = (s: string) => this.peek()?.t === 'sym' && this.peek()!.v === s
  private operand(): Opd {
    const t = this.peek()
    if (!t) throw new SqlError('Syntax error: unexpected end of input')
    this.p++
    if (t.t === 'str') return { k: 'lit', v: t.v }
    if (t.t === 'num') return { k: 'lit', v: Number(t.v) }
    if (t.t === 'param') {
      if (!this.params.length) throw new SqlError('Missing bound parameter')
      return { k: 'lit', v: this.params.shift() as Cell }
    }
    if (t.t === 'id' && !KW.has(t.v.toUpperCase())) return { k: 'col', n: t.v }
    throw new SqlError(`Syntax error near '${t.v}'`)
  }
  private primary(): Expr {
    if (this.isSym('(')) {
      this.p++
      const e = this.or()
      if (!this.isSym(')')) throw new SqlError("Syntax error: expected ')'")
      this.p++
      return e
    }
    if (this.isKw('NOT')) {
      this.p++
      return { k: 'not', a: this.primary() }
    }
    const l = this.operand()
    const t = this.peek()
    if (t && (t.t === 'op' || (t.t === 'id' && t.v.toUpperCase() === 'LIKE'))) {
      this.p++
      return { k: 'cmp', op: t.v.toUpperCase(), l, r: this.operand() }
    }
    return { k: 'val', v: l }
  }
  private and(): Expr {
    let a = this.primary()
    while (this.isKw('AND')) {
      this.p++
      a = { k: 'and', a, b: this.primary() }
    }
    return a
  }
  private or(): Expr {
    let a = this.and()
    while (this.isKw('OR')) {
      this.p++
      a = { k: 'or', a, b: this.and() }
    }
    return a
  }
  select(): Sel {
    this.eatKw('SELECT')
    const items: Sel['items'] = []
    if (this.isSym('*')) {
      this.p++
      items.push({ k: 'star' })
    } else {
      items.push(this.operand())
      while (this.isSym(',')) {
        this.p++
        items.push(this.operand())
      }
    }
    this.eatKw('FROM')
    const t = this.peek()
    if (!t || t.t !== 'id') throw new SqlError('Syntax error: expected table name')
    this.p++
    const sel: Sel = { items, table: t.v }
    if (this.isKw('WHERE')) {
      this.p++
      sel.where = this.or()
    }
    return sel
  }
  statement(): Sel[] {
    const sels = [this.select()]
    while (this.isKw('UNION')) {
      this.p++
      if (this.isKw('ALL')) this.p++
      sels.push(this.select())
    }
    if (this.isSym(';')) this.p++
    if (this.p < this.toks.length) throw new SqlError(`Syntax error near '${this.toks[this.p].v}'`)
    return sels
  }
}

const norm = (v: Cell) => String(v).toLowerCase()
const same = (a: Cell, b: Cell) => (typeof a === 'number' && typeof b === 'number' ? a === b : norm(a) === norm(b))
const like = (v: Cell, pat: Cell) => new RegExp('^' + String(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i').test(String(v))

const value = (o: Opd, table: Table, row: Cell[]): Cell => {
  if (o.k === 'lit') return o.v
  const i = table.cols.findIndex((c) => c.toLowerCase() === o.n.toLowerCase())
  if (i < 0) throw new SqlError(`Unknown column '${o.n}'`)
  return row[i]
}

const test = (e: Expr, table: Table, row: Cell[]): boolean => {
  if (e.k === 'or') return test(e.a, table, row) || test(e.b, table, row)
  if (e.k === 'and') return test(e.a, table, row) && test(e.b, table, row)
  if (e.k === 'not') return !test(e.a, table, row)
  if (e.k === 'val') return Number(value(e.v, table, row)) !== 0
  const l = value(e.l, table, row)
  const r = value(e.r, table, row)
  switch (e.op) {
    case '=':
      return same(l, r)
    case '<>':
    case '!=':
      return !same(l, r)
    case 'LIKE':
      return like(l, r)
    case '<':
      return Number(l) < Number(r)
    case '>':
      return Number(l) > Number(r)
    case '<=':
      return Number(l) <= Number(r)
    default:
      return Number(l) >= Number(r)
  }
}

export const runSql = (db: Db, sql: string, params: Cell[] = []): Out => {
  const sels = new Parser(tokenize(sql), [...params]).statement()
  let columns: string[] = []
  const rows: Cell[][] = []
  sels.forEach((s, idx) => {
    const table = db[s.table.toLowerCase()]
    if (!table) throw new SqlError(`Table '${s.table}' doesn't exist`)
    const cols = s.items.flatMap((it) => (it.k === 'star' ? table.cols : [it.k === 'col' ? it.n : String(it.v)]))
    if (idx === 0) columns = cols
    else if (cols.length !== columns.length) throw new SqlError('The used SELECT statements have a different number of columns')
    for (const row of table.rows) {
      if (s.where && !test(s.where, table, row)) continue
      rows.push(s.items.flatMap((it) => (it.k === 'star' ? row : [value(it, table, row)])))
    }
  })
  return { columns, rows }
}
