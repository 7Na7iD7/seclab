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
