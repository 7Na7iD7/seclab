export type Role = 'student' | 'teacher' | 'registrar' | 'admin'
export type Res = 'grades' | 'projects'
export type Act = 'read' | 'write'
export type Model = 'acl' | 'dac' | 'mac' | 'rbac' | 'abac'

export type Subject = { id: string; name: string; role: Role }
export type Ctx = { org: boolean; hour: number }
export type Request = { user: string; res: Res; act: Act; ctx: Ctx }

export type Policy = {
  acl: Record<Res, Record<string, Act[]>>
  owner: Record<Res, string>
  grants: Record<Res, Record<string, Act[]>>
  clearance: Record<string, number>
  label: Record<Res, number>
  rbac: Record<Role, string[]>
}

export type Reason = { text: string; pass: boolean }
export type Decision = { allow: boolean; reasons: Reason[] }

export const SUBJECTS: Subject[] = [
  { id: 'ali', name: 'علی (دانشجو)', role: 'student' },
  { id: 'rad', name: 'دکتر راد (استاد)', role: 'teacher' },
  { id: 'reg', name: 'مریم (کارشناس آموزش)', role: 'registrar' },
  { id: 'adm', name: 'رضا (مدیر سامانه)', role: 'admin' }
]

export const RES_LABEL: Record<Res, string> = { grades: 'نمره‌ها', projects: 'پروژه‌ها' }
export const ACT_LABEL: Record<Act, string> = { read: 'خواندن', write: 'نوشتن' }
export const ROLE_LABEL: Record<Role, string> = {
  student: 'دانشجو',
  teacher: 'استاد',
  registrar: 'کارشناس آموزش',
  admin: 'مدیر'
}
export const LEVELS = ['عمومی', 'داخلی', 'محرمانه', 'بسیار محرمانه']
export const SENSITIVITY: Record<Res, 'low' | 'high'> = { grades: 'high', projects: 'low' }
export const WORK_START = 8
export const WORK_END = 16

export const RES_LIST: Res[] = ['grades', 'projects']
export const ACT_LIST: Act[] = ['read', 'write']
export const ROLE_LIST: Role[] = ['student', 'teacher', 'registrar', 'admin']
export const MODELS: Model[] = ['acl', 'dac', 'mac', 'rbac', 'abac']

export const subjectOf = (id: string): Subject => SUBJECTS.find((s) => s.id === id) || SUBJECTS[0]

const perm = (r: Res, a: Act) => r + ':' + a

export function defaultPolicy(): Policy {
  const rbac: Record<Role, string[]> = {
    student: [perm('grades', 'read'), perm('projects', 'read'), perm('projects', 'write')],
    teacher: [perm('grades', 'read'), perm('grades', 'write'), perm('projects', 'read'), perm('projects', 'write')],
    registrar: [perm('grades', 'read'), perm('projects', 'read')],
    admin: [perm('grades', 'read'), perm('projects', 'read'), perm('projects', 'write')]
  }
  const acl: Policy['acl'] = { grades: {}, projects: {} }
  for (const s of SUBJECTS) {
    for (const r of RES_LIST) {
      acl[r][s.id] = ACT_LIST.filter((a) => rbac[s.role].includes(perm(r, a)))
    }
  }
  const owner: Policy['owner'] = { grades: 'reg', projects: 'rad' }
  const grants: Policy['grants'] = { grades: {}, projects: {} }
  for (const s of SUBJECTS) {
    for (const r of RES_LIST) {
      grants[r][s.id] = s.id === owner[r] ? [] : [...acl[r][s.id]]
    }
  }
  return {
    acl,
    owner,
    grants,
    clearance: { ali: 1, rad: 2, reg: 2, adm: 3 },
    label: { grades: 2, projects: 1 },
    rbac
  }
}

export const inWorkingHours = (h: number) => h >= WORK_START && h < WORK_END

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
