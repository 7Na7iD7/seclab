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
