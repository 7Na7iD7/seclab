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
