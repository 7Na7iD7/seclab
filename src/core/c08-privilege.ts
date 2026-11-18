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
