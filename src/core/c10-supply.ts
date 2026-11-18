export type Sev = 'critical' | 'high' | 'medium'

export type Pkg = {
  id: string
  name: string
  version: string
  parent: string | null
  vuln?: { sev: Sev; fixed: string }
  abandoned?: boolean
  sig: 'valid' | 'invalid' | 'unsigned'
  pinned: boolean
  verified: boolean
  removed: boolean
}

const mk = (id: string, version: string, parent: string | null, extra: Partial<Pkg> = {}): Pkg => ({
  id,
  name: id,
  version,
  parent,
  sig: 'valid',
  pinned: false,
  verified: false,
  removed: false,
  ...extra
})

export const initialPkgs = (): Pkg[] => [
  mk('web-framework', '4.1.0', null),
  mk('template-lib', '2.0.3', 'web-framework', { abandoned: true }),
  mk('http-parser', '1.3.0', 'web-framework', { vuln: { sev: 'high', fixed: '1.4.2' } }),
  mk('image-codec', '3.2.0', null, { vuln: { sev: 'critical', fixed: '3.3.1' } }),
  mk('zlib-wrapper', '1.0.0', 'image-codec', { sig: 'invalid' }),
  mk('date-utils', '0.9.5', null, { abandoned: true, sig: 'unsigned' }),
  mk('logger', '2.2.0', null)
]

const SEV_POINTS: Record<Sev, number> = { critical: 35, high: 22, medium: 10 }

export const riskOf = (p: Pkg): number => {
  if (p.removed) return 0
  let r = 0
  if (p.vuln) r += SEV_POINTS[p.vuln.sev]
  if (p.abandoned) r += 12
  r += p.verified ? (p.sig === 'invalid' ? 30 : 0) : 6
  if (!p.pinned) r += 2
  return r
}

export const totalRisk = (pkgs: Pkg[]): number => pkgs.reduce((a, p) => a + riskOf(p), 0)

export type Action = 'update' | 'pin' | 'verify' | 'remove'

export const apply = (pkgs: Pkg[], id: string, action: Action): Pkg[] =>
  pkgs.map((p) => {
    if (p.id !== id || p.removed) return p
    if (action === 'update') return p.vuln ? { ...p, version: p.vuln.fixed, vuln: undefined } : p
    if (action === 'pin') return { ...p, pinned: true }
    if (action === 'verify') return { ...p, verified: true }
    return { ...p, removed: true }
  })

export const childrenOf = (pkgs: Pkg[], id: string | null): Pkg[] => pkgs.filter((p) => p.parent === id)
