      m.visible = false
      scene.add(m)
      bursts.push({ m, t0: -9, color: 0 })
    }
    const burst = (pos: THREE.Vector3, color: number, t: number) => {
      const b = bursts.find((x) => t - x.t0 > 1.2) ?? bursts[0]
      b.t0 = t
      b.color = color
      b.m.position.copy(pos)
      b.m.lookAt(stage.camera.position)
    }

    const seen = new Set<number>()
    const caption = makeLabel('', '#ffffff', 1.1)
    caption.position.set(0, 6.5, 0)
    scene.add(caption)
    let capUntil = 0
    let lastView = ''

    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(1.28)
        stage.controls.update()
      }
      for (const s of p.shots) {
        if (seen.has(s.id)) continue
        seen.add(s.id)
        const slot = pool.find((x) => x.done)
        if (!slot) continue
        const pts = s.pts.map((n) => (POINTS[n] ?? POINTS.srv).clone())
        slot.pts = pts
        slot.seg = 0
        slot.dist = 0
        slot.die = s.die ? s.pts.indexOf(s.die) : -1
        slot.color = s.color
        slot.start = t + (s.delay ?? 0)
        slot.done = false
        slot.text = s.text
        ;(slot.m.material as THREE.MeshBasicMaterial).color.set(s.color)
        slot.trail.forEach((x) => (x.material as THREE.MeshBasicMaterial).color.set(s.color))
      }

      for (const pk of pool) {
        if (pk.done) continue
        if (t < pk.start) continue
        if (pk.text && capUntil < t) {
          caption.setText(pk.text, '#ffffff')
          capUntil = t + 2.6
          pk.text = undefined
        }
        const a = pk.pts[pk.seg]
        const b = pk.pts[pk.seg + 1]
        if (!b) {
          pk.done = true
          pk.m.visible = false
          pk.trail.forEach((x) => (x.visible = false))
          continue
        }
        const len = a.distanceTo(b)
        pk.dist += dt * SPEED
        if (pk.dist >= len) {
          pk.seg++
          pk.dist = 0
          const reached = pk.seg
          if (pk.die === reached) {
            burst(pk.pts[reached], 0xff4d6d, t)
            const gi = gates.findIndex((g) => Math.abs(g.group.position.x - pk.pts[reached].x) < 0.01)
            if (gi >= 0) gates[gi].flash = 1
            pk.done = true
            pk.m.visible = false
            pk.trail.forEach((x) => (x.visible = false))
            continue
          }
          if (!pk.pts[pk.seg + 1]) burst(pk.pts[pk.seg], pk.color, t)
          continue
        }
        const f = pk.dist / len
        pk.m.visible = true
        pk.m.position.lerpVectors(a, b, f)
        pk.trail.forEach((x, i) => {
          const back = pk.dist - (i + 1) * 0.55
          x.visible = back > 0
          if (back > 0) x.position.lerpVectors(a, b, back / len)
        })
      }

      bursts.forEach((b) => {
        const age = t - b.t0
        const m = b.m.material as THREE.MeshBasicMaterial
        if (age < 0 || age > 1.2) {
          b.m.visible = false
          return
        }
        b.m.visible = true
        m.color.set(b.color)
        m.opacity = 0.9 * (1 - age / 1.2)
        b.m.scale.setScalar(0.6 + age * 3.2)
      })

      gates.forEach((g, i) => {
        const on = isOn(p.cfg, g.key)
        g.flash = Math.max(0, g.flash - dt * 1.4)
        const fm = g.field.material as THREE.MeshBasicMaterial
        g.field.visible = on || g.flash > 0
        fm.color.set(g.flash > 0 ? 0xff4d6d : 0x35d49a)
        fm.opacity = (on ? 0.14 + Math.sin(t * 2 + i) * 0.03 : 0) + g.flash * 0.6
        g.pil.forEach((m) => {
          const mm = m.material as THREE.MeshStandardMaterial
          mm.emissive.set(g.flash > 0 ? 0xff4d6d : on ? 0x35d49a : 0x4a2030)
          mm.emissiveIntensity = on ? 0.7 + g.flash * 3 : 0.25
        })
        g.label.setText(SHORT[g.key], on ? '#35d49a' : '#ff6a86')
      })

      bmat.opacity = p.breached ? 0.08 + (Math.sin(t * 5) + 1) * 0.04 : 0
      if (capUntil < t) caption.setText('')
      caption.visible = capUntil >= t
      devs.forEach((d) => d.update(t, { hit: false, sel: false, busy: 0.2, alert: false }))
      devs[2].update(t, { hit: p.breached, sel: false, busy: 0.2, alert: false })
      devs[1].update(t, { hit: p.breached, sel: false, busy: 0.3, alert: false })
    })

    return () => {
      off()
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="journey3d" />
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { EVIL_ORIGIN, GOALS, PATCH_KEYS, REZA_COOKIE, SARA_COOKIE, SECURE, VULNERABLE, XSS_PAYLOAD, attribute, createState, necessity, runSuite, sufficiency, victimEvil, victimView, type Config, type Effect, type PatchKey, type Res, type State } from '@/core/portal'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Meter, Mono, Panel, Row, Seg, Stack, Table, Toggle, Verdict } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import { PATCHES } from './patches'
import Journey3D, { type Shot } from './Journey3D'
import { csrfShots, requestShots, viewShots } from './journey'

type LogRow = { n: number; method: string; path: string; status: number; ms: number; blockedBy: PatchKey[]; gained: string[] }

type Sample = { label: string; method: 'GET' | 'POST'; path: string; params: [string, string][]; cookie?: string }

const SAMPLES: Sample[] = [
  { label: 'ورود عادی (رضا)', method: 'POST', path: '/login', params: [['user', 'reza'], ['pass', 'reza123']] },
  { label: 'جست‌وجوی عادی', method: 'GET', path: '/search', params: [['q', 'شبکه']] },
  { label: 'جست‌وجو با آپستروف', method: 'GET', path: '/search', params: [['q', "'"]] },
  { label: "ورود با admin'--", method: 'POST', path: '/login', params: [['user', "admin'--"], ['pass', 'x']] },
  { label: 'ورود با OR 1=1', method: 'POST', path: '/login', params: [['user', "x' OR '1'='1' --"], ['pass', 'x']] },
  { label: 'UNION: خواندن جدول users', method: 'GET', path: '/search', params: [['q', "zzz' UNION SELECT id,name,pass FROM users --"]] },
  { label: 'نمرهٔ شمارهٔ ۱ (با کوکی من)', method: 'GET', path: '/grades', params: [['id', '1']], cookie: REZA_COOKIE },
  { label: 'ثبت نظر با کد مخرب', method: 'POST', path: '/comments', params: [['text', XSS_PAYLOAD]], cookie: REZA_COOKIE },
  { label: 'پروفایل (کوکی سارا)', method: 'GET', path: '/profile', params: [], cookie: SARA_COOKIE }
]


export default function PortalBench() {
  const [cfg, setCfg] = useState<Config>(VULNERABLE)
  const st = useRef<State>(createState())
  const [, bump] = useState(0)
  const [method, setMethod] = useState<'GET' | 'POST'>('GET')
  const [path, setPath] = useState('/search')
  const [params, setParams] = useState<[string, string][]>([['q', 'شبکه']])
  const [cookie, setCookie] = useState('')
  const [res, setRes] = useState<(Res & { sent: string }) | null>(null)
  const [victim, setVictim] = useState<{ title: string; effects: Effect[]; note?: string } | null>(null)
  const [email, setEmail] = useState('evil@attacker.example')
  const [suite, setSuite] = useState<ReturnType<typeof runSuite> | null>(null)
  const [shots, setShots] = useState<Shot[]>([])
  const [log, setLog] = useState<LogRow[]>([])
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const [lastBlock, setLastBlock] = useState<PatchKey[]>([])
  const suff = useMemo(() => sufficiency(), [])
  const need = useMemo(() => necessity(cfg), [cfg])

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const refresh = () => bump((n) => n + 1)
  const send = (m = method, p = path, pr = params, ck = cookie) => {
    const record: Record<string, string> = {}
    for (const [k, v] of pr) if (k) record[k] = v
    const t0 = performance.now()
    const a = attribute(st.current, cfg, { method: m, path: p, params: record, cookie: ck || undefined })
    const r = a.res
    setShots((x) => [...x.slice(-12), ...requestShots(p, a.blockers, a.gained, r.status)])
    setLastBlock(a.blockers)
    setLog((l) => [{ n: l.length + 1, method: m, path: p, status: r.status, ms: Math.max(1, Math.round(performance.now() - t0 + 12 + (p === '/login' ? 18 : 6))), blockedBy: a.blockers, gained: a.gained }, ...l].slice(0, 30))
    if (r.setCookie) setCookie(r.setCookie.split(';')[0])
    setRes({ ...r, sent: `${m} ${p}${pr.length ? '\n' + pr.map(([k, v]) => `${k}=${v}`).join('&') : ''}${ck ? '\nCookie: ' + ck : ''}` })
    refresh()
