export const JOBS: Job[] = [
  {
    id: 'registrar',
    label: 'کارشناس آموزش',
    tasks: [
      { id: 't1', label: 'ثبت اصلاح نمره پس از تصمیم شورا', needs: ['grades.write', 'grades.read'] },
      { id: 't2', label: 'مشاهدهٔ فهرست دانشجویان کلاس', needs: ['students.read'] },
      { id: 't3', label: 'ثبت درخواست پرداخت حق‌التدریس', needs: ['pay.create'] }
    ]
  },
  {
    id: 'finance',
    label: 'کارشناس مالی',
    tasks: [
      { id: 't1', label: 'بررسی و تأیید درخواست پرداخت', needs: ['pay.approve'] },
      { id: 't2', label: 'مشاهدهٔ لاگ تراکنش‌ها', needs: ['logs.read'] }
    ]
  },
  {
    id: 'service',
    label: 'حساب سرویس پشتیبان‌گیری',
    tasks: [
      { id: 't1', label: 'خواندن داده‌ها برای نسخهٔ پشتیبان', needs: ['grades.read', 'students.read'] }
    ]
  }
]

export const allPermIds = (): string[] => PERMS.map((p) => p.id)

export function neededBy(job: Job): string[] {
  const s = new Set<string>()
  for (const t of job.tasks) for (const n of t.needs) s.add(n)
  return [...s]
}

export type Assessment = {
  excess: string[]
  missing: string[]
  working: Record<string, boolean>
  score: number
  grade: 'ok' | 'warn' | 'bad'
}

export function assess(job: Job, granted: string[]): Assessment {
  const g = new Set(granted)
  const need = neededBy(job)
  const excess = [...g].filter((x) => !need.includes(x))
  const missing = need.filter((x) => !g.has(x))
  const working: Record<string, boolean> = {}
  for (const t of job.tasks) working[t.id] = t.needs.every((n) => g.has(n))
  const total = PERMS.length - need.length
  const score = total === 0 ? 0 : excess.length / total
  const grade = missing.length > 0 ? 'bad' : excess.length === 0 ? 'ok' : 'warn'
  return { excess, missing, working, score, grade }
}

export type SodInput = { requester: string; approver: string; enforce: boolean; approverCanApprove: boolean }
export type SodResult = { ok: boolean; reason: string }

export function sodCheck(i: SodInput): SodResult {
  if (!i.approverCanApprove) return { ok: false, reason: 'تأییدکننده نقش تأیید پرداخت ندارد.' }
  if (i.enforce && i.requester === i.approver) {
    return { ok: false, reason: 'تفکیک وظایف: درخواست‌دهنده و تأییدکننده باید دو فرد متفاوت باشند.' }
  }
  if (i.requester === i.approver) return { ok: true, reason: 'یک نفر هم درخواست داد و هم تأیید کرد؛ هیچ کنترل دومی وجود ندارد.' }
  return { ok: true, reason: 'فرد دوم درخواست را بررسی و تأیید کرد.' }
}

export type Tool = 'ids' | 'ips' | 'edr' | 'siem' | 'waf' | 'honeypot'
export type Cap = 'detect' | 'block' | 'correlate'
export type EventId = 'scan' | 'malware' | 'sqli' | 'login' | 'lateral'

export const TOOLS: Tool[] = ['ids', 'ips', 'edr', 'siem', 'waf', 'honeypot']
export const CAPS: Cap[] = ['detect', 'block', 'correlate']
export const TOOL_LABEL: Record<Tool, string> = { ids: 'IDS', ips: 'IPS', edr: 'EDR', siem: 'SIEM', waf: 'WAF', honeypot: 'Honeypot' }
export const CAP_LABEL: Record<Cap, string> = { detect: 'تشخیص', block: 'مسدودسازی', correlate: 'همبسته‌سازی' }

export const EVENTS: { id: EventId; label: string; note: string }[] = [
  { id: 'scan', label: 'پویش درگاه‌ها از اینترنت', note: 'ترافیک شبکه‌ای با الگوی پویش' },
  { id: 'malware', label: 'بدافزار روی لپ‌تاپ کارمند', note: 'رفتار مشکوک فرایند روی میزبان' },
  { id: 'sqli', label: 'درخواست تزریق SQL به سایت', note: 'الگوی حمله در لایهٔ HTTP' },
  { id: 'login', label: 'ورود مشکوک از کشور غیرمعمول', note: 'ناهنجاری در لاگ احراز هویت' },
  { id: 'lateral', label: 'حرکت جانبی بین سرورها', note: 'اتصال غیرعادی داخل شبکه' }
]

export const MATRIX: Record<EventId, Partial<Record<Tool, Cap[]>>> = {
  scan: { ids: ['detect'], ips: ['detect', 'block'], siem: ['correlate'], honeypot: ['detect'] },
  malware: { edr: ['detect', 'block'], siem: ['correlate'], ids: ['detect'] },
  sqli: { waf: ['detect', 'block'], ips: ['detect', 'block'], ids: ['detect'], siem: ['correlate'] },
  login: { siem: ['detect', 'correlate'], edr: ['detect'] },
  lateral: { ids: ['detect'], edr: ['detect', 'block'], siem: ['correlate'], honeypot: ['detect'], ips: ['block'] }
}

export type Coverage = { caps: Record<Cap, Tool[]>; score: number }

export function coverage(event: EventId, enabled: Tool[]): Coverage {
  const caps: Record<Cap, Tool[]> = { detect: [], block: [], correlate: [] }
  for (const t of enabled) for (const c of MATRIX[event][t] || []) caps[c].push(t)
  const score = CAPS.filter((c) => caps[c].length > 0).length / CAPS.length
  return { caps, score }
}

export function totalCoverage(enabled: Tool[]): number {
  let s = 0
  for (const e of EVENTS) s += coverage(e.id, enabled).score
  return s / EVENTS.length
}

export type Action = 'allow' | 'deny'
export type Proto = 'tcp' | 'udp' | 'icmp'
export type Zone = 'internet' | 'staff' | 'dmz' | 'db'

export type Rule = { id: number; action: Action; proto: Proto | 'any'; port: number | 'any'; src: Zone | 'any'; dst: Zone | 'any' }
export type Packet = { proto: Proto; port: number; src: Zone; dst: Zone }
export type Verdict = { action: Action; index: number }
export type Shadow = { index: number; by: number; redundant: boolean }

export const ZONES: Zone[] = ['internet', 'staff', 'dmz', 'db']
export const ZONE_LABEL: Record<Zone | 'any', string> = {
  internet: 'اینترنت',
  staff: 'شبکهٔ کارکنان',
  dmz: 'سرور وب',
  db: 'پایگاه داده',
  any: 'هر کدام'
}

export const SAMPLE_PACKETS: Packet[] = [
  { proto: 'tcp', port: 443, src: 'internet', dst: 'dmz' },
  { proto: 'tcp', port: 80, src: 'internet', dst: 'dmz' },
  { proto: 'tcp', port: 22, src: 'internet', dst: 'dmz' },
  { proto: 'tcp', port: 5432, src: 'internet', dst: 'db' },
  { proto: 'tcp', port: 5432, src: 'dmz', dst: 'db' },
  { proto: 'tcp', port: 5432, src: 'staff', dst: 'db' },
  { proto: 'tcp', port: 443, src: 'staff', dst: 'internet' },
  { proto: 'udp', port: 53, src: 'staff', dst: 'internet' },
  { proto: 'icmp', port: 0, src: 'internet', dst: 'staff' },
  { proto: 'tcp', port: 3389, src: 'internet', dst: 'staff' }
]

export const matches = (r: Rule, p: Packet): boolean =>
  (r.proto === 'any' || r.proto === p.proto) &&
  (r.port === 'any' || r.port === p.port) &&
  (r.src === 'any' || r.src === p.src) &&
  (r.dst === 'any' || r.dst === p.dst)

export function evaluate(rules: Rule[], p: Packet): Verdict {
  const i = rules.findIndex((r) => matches(r, p))
  return i < 0 ? { action: 'deny', index: -1 } : { action: rules[i].action, index: i }
}

const covers = <T>(a: T | 'any', b: T | 'any'): boolean => a === 'any' || a === b

export function findShadowed(rules: Rule[]): Shadow[] {
  const out: Shadow[] = []
  for (let j = 1; j < rules.length; j++) {
    for (let i = 0; i < j; i++) {
      const a = rules[i]
      const b = rules[j]
      if (covers(a.proto, b.proto) && covers(a.port, b.port) && covers(a.src, b.src) && covers(a.dst, b.dst)) {
        out.push({ index: j, by: i, redundant: a.action === b.action })
        break
      }
    }
  }
  return out
}

export function describe(r: Rule): string {
  const p = r.proto === 'any' ? 'هر پروتکل' : r.proto.toUpperCase()
  const port = r.port === 'any' ? 'هر درگاه' : String(r.port)
  return `${p}/${port} از ${ZONE_LABEL[r.src]} به ${ZONE_LABEL[r.dst]}`
}

export function defaultRules(): Rule[] {
  return [
    { id: 1, action: 'allow', proto: 'tcp', port: 443, src: 'any', dst: 'dmz' },
    { id: 2, action: 'allow', proto: 'tcp', port: 5432, src: 'dmz', dst: 'db' },
    { id: 3, action: 'allow', proto: 'any', port: 'any', src: 'staff', dst: 'any' },
    { id: 4, action: 'deny', proto: 'tcp', port: 22, src: 'internet', dst: 'any' },
    { id: 5, action: 'deny', proto: 'tcp', port: 5432, src: 'internet', dst: 'db' }
  ]
}

export type Zone = 'guest' | 'staff' | 'servers' | 'db' | 'admin'
export type Node = { id: string; label: string; zone: Zone; x: number; y: number; crown?: boolean }

export const ZONE_LABEL: Record<Zone, string> = {
  guest: 'مهمان',
  staff: 'کارکنان',
  servers: 'سرورها',
  db: 'پایگاه داده',
  admin: 'مدیریت'
}

