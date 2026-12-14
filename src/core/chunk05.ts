export function evaluate(model: Model, p: Policy, q: Request): Decision {
  const s = subjectOf(q.user)
  const rn = RES_LABEL[q.res]
  const an = ACT_LABEL[q.act]
  if (model === 'acl') {
    const ok = (p.acl[q.res][q.user] || []).includes(q.act)
    return {
      allow: ok,
      reasons: [{ text: `در فهرست منبع «${rn}» برای ${s.name} مجوز «${an}» ${ok ? 'ثبت شده است' : 'ثبت نشده است'}`, pass: ok }]
    }
  }
  if (model === 'dac') {
    const isOwner = p.owner[q.res] === q.user
    const granted = (p.grants[q.res][q.user] || []).includes(q.act)
    const ok = isOwner || granted
    return {
      allow: ok,
      reasons: [
        { text: `${s.name} مالک «${rn}» ${isOwner ? 'است و آزادانه تصمیم می‌گیرد' : 'نیست'}`, pass: isOwner },
        {
          text: `مالک مجوز «${an}» را ${granted ? 'به او واگذار کرده است' : 'به او نداده است'}`,
          pass: granted || isOwner
        }
      ]
    }
  }
  if (model === 'mac') {
    const c = p.clearance[q.user] ?? 0
    const l = p.label[q.res]
    const ok = c >= l
    return {
      allow: ok,
      reasons: [
        { text: `برچسب منبع «${rn}»: ${LEVELS[l]} | سطح مجوز کاربر: ${LEVELS[c]}`, pass: ok },
        { text: 'سیاست مرکزی است؛ مالک یا کاربر نمی‌تواند آن را تغییر دهد', pass: true }
      ]
    }
  }
  if (model === 'rbac') {
    const has = p.rbac[s.role].includes(perm(q.res, q.act))
    return {
      allow: has,
      reasons: [
        { text: `نقش کاربر: ${ROLE_LABEL[s.role]}`, pass: true },
        { text: `نقش «${ROLE_LABEL[s.role]}» مجوز «${an}» روی «${rn}» ${has ? 'را دارد' : 'را ندارد'}`, pass: has }
      ]
    }
  }
  const base = p.rbac[s.role].includes(perm(q.res, q.act))
  const strict = q.act === 'write' || SENSITIVITY[q.res] === 'high'
  const hours = inWorkingHours(q.ctx.hour)
  const reasons: Reason[] = [
    { text: `ویژگی نقش (${ROLE_LABEL[s.role]}) برای این عمل ${base ? 'کافی است' : 'کافی نیست'}`, pass: base }
  ]
  if (strict) {
    reasons.push({ text: `عمل حساس است؛ دستگاه سازمانی لازم است (${q.ctx.org ? 'هست' : 'نیست'})`, pass: q.ctx.org })
    reasons.push({ text: `عمل حساس است؛ ساعت کاری لازم است (${hours ? 'در بازه' : 'خارج از بازه'})`, pass: hours })
  } else {
    reasons.push({ text: 'منبع و عمل کم‌حساسیت است؛ شرط دستگاه و ساعت اعمال نمی‌شود', pass: true })
  }
  const allow = reasons.every((r) => r.pass)
  return { allow, reasons }
}

export function evaluateAll(p: Policy, q: Request): Record<Model, Decision> {
  const out = {} as Record<Model, Decision>
  for (const m of MODELS) out[m] = evaluate(m, p, q)
  return out
}

export function toggleIn(list: Act[], a: Act): Act[] {
  return list.includes(a) ? list.filter((x) => x !== a) : [...list, a]
}

export type GradeRow = { id: number; owner: string; name: string; course: string; grade: number }

export const DB: GradeRow[] = [
  { id: 101, owner: 'ali', name: 'علی', course: 'مبانی رایانش امن', grade: 18.5 },
  { id: 102, owner: 'sara', name: 'سارا', course: 'مبانی رایانش امن', grade: 19.75 },
  { id: 103, owner: 'omid', name: 'امید', course: 'مبانی رایانش امن', grade: 14 },
  { id: 104, owner: 'nina', name: 'نینا', course: 'مبانی رایانش امن', grade: 16.25 }
]

export const USERS: Record<string, string> = { ali: 'pass1234' }

export type Session = { user: string } | null

export type Resp = { status: 200 | 401 | 403 | 404; body: string; row?: GradeRow }

export function login(user: string, password: string): Session {
  return USERS[user] !== undefined && USERS[user] === password ? { user } : null
}

export function getGrade(db: GradeRow[], session: Session, id: number, ownerCheck: boolean): Resp {
  if (!session) return { status: 401, body: 'احراز هویت نشده است' }
  const row = db.find((r) => r.id === id)
  if (!row) return { status: 404, body: 'رکوردی با این شناسه وجود ندارد' }
  if (ownerCheck && row.owner !== session.user) return { status: 403, body: 'این رکورد متعلق به شما نیست' }
  return { status: 200, body: `نمرهٔ ${row.name}: ${row.grade}`, row }
}

export const isLeak = (r: Resp, session: Session): boolean =>
  r.status === 200 && !!r.row && !!session && r.row.owner !== session.user

export function uiAllows(db: GradeRow[], session: Session, id: number): boolean {
  const row = db.find((r) => r.id === id)
  return !!session && !!row && row.owner === session.user
}

export type Role = 'student' | 'teacher' | 'registrar' | 'admin'

export type Req = {
  role: Role
  userId: string
  action: 'read' | 'write'
  owner: string
  course: string
  assigned: string[]
  label: number
  clearance: number
  device: 'org' | 'personal'
  hour: number
}

export const acl = (r: Req, list: Record<string, ('read' | 'write')[]>): boolean => (list[r.userId] ?? []).includes(r.action)

export const dac = (r: Req, grants: string[]): boolean => r.userId === r.owner || grants.includes(r.userId)

export const mac = (r: Req): boolean => (r.action === 'read' ? r.clearance >= r.label : r.clearance === r.label)

const ROLE_PERMS: Record<Role, ('read' | 'write')[]> = {
  student: ['read'],
  teacher: ['read', 'write'],
  registrar: ['read', 'write'],
  admin: ['read', 'write']
}

export const rbac = (r: Req): boolean => ROLE_PERMS[r.role].includes(r.action)

export const abac = (r: Req): boolean => {
  if (!rbac(r)) return false
  if (r.role === 'teacher' && !r.assigned.includes(r.course)) return false
  if (r.role === 'student' && r.owner !== r.userId) return false
  if (r.device !== 'org' && r.action === 'write') return false
  if (r.hour < 6 || r.hour > 22) return r.role === 'admin'
  return true
}

export type Doc = { id: number; owner: string; title: string }

export const docs: Doc[] = [
  { id: 101, owner: 'sara', title: 'کارنامهٔ سارا' },
  { id: 102, owner: 'reza', title: 'کارنامهٔ رضا' },
  { id: 103, owner: 'mina', title: 'کارنامهٔ مینا' }
]

export const fetchDoc = (id: number, user: string, checkOwner: boolean): Doc | 'forbidden' | 'missing' => {
  const d = docs.find((x) => x.id === id)
  if (!d) return 'missing'
  if (checkOwner && d.owner !== user) return 'forbidden'
  return d
}

export type Perm = { id: string; label: string }
export type Task = { id: string; label: string; needs: string[] }
export type Job = { id: string; label: string; tasks: Task[] }

export const PERMS: Perm[] = [
  { id: 'grades.read', label: 'مشاهدهٔ نمره‌ها' },
  { id: 'grades.write', label: 'ثبت و ویرایش نمره' },
  { id: 'students.read', label: 'مشاهدهٔ فهرست دانشجویان' },
  { id: 'pay.create', label: 'ثبت درخواست پرداخت' },
  { id: 'pay.approve', label: 'تأیید پرداخت' },
  { id: 'users.manage', label: 'مدیریت حساب‌ها' },
  { id: 'logs.read', label: 'مشاهدهٔ لاگ حسابرسی' },
  { id: 'system.config', label: 'تنظیمات سامانه' }
]

