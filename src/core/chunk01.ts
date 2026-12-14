export type Act = 'read' | 'write' | 'delete'
export type RoleId = 'student' | 'teacher' | 'registrar' | 'admin' | 'intern'
export type Kind = 'grades' | 'transcript' | 'exam' | 'studentdb' | 'payroll' | 'audit'

export type User = { id: string; name: string; role: RoleId; clearance: number; courses: string[] }
export type Res = { id: string; title: string; kind: Kind; owner: string; course?: string; label: number }
export type Ctx = { device: 'org' | 'personal'; hour: number }
export type Model = 'dac' | 'mac' | 'rbac' | 'abac'

export const ACTS: Act[] = ['read', 'write', 'delete']
export const ACT_LABEL: Record<Act, string> = { read: 'خواندن', write: 'نوشتن', delete: 'حذف' }
export const ROLE_LABEL: Record<RoleId, string> = { student: 'دانشجو', teacher: 'استاد', registrar: 'آموزش', admin: 'مدیر سامانه', intern: 'کارآموز' }
export const KIND_LABEL: Record<Kind, string> = { grades: 'نمرات درس', transcript: 'کارنامه', exam: 'سؤالات امتحان', studentdb: 'پایگاه دانشجویان', payroll: 'حقوق', audit: 'گزارش ممیزی' }

export const USERS: User[] = [
  { id: 'sara', name: 'سارا', role: 'student', clearance: 1, courses: [] },
  { id: 'reza', name: 'رضا', role: 'student', clearance: 1, courses: [] },
  { id: 'karimi', name: 'دکتر کریمی', role: 'teacher', clearance: 2, courses: ['c1'] },
  { id: 'ahmadi', name: 'دکتر احمدی', role: 'teacher', clearance: 2, courses: ['c2'] },
  { id: 'nasim', name: 'نسیم (آموزش)', role: 'registrar', clearance: 2, courses: [] },
  { id: 'omid', name: 'امید (مدیر)', role: 'admin', clearance: 3, courses: [] },
  { id: 'parsa', name: 'پارسا (کارآموز)', role: 'intern', clearance: 1, courses: [] }
]

export const RESOURCES: Res[] = [
  { id: 'tr-sara', title: 'کارنامهٔ سارا', kind: 'transcript', owner: 'sara', label: 1 },
  { id: 'tr-reza', title: 'کارنامهٔ رضا', kind: 'transcript', owner: 'reza', label: 1 },
  { id: 'gr-c1', title: 'نمرات درس ۱', kind: 'grades', owner: 'karimi', course: 'c1', label: 2 },
  { id: 'gr-c2', title: 'نمرات درس ۲', kind: 'grades', owner: 'ahmadi', course: 'c2', label: 2 },
  { id: 'ex-c1', title: 'سؤالات امتحان درس ۱', kind: 'exam', owner: 'karimi', course: 'c1', label: 3 },
  { id: 'sdb', title: 'پایگاه دانشجویان', kind: 'studentdb', owner: 'nasim', label: 2 },
  { id: 'pay', title: 'فهرست حقوق', kind: 'payroll', owner: 'omid', label: 3 },
  { id: 'log', title: 'گزارش ممیزی', kind: 'audit', owner: 'omid', label: 3 }
]

export const intended = (u: User, r: Res, a: Act, c: Ctx): boolean => {
  if (a === 'write' || a === 'delete') if (c.device !== 'org') return false
  if (c.hour < 6 || c.hour > 22) if (u.role !== 'admin') return false
  if (a === 'delete') return false
  switch (u.role) {
    case 'student':
      return a === 'read' && r.kind === 'transcript' && r.owner === u.id
    case 'teacher':
      return (r.kind === 'grades' || r.kind === 'exam') && !!r.course && u.courses.includes(r.course)
    case 'registrar':
      if (r.kind === 'transcript') return true
      if (r.kind === 'grades') return a === 'read'
      return r.kind === 'studentdb'
    case 'admin':
      return r.kind === 'studentdb' || r.kind === 'audit'
    default:
      return false
  }
}

export type Grants = Record<string, string[]>

export type Rbac = Record<RoleId, Partial<Record<Kind, Act[]>>>

export type AbacRules = { ownerOnly: boolean; course: boolean; device: boolean; hours: boolean; noDelete: boolean; internDeny: boolean }

export type Policy = { grants: Grants; rbac: Rbac; abac: AbacRules }

export const DEFAULT_POLICY: Policy = {
  grants: { 'tr-sara': ['nasim'], 'tr-reza': ['nasim'], 'gr-c1': ['nasim'], 'gr-c2': ['nasim'], sdb: ['omid'], log: [] },
  rbac: {
    student: { transcript: ['read'] },
    teacher: { grades: ['read', 'write'], exam: ['read', 'write'], transcript: ['read'] },
    registrar: { transcript: ['read', 'write'], grades: ['read'], studentdb: ['read', 'write'] },
    admin: { studentdb: ['read', 'write', 'delete'], audit: ['read', 'write', 'delete'], payroll: ['read', 'write'], grades: ['read', 'write'], transcript: ['read', 'write', 'delete'], exam: ['read'] },
    intern: { grades: ['read'], studentdb: ['read'] }
  },
  abac: { ownerOnly: false, course: false, device: false, hours: false, noDelete: false, internDeny: false }
}

export const TUNED_RBAC: Rbac = {
  student: { transcript: ['read'] },
  teacher: { grades: ['read', 'write'], exam: ['read', 'write'] },
  registrar: { transcript: ['read', 'write'], grades: ['read'], studentdb: ['read', 'write'] },
  admin: { studentdb: ['read', 'write'], audit: ['read', 'write'] },
  intern: {}
}

export const FULL_ABAC: AbacRules = { ownerOnly: true, course: true, device: true, hours: true, noDelete: true, internDeny: true }

const rbacAllows = (p: Policy, u: User, r: Res, a: Act) => (p.rbac[u.role][r.kind] ?? []).includes(a)

export const decide = (m: Model, p: Policy, u: User, r: Res, a: Act, c: Ctx): boolean => {
  if (m === 'dac') {
    if (u.id === r.owner) return true
    return (p.grants[r.id] ?? []).includes(u.id) && a === 'read'
  }
  if (m === 'mac') return a === 'read' ? u.clearance >= r.label : u.clearance === r.label
  if (m === 'rbac') return rbacAllows(p, u, r, a)
  const x = p.abac
  if (!rbacAllows(p, u, r, a)) return false
  if (x.ownerOnly && u.role === 'student' && r.owner !== u.id) return false
  if (x.course && u.role === 'teacher' && r.course && !u.courses.includes(r.course)) return false
  if (x.device && a !== 'read' && c.device !== 'org') return false
  if (x.hours && (c.hour < 6 || c.hour > 22) && u.role !== 'admin') return false
  if (x.noDelete && a === 'delete') return false
  if (x.internDeny && u.role === 'intern' && r.kind === 'studentdb') return false
  return true
}

export type Cell = { allow: boolean; want: boolean }

export const matrix = (m: Model, p: Policy, c: Ctx, users = USERS, res = RESOURCES): Record<string, Record<string, Record<Act, Cell>>> => {
  const out: Record<string, Record<string, Record<Act, Cell>>> = {}
  for (const u of users) {
    out[u.id] = {}
    for (const r of res) {
      const row = {} as Record<Act, Cell>
      for (const a of ACTS) row[a] = { allow: decide(m, p, u, r, a, c), want: intended(u, r, a, c) }
      out[u.id][r.id] = row
    }
  }
  return out
}

export type Fit = { total: number; correct: number; over: number; under: number; score: number }

export const fit = (m: Model, p: Policy, c: Ctx): Fit => {
  const mx = matrix(m, p, c)
  let over = 0
  let under = 0
  let correct = 0
  let tp = 0
  let total = 0
  for (const u of Object.values(mx))
    for (const r of Object.values(u))
      for (const cell of Object.values(r)) {
        total++
        if (cell.allow === cell.want) {
          correct++
          if (cell.allow) tp++
        }
        else if (cell.allow) over++
        else under++
      }
  const union = tp + over + under
  return { total, correct, over, under, score: union === 0 ? 1 : tp / union }
}

export type Finding = { kind: 'over' | 'under' | 'sod'; text: string; user: string; res: string; act?: Act }

export const findings = (m: Model, p: Policy, c: Ctx): Finding[] => {
  const mx = matrix(m, p, c)
  const out: Finding[] = []
  for (const u of USERS)
    for (const r of RESOURCES)
      for (const a of ACTS) {
        const cell = mx[u.id][r.id][a]
        if (cell.allow && !cell.want) out.push({ kind: 'over', user: u.id, res: r.id, act: a, text: `${u.name} می‌تواند «${r.title}» را ${ACT_LABEL[a]} کند ولی نباید` })
        if (!cell.allow && cell.want) out.push({ kind: 'under', user: u.id, res: r.id, act: a, text: `${u.name} باید بتواند «${r.title}» را ${ACT_LABEL[a]} کند ولی نمی‌تواند` })
      }
  for (const u of USERS) {
    const g = RESOURCES.filter((r) => r.kind === 'grades' && mx[u.id][r.id].write.allow)
    const a = RESOURCES.filter((r) => r.kind === 'audit' && mx[u.id][r.id].write.allow)
    if (g.length && a.length) out.push({ kind: 'sod', user: u.id, res: a[0].id, text: `${u.name} هم نمرات را تغییر می‌دهد و هم گزارش ممیزی را؛ جداسازی وظایف نقض شده` })
  }
  return out
}

export const PRESETS: { id: string; label: string; model: Model; policy: Policy }[] = [
  { id: 'dac', label: 'DAC (مالک تصمیم می‌گیرد)', model: 'dac', policy: DEFAULT_POLICY },
  { id: 'mac', label: 'MAC (برچسب و مجوز)', model: 'mac', policy: DEFAULT_POLICY },
  { id: 'rbac', label: 'RBAC (نقش)', model: 'rbac', policy: DEFAULT_POLICY },
  { id: 'abac', label: 'ABAC (ویژگی)', model: 'abac', policy: { ...DEFAULT_POLICY, abac: FULL_ABAC } }
]

const enc = new TextEncoder()
const dec = new TextDecoder()

export const utf8 = (s: string): Uint8Array => enc.encode(s)

export const fromUtf8 = (b: Uint8Array): string => dec.decode(b)

export const toHex = (b: Uint8Array | ArrayBuffer): string =>
  Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('')

export const fromHex = (h: string): Uint8Array => {
  const clean = h.replace(/[^0-9a-f]/gi, '')
  const out = new Uint8Array(Math.floor(clean.length / 2))
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return out
}

export const toB64 = (b: Uint8Array | ArrayBuffer): string => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b)
  let s = ''
  for (const x of u) s += String.fromCharCode(x)
  return btoa(s)
}

