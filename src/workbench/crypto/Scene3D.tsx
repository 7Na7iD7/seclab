import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { attackerDevice, clientDevice, serverDevice } from '../three/devices'
import type { AttackId, Cfg, Outcome } from '@/core/cryptoflow'

export type Run = { key: number; attack: AttackId | null; outcome: Outcome | null }

type Props = { cfg: Cfg; run: Run; dark: boolean; view: 'iso' | 'top' | 'side' }

const A = new THREE.Vector3(-11, 0, 0)
const B = new THREE.Vector3(11, 0, 0)
const M = new THREE.Vector3(0, 0, 0)

const glass = (c: number, o: number) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.08, metalness: 0.1, transmission: 0.4, thickness: 0.6, depthWrite: false, side: THREE.DoubleSide })
const emi = (c: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false })

const envelope = () => {
  const g = new THREE.Group()
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0x35d49a, emissive: 0x35d49a, emissiveIntensity: 1.4, toneMapped: false }))
  g.add(core)
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), glass(0x4aa8ff, 0.55))
  const shellWire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 1), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, wireframe: true, transparent: true, opacity: 0.8, toneMapped: false }))
  shell.add(shellWire)
  g.add(shell)
  const mac = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.04, 10, 64), emi(0xffc247, 2.5))
  mac.rotation.x = Math.PI / 2
  g.add(mac)
  const sig = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.035, 10, 64), emi(0xb06bff, 2.8))
  sig.rotation.set(Math.PI / 3, 0, Math.PI / 5)
  g.add(sig)
  return { g, core, shell, mac, sig }
}

export default function Scene3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const dev = (d: ReturnType<typeof clientDevice>, name: string, p: THREE.Vector3, rot: number, c = '#e8eefc') => {
      d.group.position.copy(p)
      d.group.rotation.y = rot
      const l = makeLabel(name, c)
      l.position.set(0, 4.4, 0)
      d.group.add(l)
      scene.add(d.group)
      return d
    }
    const alice = dev(clientDevice(), 'علی (فرستنده)', A, Math.PI / 2)
    const bob = dev(serverDevice(0x3d8bff, 5, 'web'), 'بابک (گیرنده)', B, -Math.PI / 2)
    const mal = dev(attackerDevice(), 'مهاجم (میانی)', M, 0, '#ff8aa0')

    const road = new THREE.Mesh(new THREE.BoxGeometry(24, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x1d2a55, emissive: 0x2c4bd1, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.4 }))
    road.position.set(0, 0.05, 0)
    scene.add(road)

    const e1 = envelope()
    const e2 = envelope()
    scene.add(e1.g, e2.g)
    e1.g.visible = e2.g.visible = false

    const keyGeo = new THREE.OctahedronGeometry(0.28)
    const keys = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(keyGeo, new THREE.MeshBasicMaterial({ color: 0xffc247, toneMapped: false }))
      m.visible = false
      scene.add(m)
      return m
    })
    const sharedA = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), new THREE.MeshBasicMaterial({ color: 0x35d49a, transparent: true, opacity: 0.0, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }))
    const sharedB = sharedA.clone()
    sharedA.position.set(A.x, 4.0, 0)
    sharedB.position.set(B.x, 4.0, 0)
    scene.add(sharedA, sharedB)

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    beam.position.set(0, 4.8, 0)
    beam.rotation.x = Math.PI
    scene.add(beam)

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 48), new THREE.MeshBasicMaterial({ color: 0x35f0a8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    ring.rotation.x = -Math.PI / 2
    ring.position.set(B.x, 0.3, 0)
    scene.add(ring)

    const cap = makeLabel('', '#ffffff', 1.1)
    cap.position.set(0, 7, 0)
    scene.add(cap)
    const verdict = makeLabel('', '#35f0a8', 1)
    verdict.position.set(B.x, 5.8, 0)
    scene.add(verdict)

    let seen = -1
    let t0 = 0
    let lastView = ''
    const lerp = (a: THREE.Vector3, b: THREE.Vector3, f: number, arc: number) => {
      const p = a.clone().lerp(b, f)
      p.y = 1.8 + Math.sin(Math.PI * f) * arc
      return p
    }
    const dress = (e: ReturnType<typeof envelope>, c: Cfg, t: number, bad: boolean) => {
      e.shell.visible = c.enc !== 'none'
      e.shell.rotation.y = t * 0.8
      e.mac.visible = c.auth === 'hash' || c.auth === 'hmac' || c.enc === 'gcm'
      e.mac.rotation.z = t * 1.4
      e.sig.visible = c.auth === 'sign'
      e.sig.rotation.y = t * 1.1
      e.core.rotation.set(t * 0.6, t * 0.9, 0)
      const m = e.core.material as THREE.MeshStandardMaterial
      m.color.set(bad ? 0xff3d6b : 0x35d49a)
      m.emissive.set(bad ? 0xff3d6b : 0x35d49a)
      const mm = e.mac.material as THREE.MeshStandardMaterial
      mm.emissive.set(c.auth === 'hash' ? 0x9aa3b8 : 0xffc247)
    }

    const off = stage.onFrame((t) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.8)
        stage.controls.update()
      }
      if (p.run.key !== seen) {
        seen = p.run.key
        t0 = t
      }
      const cfg = p.cfg
      const o = p.run.outcome
      const atk = p.run.attack
      const idle = seen === 0
      alice.update(t, { hit: false, sel: false, busy: 0.2, alert: false })
      bob.update(t, { hit: false, sel: false, busy: 0.2, alert: false })
      const active = !idle && atk !== null
      mal.update(t, { hit: false, sel: active, busy: active ? 1 : 0.1, alert: false })

      const kx = cfg.keyEx === 'ecdh' ? 3 : 0
      const u = t - t0
      let capText = ''
      let capColor = '#ffffff'
      keys.forEach((k) => (k.visible = false))
      ;(sharedA.material as THREE.MeshBasicMaterial).opacity = 0
      ;(sharedB.material as THREE.MeshBasicMaterial).opacity = 0
      e1.g.visible = e2.g.visible = false
      ;(beam.material as THREE.MeshBasicMaterial).opacity = 0
      ;(ring.material as THREE.MeshBasicMaterial).opacity = 0
      verdict.visible = false

      if (idle) {
        const f = (Math.sin(t * 0.6) + 1) / 2
        e1.g.visible = true
        e1.g.position.copy(lerp(A, B, f, 0.4))
        dress(e1, cfg, t, false)
        capText = 'یک بسته را بفرستید و حمله‌ای را روی مسیرش اجرا کنید'
      } else {
        if (kx > 0 && u < kx) {
          capText = atk === 'mitm' ? 'تبادل کلید: مهاجم میان دو کلید عمومی نشسته است' : 'تبادل کلید عمومی (ECDH)'
          const f = Math.min(1, u / (kx - 0.6))
          const viaMal = atk === 'mitm' && !cfg.pinned
          const mk = (i: number, from: THREE.Vector3, to: THREE.Vector3) => {
            keys[i].visible = true
            keys[i].rotation.y = t * 3
            const mid = viaMal ? M : to
            const pos = viaMal ? (f < 0.5 ? lerp(from, mid, f * 2, 0.8) : lerp(mid, to, (f - 0.5) * 2, 0.8)) : lerp(from, to, f, 0.8)
            keys[i].position.copy(pos).setY(3.2 + Math.sin(f * Math.PI) * 0.8)
            ;(keys[i].material as THREE.MeshBasicMaterial).color.set(viaMal && f > 0.35 && f < 0.65 ? 0xff3d6b : 0xffc247)
          }
          mk(0, A, B)
          mk(1, B, A)
        } else if (kx > 0) {
          const g = Math.min(1, (u - kx) / 0.8)
          ;(sharedA.material as THREE.MeshBasicMaterial).opacity = 0.5 * g
          ;(sharedB.material as THREE.MeshBasicMaterial).opacity = 0.5 * g
          const mitm = atk === 'mitm' && !cfg.pinned
          ;(sharedA.material as THREE.MeshBasicMaterial).color.set(mitm ? 0xff3d6b : 0x35d49a)
          ;(sharedB.material as THREE.MeshBasicMaterial).color.set(mitm ? 0xff3d6b : 0x35d49a)
        }
        const s = u - kx
        const T1 = 2.4
        const HOLD = atk && atk !== 'replay' ? 1.9 : 0.6
        const T2 = 2.4
        const bad = !!o && o.verdict === 'success' && atk === 'tamper' && s > T1
        if (s >= 0) {
          let f = 0
          let from = A
          let to = M
          let pos = new THREE.Vector3()
          if (s < T1) {
            f = s / T1
            pos = lerp(from, to, f, 1.2)
            capText = 'علی بسته را می‌فرستد'
          } else if (s < T1 + HOLD) {
            pos = M.clone().setY(3.7 + Math.sin(t * 3) * 0.08)
            const act = atk && atk !== 'replay'
            capText = act ? 'مهاجم بسته را روی مسیر دارد' : 'بسته از گره میانی می‌گذرد'
            if (act) {
              ;(beam.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 8) * 0.05
              if (atk === 'eavesdrop') capText = o?.verdict === 'success' ? 'مهاجم محتوای پیام را می‌خواند' : 'مهاجم فقط بایت‌های درهم می‌بیند'
              if (atk === 'tamper') capText = 'مهاجم بیتی از بسته را عوض می‌کند'
              if (atk === 'mitm') capText = 'مهاجم هر دو طرف را فریب می‌دهد'
            }
          } else if (s < T1 + HOLD + T2) {
            from = M
            to = B
            f = (s - T1 - HOLD) / T2
            pos = lerp(from, to, f, 1.2)
            capText = 'بسته به سمت بابک می‌رود'
          } else {
            pos = B.clone().setY(2.2)
          }
          e1.g.visible = s < T1 + HOLD + T2 + 0.4
          e1.g.position.copy(pos)
          dress(e1, cfg, t, bad)
          const end = T1 + HOLD + T2
          if (s >= end) {
            const succ = o?.verdict === 'success'
            const col = succ ? '#ff6a86' : o?.verdict === 'blocked' ? '#ffc247' : '#35f0a8'
            const txt = !atk ? 'پیام تحویل شد' : succ ? 'حمله موفق شد' : o?.verdict === 'blocked' ? 'حمله خنثی شد' : 'حمله‌ای نبود'
            verdict.visible = true
            verdict.setText(txt, col)
            const rm = ring.material as THREE.MeshBasicMaterial
            rm.color.set(succ ? 0xff3d6b : o?.verdict === 'blocked' ? 0xffc247 : 0x35f0a8)
            const age = Math.min(1.6, s - end)
            ring.scale.setScalar(1 + age * 2.5)
            rm.opacity = Math.max(0, 0.9 - age / 1.6)
            capText = o?.detail ? '' : txt
          }
          if (atk === 'replay' && s > T1 + HOLD + T2 + 1) {
            const f2 = Math.min(1, (s - (T1 + HOLD + T2 + 1)) / T2)
            e2.g.visible = true
            e2.g.position.copy(lerp(M, B, f2, 1.4))
            dress(e2, cfg, t, false)
            ;(e2.core.material as THREE.MeshStandardMaterial).color.set(0xffb020)
            ;(e2.core.material as THREE.MeshStandardMaterial).emissive.set(0xffb020)
            capText = 'مهاجم همان بستهٔ ضبط‌شده را دوباره می‌فرستد'
            if (f2 >= 1) {
              verdict.visible = true
              const succ = o?.verdict === 'success'
              verdict.setText(succ ? 'بستهٔ تکراری پذیرفته شد' : 'بستهٔ تکراری رد شد', succ ? '#ff6a86' : '#ffc247')
              ring.scale.setScalar(1 + (f2 - 1 + 0.01) * 0)
              ;(ring.material as THREE.MeshBasicMaterial).color.set(succ ? 0xff3d6b : 0xffc247)
              ;(ring.material as THREE.MeshBasicMaterial).opacity = 0.5
            }
          }
        }
      }
      cap.visible = !!capText
      if (capText) cap.setText(capText, capColor)
      stage.bloom.strength = 0.6
    })

    return () => {
      off()
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="crypto3d" />
}
