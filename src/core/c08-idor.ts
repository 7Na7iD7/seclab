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
