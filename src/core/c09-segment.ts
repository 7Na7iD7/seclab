export type Zone = 'guest' | 'staff' | 'servers' | 'db' | 'admin'
export type Node = { id: string; label: string; zone: Zone; x: number; y: number; crown?: boolean }

export const ZONE_LABEL: Record<Zone, string> = {
  guest: 'مهمان',
  staff: 'کارکنان',
  servers: 'سرورها',
  db: 'پایگاه داده',
  admin: 'مدیریت'
}

export const NODES: Node[] = [
  { id: 'g1', label: 'گوشی مهمان', zone: 'guest', x: 60, y: 50 },
  { id: 'g2', label: 'لپ‌تاپ مهمان', zone: 'guest', x: 60, y: 130 },
  { id: 's1', label: 'رایانهٔ کارمند', zone: 'staff', x: 190, y: 50 },
  { id: 's2', label: 'لپ‌تاپ کارمند', zone: 'staff', x: 190, y: 130 },
  { id: 'w1', label: 'سرور وب', zone: 'servers', x: 320, y: 50 },
  { id: 'a1', label: 'سرور برنامه', zone: 'servers', x: 320, y: 130 },
  { id: 'd1', label: 'پایگاه داده مالی', zone: 'db', x: 450, y: 50, crown: true },
  { id: 'm1', label: 'ایستگاه مدیر', zone: 'admin', x: 450, y: 130, crown: true }
]

export const ALLOWED: [string, string][] = [
  ['s1', 'w1'],
  ['s2', 'w1'],
  ['w1', 'a1'],
  ['a1', 'd1'],
  ['m1', 'w1'],
  ['m1', 'a1'],
  ['m1', 'd1']
]

export function edges(segmented: boolean): [string, string][] {
  if (segmented) return ALLOWED
  const out: [string, string][] = []
  for (const a of NODES) for (const b of NODES) if (a.id !== b.id) out.push([a.id, b.id])
  return out
}

export function reachable(start: string, segmented: boolean): string[] {
  const es = edges(segmented)
  const seen = new Set<string>([start])
  const queue = [start]
  while (queue.length) {
    const cur = queue.shift() as string
    for (const [a, b] of es) {
      if (a === cur && !seen.has(b)) {
        seen.add(b)
        queue.push(b)
      }
    }
  }
  seen.delete(start)
  return [...seen]
}

export const crownReached = (start: string, segmented: boolean): string[] => {
  const r = reachable(start, segmented)
  return NODES.filter((n) => n.crown && r.includes(n.id)).map((n) => n.id)
}
