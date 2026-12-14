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

export type Kind = 'internet' | 'attacker' | 'client' | 'web' | 'db' | 'fw' | 'ids' | 'switch'
export type Action = 'allow' | 'deny'
export type Rule = { id: string; action: Action; from: string; to: string; port: number }

export type Node = {
  id: string
  kind: Kind
  name: string
  x: number
  y: number
  rules: Rule[]
  policy: Action
  rateLimit: number
  mode: 'detect' | 'prevent'
  ports: number[]
  vulnerable: boolean
  capacity: number
}

export type Topology = { nodes: Node[]; links: [string, string][] }

export type FlowKind = 'legit' | 'scan' | 'brute' | 'flood' | 'exploit' | 'lateral' | 'exfil'
export type Flow = { id: string; kind: FlowKind; label: string; src: string; dst: string; port: number; rate: number; start: number; end: number; enabled: boolean }

export type Reason = 'firewall' | 'rate' | 'ips' | 'closed' | 'overload' | 'noroute' | 'nofoothold'

export type SimEvent = { t: number; flow: string; kind: FlowKind; path: string[]; stop: number; verdict: 'delivered' | 'dropped'; reason?: Reason; at?: string }
export type Alert = { t: number; ids: string; flow: string; kind: FlowKind; blocked: boolean }
export type Milestone = { t: number; text: string; tone: 'bad' | 'ok' | 'warn'; node?: string }
export type FlowStat = { sent: number; delivered: number; dropped: Record<Reason, number> }
export type Point = { t: number; legitSent: number; legitOk: number; load: number }

export type Result = {
  ticks: number
  events: SimEvent[]
  alerts: Alert[]
  milestones: Milestone[]
  compromisedAt: Record<string, number>
  leaked: boolean
  leakedPackets: number
  perFlow: Record<string, FlowStat>
  series: Point[]
  availability: number
  discovered: string[]
}

export const TICKS = 80
export const BRUTE_THRESHOLD = 25

export const KIND_LABEL: Record<Kind, string> = {
  internet: 'اینترنت',
  attacker: 'مهاجم',
  client: 'کاربر',
  web: 'وب‌سرور',
  db: 'پایگاه داده',
  fw: 'فایروال',
  ids: 'IDS/IPS',
  switch: 'سوئیچ'
}

export const FLOW_LABEL: Record<FlowKind, string> = {
  legit: 'ترافیک مجاز',
  scan: 'پویش پورت',
  brute: 'حدس رمز SSH',
  flood: 'سیل درخواست (DDoS)',
  exploit: 'سوءاستفاده از آسیب‌پذیری',
  lateral: 'حرکت جانبی',
  exfil: 'استخراج داده'
}

export const REASON_LABEL: Record<Reason, string> = {
  firewall: 'قاعدهٔ فایروال',
  rate: 'محدودسازی نرخ',
  ips: 'IPS',
  closed: 'پورت بسته',
  overload: 'اضافه‌بار سرور',
  noroute: 'بدون مسیر',
  nofoothold: 'بدون نفوذ قبلی'
}

const DETECTABLE: Record<FlowKind, boolean> = { legit: false, scan: true, brute: true, flood: true, exploit: false, lateral: true, exfil: true }
const MALICIOUS = (k: FlowKind) => k !== 'legit'

