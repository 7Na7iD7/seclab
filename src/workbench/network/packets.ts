import type { FlowKind, SimEvent } from '@/core/netsim'

export const TRAVEL = 1.6

export type Dot = { key: string; x: number; y: number; kind: FlowKind; drop: boolean; fade: number; p: number; verdict: SimEvent['verdict']; reason?: SimEvent['reason']; at?: string; seg: [string, string]; f: number }

export const dotsAt = (byTick: SimEvent[][], cursor: number, pos: Map<string, { x: number; y: number }>, floodEvery = 6): Dot[] => {
  const out: Dot[] = []
  const from = Math.max(0, Math.floor(cursor - TRAVEL - 0.9))
  for (let k = from; k <= Math.floor(cursor) && k < byTick.length; k++) {
    const evs = byTick[k]
    const age = cursor - k
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i]
      if (e.kind === 'flood' && i % floodEvery !== 0) continue
      const ids = e.path.slice(0, e.stop + 1)
      const pts = ids.map((id) => pos.get(id)).filter(Boolean) as { x: number; y: number }[]
      if (pts.length < 2) continue
      const jitter = ((i * 37) % 10) / 10
      const a = age - jitter * 0.4
      if (a < 0) continue
      const p = Math.min(1, a / TRAVEL)
      const seg = (pts.length - 1) * p
      const si = Math.min(pts.length - 2, Math.floor(seg))
      const f = seg - si
      const dropped = e.verdict === 'dropped'
      const lingering = p >= 1
      if (lingering && !dropped) continue
      out.push({
        key: `${k}-${i}`,
        x: pts[si].x + (pts[si + 1].x - pts[si].x) * f,
        y: pts[si].y + (pts[si + 1].y - pts[si].y) * f,
        kind: e.kind,
        drop: dropped && lingering,
        fade: lingering ? Math.max(0, 1 - (age - TRAVEL) / 0.9) : 1,
        p,
        verdict: e.verdict,
        reason: e.reason,
        at: e.at,
        seg: [ids[si], ids[si + 1]],
        f
      })
    }
  }
  return out
}
