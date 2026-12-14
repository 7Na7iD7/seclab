      <Panel title="باج‌افزار و بازیابی" hint="RPO حداکثر دادهٔ ازدست‌رفته و RTO زمان برگشت سرویس است">
        <div className="cx-controls">
          <Slider label="فاصلهٔ پشتیبان‌گیری" value={bk.intervalH} min={1} max={72} onChange={(v) => setBk({ ...bk, intervalH: v })} format={(v) => `${fa(v)} ساعت`} />
          <Slider label="حجم داده" value={bk.sizeGb} min={50} max={5000} step={50} onChange={(v) => setBk({ ...bk, sizeGb: v })} format={(v) => `${fa(v)} گیگابایت`} />
          <Slider label="سرعت بازیابی" value={bk.speedGbH} min={10} max={1000} step={10} onChange={(v) => setBk({ ...bk, speedGbH: v })} format={(v) => `${fa(v)} گیگابایت/ساعت`} />
          <Toggle label="یک نسخهٔ آفلاین یا غیرقابل‌تغییر" hint="قاعدهٔ ۳-۲-۱" checked={bk.offline} onChange={(v) => setBk({ ...bk, offline: v })} />
          <Toggle label="بازیابی به‌طور دوره‌ای آزموده می‌شود" hint="نسخه‌ای که آزمون نشده، نسخه نیست" checked={bk.tested} onChange={(v) => setBk({ ...bk, tested: v })} />
        </div>
        <div className="bn-stats">
          <Stat label="نتیجه" value={rs.ok ? 'بازیابی ممکن است' : 'بازیابی ناممکن'} tone={rs.ok ? 'ok' : 'bad'} sub={rs.reason} />
          <Stat label="RPO (دادهٔ ازدست‌رفته)" value={`${fa(rs.rpoH)} ساعت`} tone={rs.rpoH <= 4 ? 'ok' : 'warn'} />
          <Stat label="RTO (توقف سرویس)" value={isFinite(rs.rtoH) ? `${fa(rs.rtoH.toFixed(1))} ساعت` : 'بی‌نهایت'} tone={!isFinite(rs.rtoH) ? 'bad' : rs.rtoH <= 8 ? 'ok' : 'warn'} />
        </div>
      </Panel>

      <Panel title="چرخهٔ پاسخ به رخداد" hint="شش مرحله؛ این میز کار مراحل شناسایی و مهار را شبیه‌سازی می‌کند">
        <Row gap={10}>
          {PHASES.map((p, i) => (
            <div key={p.id} className="ir-phase">
              <b>{fa(i + 1)}. {p.label}</b>
              <small>{p.text}</small>
            </div>
          ))}
        </Row>
      </Panel>
    </div>
  )
}

import { useMemo, useRef } from 'react'
import type { Kind, SimEvent, Topology } from '@/core/netsim'

export const ICON: Record<Kind, string> = { internet: '☁️', attacker: '😈', client: '🧑‍💻', web: '🌐', db: '🗄️', fw: '🧱', ids: '🛰️', switch: '🔀' }

const TRAVEL = 1.6
const W = 900
const H = 520

type Props = {
  topo: Topology
  sel: string | null
  linkFrom: string | null
  byTick: SimEvent[][]
  cursor: number
  compromisedAt: Record<string, number>
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
}

const color = (e: SimEvent) => (e.kind === 'legit' ? 'var(--ok)' : e.kind === 'flood' ? 'var(--warn)' : 'var(--bad)')

export default function Board({ topo, sel, linkFrom, byTick, cursor, compromisedAt, onSelect, onMove }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; moved: boolean } | null>(null)
  const pos = useMemo(() => new Map(topo.nodes.map((n) => [n.id, n])), [topo.nodes])

  const toLocal = (cx: number, cy: number) => {
    const el = svg.current
    if (!el) return { x: 0, y: 0 }
    const m = el.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse())
    return { x: Math.max(30, Math.min(W - 30, p.x)), y: Math.max(30, Math.min(H - 40, p.y)) }
  }

  const dots: { key: string; x: number; y: number; c: string; drop: boolean; fade: number; r: number }[] = []
  const from = Math.max(0, Math.floor(cursor - TRAVEL - 0.9))
  for (let k = from; k <= Math.floor(cursor) && k < byTick.length; k++) {
    const evs = byTick[k]
    const age = cursor - k
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i]
      if (e.kind === 'flood' && i % 6 !== 0) continue
      const pts = e.path.slice(0, e.stop + 1).map((id) => pos.get(id)).filter(Boolean) as { x: number; y: number }[]
      if (pts.length < 2) continue
      const jitter = ((i * 37) % 10) / 10
      const p = Math.min(1, Math.max(0, (age - jitter * 0.4) / TRAVEL))
      if (age - jitter * 0.4 < 0) continue
      const seg = (pts.length - 1) * p
      const si = Math.min(pts.length - 2, Math.floor(seg))
      const f = seg - si
      const x = pts[si].x + (pts[si + 1].x - pts[si].x) * f + ((i * 13) % 9) - 4
      const y = pts[si].y + (pts[si + 1].y - pts[si].y) * f + ((i * 7) % 9) - 4
      const dropped = e.verdict === 'dropped'
      const lingering = p >= 1
      if (lingering && !dropped) continue
      dots.push({ key: `${k}-${i}`, x, y, c: color(e), drop: dropped && lingering, fade: lingering ? Math.max(0, 1 - (age - TRAVEL) / 0.9) : 1, r: e.kind === 'flood' ? 2.6 : 3.6 })
    }
  }

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      className="bn-svg"
      onPointerMove={(ev) => {
        const d = drag.current
        if (!d) return
        d.moved = true
        const p = toLocal(ev.clientX, ev.clientY)
        onMove(d.id, p.x, p.y)
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerDown={(ev) => {
        if (ev.target === ev.currentTarget) onSelect(null)
      }}
    >
      <defs>
        <pattern id="bn-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="currentColor" strokeOpacity=".06" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#bn-grid)" pointerEvents="none" />
      {topo.links.map(([a, b]) => {
        const A = pos.get(a)
        const B = pos.get(b)
        if (!A || !B) return null
        return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="currentColor" strokeOpacity=".28" strokeWidth="2" />
      })}
      {dots.map((d) =>
        d.drop ? (
          <text key={d.key} x={d.x} y={d.y + 4} textAnchor="middle" fontSize="11" fill={d.c} opacity={d.fade}>
            ✕
          </text>
        ) : (
          <circle key={d.key} cx={d.x} cy={d.y} r={d.r} fill={d.c} opacity=".9" />
        )
      )}
      {topo.nodes.map((n) => {
        const hit = compromisedAt[n.id] !== undefined && cursor >= compromisedAt[n.id]
        const isSel = sel === n.id
        return (
          <g
            key={n.id}
            transform={`translate(${n.x} ${n.y})`}
            className="bn-node"
            onPointerDown={(ev) => {
              ev.stopPropagation()
              ;(ev.currentTarget as SVGGElement).setPointerCapture?.(ev.pointerId)
              drag.current = { id: n.id, moved: false }
              onSelect(n.id)
            }}
          >
            {hit && <circle r="38" fill="var(--bad)" opacity=".18" className="bn-pulse" />}
            <rect x="-28" y="-28" width="56" height="56" rx="16" fill="var(--glass2)" stroke={hit ? 'var(--bad)' : linkFrom === n.id ? 'var(--warn)' : isSel ? 'var(--acc)' : 'var(--line2)'} strokeWidth={isSel || hit || linkFrom === n.id ? 3 : 1.5} />
            <text textAnchor="middle" y="9" fontSize="26">
              {ICON[n.kind]}
            </text>
            <text textAnchor="middle" y="46" fontSize="12.5" fill="currentColor">
              {n.name}
            </text>
            {n.kind === 'fw' && n.rateLimit > 0 && (
              <text textAnchor="middle" y="-34" fontSize="10" fill="var(--warn)">
                {n.rateLimit}/t
              </text>
            )}
            {n.kind === 'ids' && (
              <text textAnchor="middle" y="-34" fontSize="10" fill={n.mode === 'prevent' ? 'var(--ok)' : 'var(--info)'}>
                {n.mode === 'prevent' ? 'IPS' : 'IDS'}
              </text>
            )}
            {(n.kind === 'web' || n.kind === 'db') && (
              <text textAnchor="middle" y="-34" fontSize="10" fill={n.vulnerable ? 'var(--bad)' : 'var(--ok)'}>
                {n.vulnerable ? 'آسیب‌پذیر' : 'وصله‌شده'}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { Kind, SimEvent, Topology, Node } from '@/core/netsim'
import { Stage } from '../three/stage'
import { makeLabel, type Label } from '../three/labels'
import { attackerDevice, clientDevice, firewallDevice, idsDevice, internetDevice, serverDevice, switchDevice, type Device } from '../three/devices'
import { dotsAt } from './packets'

type Props = {
  topo: Topology
  sel: string | null
  linkFrom: string | null
  byTick: SimEvent[][]
  cursor: number
  compromisedAt: Record<string, number>
  alertsAt: Record<string, number[]>
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
  view: 'iso' | 'top' | 'side'
  dark: boolean
}

