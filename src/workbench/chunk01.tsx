import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'
import type { Hit } from '@/core/cia'

export type Orb = { id: string; label: string; hit: Hit }

type Props = { orbs: Orb[]; prot: Hit; dark: boolean; view: 'iso' | 'top' | 'side' }

const PROPS = ['c', 'i', 'a'] as const
const NAMES = { c: 'محرمانگی', i: 'یکپارچگی', a: 'دسترس‌پذیری' }
const COLORS = { c: 0x7ea4ff, i: 0xb58bff, a: 0x3de0a8 }
const R = 5.2
const H = 6
const vert = (k: number) => {
  const a = Math.PI / 2 + (k * Math.PI * 2) / 3
  return new THREE.Vector3(Math.cos(a) * R, 0, -Math.sin(a) * R + 0.8)
}
const fa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export default function Triad3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.orbs.map((o) => o.id).join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const spark = glowSprite('rgba(255,255,255,1)')

    const slab = new THREE.Mesh(new RoundedBoxGeometry(24, 0.22, 20, 4, 0.1), metal(0x1b2547, { roughness: 0.5 }))
    slab.position.y = -0.04
    slab.receiveShadow = true
    scene.add(slab)

    const vs = [0, 1, 2].map(vert)
    const tri = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(vs.map((v) => new THREE.Vector2(v.x, -v.z)))), new THREE.MeshBasicMaterial({ color: 0x5f7fff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }))
    tri.rotation.x = -Math.PI / 2
    tri.position.y = 0.1
    scene.add(tri)
    const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(vs.map((v) => new THREE.Vector3(v.x, 0.14, v.z))), new THREE.LineBasicMaterial({ color: 0x9fb3ff, transparent: true, opacity: 0.7, toneMapped: false }))
    scene.add(edge)

    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x9fb3ff, emissiveIntensity: 1.2, toneMapped: false }))
    core.position.set(0, 2.2, 0.8 - 1.2)
    const coreWire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.3, toneMapped: false }))
    coreWire.position.copy(core.position)
    scene.add(core, coreWire)

    type P = { tube: THREE.Mesh; fill: THREE.Mesh; cap: THREE.Mesh; label: ReturnType<typeof makeLabel>; pct: ReturnType<typeof makeLabel>; shake: number; pos: THREE.Vector3 }
    const pillars: P[] = PROPS.map((k, idx) => {
      const pos = vs[idx]
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.3, 40), metal(0x2a3760))
      base.position.set(pos.x, 0.15, pos.z)
      base.castShadow = true
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, H, 36, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x8fb0ff, transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }))
      tube.position.set(pos.x, 0.3 + H / 2, pos.z)
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1, 32), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: COLORS[k], emissiveIntensity: 1.1, toneMapped: false }))
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 10, 48), new THREE.MeshBasicMaterial({ color: COLORS[k], toneMapped: false }))
      cap.rotation.x = Math.PI / 2
      const label = makeLabel(NAMES[k], '#ffffff', 0.9)
      label.position.set(pos.x, H + 1.8, pos.z)
      const pct = makeLabel('', '#ffffff', 0.8)
      pct.position.set(pos.x, H + 0.9, pos.z)
      scene.add(base, tube, fill, cap, label, pct)
      return { tube, fill, cap, label, pct, shake: 0, pos }
    })

    type O = { g: THREE.Group; mesh: THREE.Mesh; halo: THREE.Sprite; label: ReturnType<typeof makeLabel>; phase: number; bolt: THREE.Line; boltT: number; target: number }
    const orbs: O[] = ref.current.orbs.map((o, k) => {
      const g = new THREE.Group()
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0x1a0a10, emissive: 0xff4d6d, emissiveIntensity: 1.6, toneMapped: false, roughness: 0.3 }))
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff4d6d, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))
      halo.scale.setScalar(2.2)
      const label = makeLabel(o.label, '#ff9aaa', 0.55)
      label.position.y = 1.2
      g.add(mesh, halo, label)
      scene.add(g)
      const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0, toneMapped: false }))
      bolt.frustumCulled = false
      scene.add(bolt)
      return { g, mesh, halo, label, phase: (k / Math.max(1, ref.current.orbs.length)) * Math.PI * 2, bolt, boltT: 0, target: 0 }
    })

    let lastView = ''
    const fire = new Array(orbs.length).fill(0).map((_, k) => 0.8 + k * 0.55)
    const tmp = new THREE.Vector3()

    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        const pos = p.view === 'top' ? [0, 34, 0.1] : p.view === 'side' ? [0, 7, 27] : [0, 15, 22]
        stage.camera.position.set(pos[0], pos[1], pos[2])
        stage.controls.target.set(0, 2, 0)
        stage.controls.update()
      }
      PROPS.forEach((k, idx) => {
        const pl = pillars[idx]
        const v = Math.max(0.02, p.prot[k] / 100)
        const cur = pl.fill.scale.y
        const h = cur + (v * H - cur) * Math.min(1, dt * 4)
        pl.fill.scale.y = Math.max(0.05, h)
        pl.fill.position.set(pl.pos.x + Math.sin(t * 60) * pl.shake * 0.08, 0.3 + pl.fill.scale.y / 2, pl.pos.z)
        pl.cap.position.set(pl.pos.x, 0.3 + pl.fill.scale.y, pl.pos.z)
        const col = new THREE.Color().setHSL(0.02 + 0.34 * v, 0.85, 0.55)
        ;(pl.fill.material as THREE.MeshStandardMaterial).emissive.copy(col).lerp(new THREE.Color(COLORS[k]), 0.35)
        ;(pl.cap.material as THREE.MeshBasicMaterial).color.copy(col)
        pl.pct.setText(`${fa(p.prot[k])}٪ حفاظت`, '#' + col.getHexString())
        pl.shake = Math.max(0, pl.shake - dt * 3)
      })
      core.rotation.set(t * 0.6, t * 0.9, 0)
      coreWire.rotation.set(-t * 0.4, t * 0.5, 0)
      const avg = (p.prot.c + p.prot.i + p.prot.a) / 300
      ;(core.material as THREE.MeshStandardMaterial).emissive.setHSL(0.02 + 0.34 * avg, 0.85, 0.55)

      orbs.forEach((o, k) => {
        const it = p.orbs[k]
        if (!it) return
        const a = t * 0.35 + o.phase
        o.g.position.set(Math.cos(a) * 10.5, 3.2 + Math.sin(t * 1.3 + k) * 0.5, Math.sin(a) * 8.2 + 0.8)
        o.mesh.rotation.set(t * 1.2, t * 0.8, 0)
        fire[k] -= dt
        if (fire[k] <= 0) {
          fire[k] = 2.2 + (k % 3) * 0.4
          const best = PROPS.reduce((m, q, ix) => (it.hit[q] > it.hit[PROPS[m]] ? ix : m), 0)
          o.target = best
          o.boltT = 0.45
          const strength = it.hit[PROPS[best]]
          if (strength > 0.04) {
            pillars[best].shake = Math.min(1, strength + 0.2)
            tmp.set(pillars[best].pos.x, 3, pillars[best].pos.z)
            stage.fx.burst(tmp, strength > 0.3 ? 0xff4d6d : 0x35f0a8, Math.round(8 + strength * 24), 3 + strength * 2)
          }
        }
        o.boltT = Math.max(0, o.boltT - dt)
        const bm = o.bolt.material as THREE.LineBasicMaterial
        const s = it.hit[PROPS[o.target]]
        bm.opacity = o.boltT > 0 ? Math.min(1, 0.25 + s) : 0
        bm.color.setHex(s > 0.3 ? 0xff4d6d : 0x35f0a8)
        const pos = o.bolt.geometry.attributes.position as THREE.BufferAttribute
        const pt = pillars[o.target].pos
        pos.setXYZ(0, o.g.position.x, o.g.position.y, o.g.position.z)
        pos.setXYZ(1, pt.x, 3, pt.z)
        pos.needsUpdate = true
        ;(o.halo.material as THREE.SpriteMaterial).opacity = 0.35 + Math.max(...PROPS.map((q) => it.hit[q])) * 0.5
      })
      stage.bloom.strength = 0.35
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="triad3d" />
}

import { useEffect, useMemo, useState } from 'react'
import { ASSETS, CONTROLS, INCIDENTS, PROPS, grade, protection, residualHit, violated, type Prop } from '@/core/cia'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Select, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Triad3D from './Triad3D'

const GRADE = { weak: { label: 'ضعیف', tone: 'bad' as const }, fair: { label: 'متوسط', tone: 'warn' as const }, good: { label: 'مطلوب', tone: 'ok' as const } }

export default function CiaBench() {
  const [aid, setAid] = useState(ASSETS[0].id)
  const [inc, setInc] = useState<string[]>(['eavesdrop', 'tamper', 'ddos'])
  const [on, setOn] = useState<string[]>([])
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [qi, setQi] = useState(0)
  const [pick, setPick] = useState<Prop[]>([])
  const [shown, setShown] = useState(false)
  const [score, setScore] = useState(0)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const asset = ASSETS.find((a) => a.id === aid)!
  const res = useMemo(() => protection(asset, inc, on), [asset, inc, on])
  const none = useMemo(() => protection(asset, inc, []), [asset, inc])
  const chosen = useMemo(() => CONTROLS.filter((c) => on.includes(c.id)), [on])
  const orbs = useMemo(() => INCIDENTS.filter((x) => inc.includes(x.id)).map((x) => ({ id: x.id, label: x.label, hit: residualHit(x, chosen) })), [inc, chosen])
  const g = GRADE[grade(res.overall)]
  const spent = chosen.reduce((s, c) => s + c.cost, 0)
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

