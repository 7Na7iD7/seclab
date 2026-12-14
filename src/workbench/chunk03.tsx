    const orbGeo = new THREE.SphereGeometry(0.62, hi ? 48 : 28, hi ? 36 : 20)
    const coreGeo = new THREE.IcosahedronGeometry(0.3, 2)
    const wireGeo = new THREE.IcosahedronGeometry(0.47, 1)
    const ringGeo = new THREE.TorusGeometry(0.86, 0.028, 10, 72)
    const tubeGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 24, 1, true)
    const fillGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 18)
    const baseGeo = new THREE.CylinderGeometry(0.66, 0.78, 0.2, 40)
    const haloGeo = new THREE.RingGeometry(0.8, 1.05, 56)
    const satGeo = new THREE.SphereGeometry(0.07, 10, 8)
    const spark = glowSprite('rgba(255,255,255,1)')

    type O = {
      g: THREE.Group
      orbG: THREE.Group
      tube: THREE.Mesh
      fill: THREE.Mesh
      core: THREE.Mesh
      wire: THREE.Mesh
      ring: THREE.Mesh
      halo: THREE.Mesh
      sats: THREE.Mesh[]
      glow: THREE.Sprite
      ghost: THREE.Group
      arc: THREE.Line
      bead: THREE.Sprite
      label: ReturnType<typeof makeLabel>
      cur: THREE.Vector3
      h: number
    }

    const objs: O[] = ref.current.items.map((it) => {
      const g = new THREE.Group()
      const base = new THREE.Mesh(baseGeo, metal(0x2a3760))
      base.position.y = 0.1
      base.castShadow = true
      const halo = new THREE.Mesh(haloGeo, additive(0xffffff, 0.28))
      halo.rotation.x = -Math.PI / 2
      halo.position.y = 0.22
      const tube = new THREE.Mesh(tubeGeo, glassMat())
      const fill = new THREE.Mesh(fillGeo, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff4d6d, emissiveIntensity: 0.8, toneMapped: false }))
      const orbG = new THREE.Group()
      const orb = new THREE.Mesh(orbGeo, glassMat())
      orb.castShadow = false
      const core = new THREE.Mesh(coreGeo, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff4d6d, emissiveIntensity: 1.8, toneMapped: false }))
      const wire = new THREE.Mesh(wireGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35, toneMapped: false }))
      const ring = new THREE.Mesh(ringGeo, additive(0xffffff, 0.8))
      ring.rotation.x = Math.PI / 2.4
      const sats = [0, 1, 2].map(() => new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })))
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff4d6d, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }))
      glow.scale.setScalar(2.4)
      orbG.add(orb, core, wire, ring, glow, ...sats)
      const label = makeLabel(it.label, '#ffffff', 0.62)
      g.add(base, halo, tube, fill, orbG, label)
      scene.add(g)

      const ghost = new THREE.Group()
      ghost.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0x9aa3b8, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false })))
      const gring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.65, 40), additive(0x9aa3b8, 0.5))
      gring.rotation.x = -Math.PI / 2
      gring.position.y = -0.55
      ghost.add(gring)
      scene.add(ghost)

      const lg = new THREE.BufferGeometry().setFromPoints(Array.from({ length: ARC + 1 }, () => new THREE.Vector3()))
      const arc = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0x35f0a8, dashSize: 0.28, gapSize: 0.16, transparent: true, opacity: 0.85, toneMapped: false }))
      arc.frustumCulled = false
      scene.add(arc)
      const bead = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0x35f0a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      bead.scale.setScalar(0.9)
      scene.add(bead)

      return { g, orbG, tube, fill, core, wire, ring, halo, sats, glow, ghost, arc, bead, label, cur: world(it.l0, it.i0), h: 1 }
    })

    const tmp = new THREE.Vector3()
    let lastView = ''
    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.85)
        stage.controls.update()
      }
      const maxAle = Math.max(1, ...p.items.map((x) => x.ale0))
      objs.forEach((o, k) => {
        const it = p.items[k]
        const jit = new THREE.Vector3(((k % 3) - 1) * 0.5, 0, (Math.floor(k / 3) % 3 - 1) * 0.5)
        const target = world(it.l, it.i).add(jit)
        o.cur.lerp(target, Math.min(1, dt * 3.5))
        const h = 0.8 + (it.ale / maxAle) * 4.0
        o.h += (h - o.h) * Math.min(1, dt * 3.5)
        o.g.position.set(o.cur.x, 0.35, o.cur.z)

        const bob = Math.sin(t * 1.8 + k) * 0.09
        o.orbG.position.y = o.h + 0.8 + bob
        const tubeH = o.h + 0.55
        o.tube.scale.y = tubeH
        o.tube.position.y = 0.2 + tubeH / 2
        const rem = Math.max(0.06, Math.min(1, it.ale0 > 0 ? it.ale / it.ale0 : 1))
        const fh = Math.max(0.05, tubeH * rem)
        o.fill.scale.y = fh
        o.fill.position.y = 0.2 + fh / 2

        const col = heat(it.l * it.i, 0.55, 0.9)
        const fm = o.fill.material as THREE.MeshStandardMaterial
        fm.emissive.copy(col)
        const cm = o.core.material as THREE.MeshStandardMaterial
        cm.emissive.copy(col)
        cm.emissiveIntensity = 1.1 + Math.sin(t * 3 + k) * 0.3
        ;(o.glow.material as THREE.SpriteMaterial).color.copy(col)
        ;(o.halo.material as THREE.MeshBasicMaterial).color.copy(col)
        ;(o.ring.material as THREE.MeshBasicMaterial).color.copy(col)
        o.core.rotation.set(t * 0.8, t * 1.1, 0)
        o.wire.rotation.set(-t * 0.5, t * 0.7, 0)
        o.ring.rotation.z = t * 0.9
        o.sats.forEach((s, j) => {
          const a = t * (1.4 + j * 0.3) + (j * Math.PI * 2) / 3
          s.position.set(Math.cos(a) * 0.86, Math.sin(a * 0.7) * 0.3, Math.sin(a) * 0.86)
          ;(s.material as THREE.MeshBasicMaterial).color.copy(col)
        })
        o.halo.scale.setScalar(1 + Math.sin(t * 2.4 + k) * 0.06)
        o.label.position.y = o.h + 2.1 + (k % 3) * 0.55

        const gp = world(it.l0, it.i0).add(jit)
        const moved = Math.hypot(it.l - it.l0, it.i - it.i0) > 0.05
        o.ghost.visible = moved
        o.arc.visible = moved
        o.bead.visible = moved
        o.ghost.position.set(gp.x, 0.9, gp.z)
        o.ghost.rotation.y = t
        if (moved) {
          const pos = o.arc.geometry.attributes.position as THREE.BufferAttribute
          for (let j = 0; j <= ARC; j++) {
            const f = j / ARC
            tmp.set(gp.x + (o.cur.x - gp.x) * f, 0.9 + Math.sin(Math.PI * f) * 1.8, gp.z + (o.cur.z - gp.z) * f)
            pos.setXYZ(j, tmp.x, tmp.y, tmp.z)
          }
          pos.needsUpdate = true
          o.arc.computeLineDistances()
          const bf = (t * 0.35 + k * 0.17) % 1
          o.bead.position.set(gp.x + (o.cur.x - gp.x) * bf, 0.9 + Math.sin(Math.PI * bf) * 1.8, gp.z + (o.cur.z - gp.z) * bf)
        }
      })
      stage.bloom.strength = 0.22
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="risk3d" />
}

import { useEffect, useMemo, useState } from 'react'
import { CONTROLS, RISKS, cvss, optimize, residual, severity, totalAle, vecString, type Vec } from '@/core/risk'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Select, Slider, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Risk3D, { type Item } from './Risk3D'

const SEV: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'mute' }> = {
  none: { label: 'بدون', tone: 'mute' },
  low: { label: 'کم', tone: 'ok' },
  medium: { label: 'متوسط', tone: 'warn' },
  high: { label: 'زیاد', tone: 'bad' },
  critical: { label: 'بحرانی', tone: 'bad' }
}
const LAYER = { prevent: 'پیشگیرانه', detect: 'کشف', recover: 'بازیابی' }

const OPT: Record<keyof Vec, { label: string; opts: { v: string; label: string }[] }> = {
  AV: { label: 'بردار حمله', opts: [{ v: 'N', label: 'شبکه' }, { v: 'A', label: 'مجاور' }, { v: 'L', label: 'محلی' }, { v: 'P', label: 'فیزیکی' }] },
  AC: { label: 'پیچیدگی', opts: [{ v: 'L', label: 'کم' }, { v: 'H', label: 'زیاد' }] },
  PR: { label: 'سطح دسترسی لازم', opts: [{ v: 'N', label: 'هیچ' }, { v: 'L', label: 'کم' }, { v: 'H', label: 'زیاد' }] },
  UI: { label: 'تعامل کاربر', opts: [{ v: 'N', label: 'ندارد' }, { v: 'R', label: 'لازم' }] },
  S: { label: 'دامنه', opts: [{ v: 'U', label: 'بدون تغییر' }, { v: 'C', label: 'تغییر‌یافته' }] },
  C: { label: 'محرمانگی', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] },
  I: { label: 'یکپارچگی', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] },
  A: { label: 'دسترس‌پذیری', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] }
}

export default function RiskBench() {
  const [on, setOn] = useState<string[]>([])
  const [budget, setBudget] = useState(300)
  const [vec, setVec] = useState<Vec>(RISKS[0].vec)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

