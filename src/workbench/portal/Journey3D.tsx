import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel, type Label } from '../three/labels'
import { attackerDevice, clientDevice, serverDevice, type Device } from '../three/devices'
import { PATCH_KEYS, isOn, type Config, type PatchKey } from '@/core/portal'
import { POS, gx, SPEED } from './journey'

export type Shot = { id: number; pts: string[]; color: number; die?: string; delay?: number; text?: string }

type Props = { cfg: Config; shots: Shot[]; breached: boolean; dark: boolean; view: 'iso' | 'top' | 'side' }

const SHORT: Record<PatchKey, string> = {
  parameterized: 'پرس‌وجوی پارامتری',
  genericErrors: 'خطای عمومی',
  ownerCheck: 'بررسی مالکیت',
  encodeOutput: 'کدگذاری خروجی',
  csp: 'CSP',
  httpOnly: 'HttpOnly',
  sameSite: 'SameSite',
  csrfToken: 'توکن CSRF'
}

const POINTS: Record<string, THREE.Vector3> = Object.fromEntries(Object.entries(POS).map(([k, v]) => [k, new THREE.Vector3(...v)]))

type Gate = { key: PatchKey; group: THREE.Group; field: THREE.Mesh; pil: THREE.Mesh[]; label: Label; flash: number }

type Pk = { m: THREE.Mesh; trail: THREE.Mesh[]; pts: THREE.Vector3[]; seg: number; dist: number; die: number; color: number; start: number; done: boolean; text?: string }

export default function Journey3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const devs: Device[] = []
    const place = (d: Device, name: string, x: number, z: number, rot = 0, c = '#e8eefc') => {
      d.group.position.set(x, 0, z)
      d.group.rotation.y = rot
      const l = makeLabel(name, c)
      l.position.set(0, 4.3, 0)
      d.group.add(l)
      scene.add(d.group)
      devs.push(d)
      return l
    }
    place(attackerDevice(), 'مهاجم (رضا)', -14.5, 0, Math.PI / 2, '#ff8aa0')
    const srv = serverDevice(0x3d8bff, 5, 'web')
    place(srv, 'سرور پرتال', 10, 0, -Math.PI / 2)
    place(serverDevice(0xb06bff, 6, 'db'), 'پایگاه داده', 15, 0, -Math.PI / 2)
    place(clientDevice(), 'سارا (قربانی)', 3, -8)
    place(serverDevice(0xff3358, 4, 'web'), 'سایت مهاجم', -4, 8)
    place(serverDevice(0xff8a2b, 3, 'db'), 'سرور جمع‌آوری مهاجم', -14.5, 8)

    const road = new THREE.Mesh(new THREE.BoxGeometry(31, 0.04, 1.2), new THREE.MeshStandardMaterial({ color: 0x1d2a55, emissive: 0x2c4bd1, emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.4 }))
    road.position.set(0.5, 0.05, 0)
    scene.add(road)
    const roadGlow = new THREE.Mesh(new THREE.BoxGeometry(31, 0.02, 2.6), new THREE.MeshBasicMaterial({ color: 0x3d6bff, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    roadGlow.position.set(0.5, 0.07, 0)
    scene.add(roadGlow)

    const gates: Gate[] = PATCH_KEYS.map((key, i) => {
      const group = new THREE.Group()
      group.position.set(gx(i), 0, 0)
      const mat = new THREE.MeshStandardMaterial({ color: 0x2a3a70, metalness: 0.7, roughness: 0.3, emissive: 0x35d49a, emissiveIntensity: 0.6 })
      const pil: THREE.Mesh[] = []
      for (const z of [-1.6, 1.6]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.8, 0.34), mat.clone())
        p.position.set(0, 1.4, z)
        p.castShadow = true
        group.add(p)
        pil.push(p)
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 3.5), mat.clone())
      beam.position.set(0, 2.85, 0)
      group.add(beam)
      pil.push(beam)
      const field = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 2.6),
        new THREE.MeshBasicMaterial({ color: 0x35d49a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      )
      field.rotation.y = Math.PI / 2
      field.position.y = 1.4
      group.add(field)
      const label = makeLabel(SHORT[key], '#35d49a', 0.62)
      label.position.set(0, 3.6, 0)
      group.add(label)
      scene.add(group)
      return { key, group, field, pil, label, flash: 0 }
    })

    const bmat = new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const breach = new THREE.Mesh(new THREE.SphereGeometry(3, 28, 20), bmat)
    breach.position.set(10, 1.4, 0)
    scene.add(breach)

    const sphere = new THREE.SphereGeometry(0.22, 14, 12)
    const pool: Pk[] = []
    const mkPk = (): Pk => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
      const m = new THREE.Mesh(sphere, mat)
      m.visible = false
      scene.add(m)
      const trail = [0, 1, 2, 3].map((i) => {
        const t = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 - i * 0.1, toneMapped: false }))
        t.scale.setScalar(0.8 - i * 0.16)
        t.visible = false
        scene.add(t)
        return t
      })
      return { m, trail, pts: [], seg: 0, dist: 0, die: -1, color: 0, start: 0, done: true }
    }
    for (let i = 0; i < 28; i++) pool.push(mkPk())

    const bursts: { m: THREE.Mesh; t0: number; color: number }[] = []
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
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
