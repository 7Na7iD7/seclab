import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'
import { attackerDevice, clientDevice, serverDevice } from '../three/devices'
import type { AttackId, Cfg, Outcome } from '@/core/cryptoflow'

export type Run = { key: number; attack: AttackId | null; outcome: Outcome | null }

type Props = { cfg: Cfg; run: Run; dark: boolean; view: 'iso' | 'top' | 'side' }

const A = new THREE.Vector3(-11, 0, 0)
const B = new THREE.Vector3(11, 0, 0)
const M = new THREE.Vector3(0, 0, 0)

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })
const emi = (c: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false })

const glass = (hi: boolean, c: number) =>
  hi
    ? new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.05, transmission: 0.92, thickness: 0.8, ior: 1.35, transparent: true, clearcoat: 1, attenuationColor: new THREE.Color(0x5aa0ff), attenuationDistance: 2.5 })
    : new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false })

const shieldGeo = () => {
  const s = new THREE.Shape()
  s.moveTo(0, 1.1)
  s.lineTo(0.85, 0.8)
  s.lineTo(0.85, 0.1)
  s.quadraticCurveTo(0.85, -0.7, 0, -1.1)
  s.quadraticCurveTo(-0.85, -0.7, -0.85, 0.1)
  s.lineTo(-0.85, 0.8)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 })
  g.center()
  return g
}

const keyModel = () => {
  const g = new THREE.Group()
  const mat = metal(0xffc247, { roughness: 0.25, emissive: 0xffa500, emissiveIntensity: 0.5 })
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 12, 28), mat)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 10), mat)
  shaft.rotation.z = Math.PI / 2
  shaft.position.x = 0.46
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.05), mat)
  t1.position.set(0.66, -0.09, 0)
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), mat)
  t2.position.set(0.52, -0.07, 0)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(255,200,80,1)'), color: 0xffc247, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  glow.scale.setScalar(1.6)
  glow.position.x = 0.35
  g.add(bow, shaft, t1, t2, glow)
  g.scale.setScalar(1.1)
  return { g, mat, glow }
}

const padlock = () => {
  const g = new THREE.Group()
  const gold = metal(0xd9a93a, { roughness: 0.26 })
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.38, 0.2, 3, 0.05), gold)
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 24, Math.PI), metal(0xcfd6e6, { roughness: 0.2 }))
  shackle.position.y = 0.19
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), new THREE.MeshBasicMaterial({ color: 0x1a1200 }))
  hole.position.set(0, -0.01, 0.105)
  g.add(body, shackle, hole)
  return g
}

const envelope = (hi: boolean) => {
  const g = new THREE.Group()
  const crate = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.72, 0.95, 4, 0.08), metal(0x56668f, { roughness: 0.35 }))
  body.castShadow = true
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.1, 1.0, 3, 0.04), metal(0x7b8cba, { roughness: 0.28 }))
  lid.position.y = 0.4
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x35d49a, toneMapped: false })
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.06), ledMat)
  led.position.set(0, 0.46, 0.4)
  const strapMat = metal(0x2c3a63)
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.98), strapMat)
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.74, 0.12), strapMat)
  crate.add(body, lid, led, s1, s2)
  g.add(crate)
  const lock = padlock()
  lock.position.set(0, 0.1, 0.52)
  g.add(lock)
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 2), glass(hi, 0x8ec1ff))
  const shellWire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.03, 1), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }))
  shell.add(shellWire)
  g.add(shell)
  const sealMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.4, metalness: 0.2, emissive: 0xffc247, emissiveIntensity: 0.6 })
  const seal = new THREE.Group()
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), sealMat)
  disc.rotation.x = Math.PI / 2
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 28), sealMat)
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.02), new THREE.MeshStandardMaterial({ color: 0xb02a1d, roughness: 0.6 }))
  tail.position.set(0.12, -0.28, -0.03)
  seal.add(disc, rim, tail)
  seal.position.set(0.48, 0.18, 0.2)
  seal.rotation.y = Math.PI / 2
  g.add(seal)
  const sigRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.035, 10, 72), emi(0xb06bff, 2.8))
  sigRing.rotation.set(Math.PI / 3, 0, Math.PI / 5)
  g.add(sigRing)
  const text = makeLabel('', '#ffffff', 0.5)
  text.position.y = 1.5
  g.add(text)
  return { g, crate, ledMat, lock, shell, seal, sealMat, sigRing, text, last: '' }
}

export default function Scene3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const hi = stage.quality === 'high'
    const spark = glowSprite('rgba(255,255,255,1)')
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

    const channel = new THREE.Mesh(new RoundedBoxGeometry(24, 0.2, 1.3, 3, 0.07), metal(0x1d2a55, { roughness: 0.45 }))
    channel.position.set(0, 0.08, 0)
    channel.receiveShadow = true
    scene.add(channel)
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 24, 12), emi(0x4aa8ff, 0.8))
    core.rotation.z = Math.PI / 2
    core.position.y = 0.34
    scene.add(core)
    const tubeGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 24, 24, 1, true), glass(false, 0xbcd4ff))
    tubeGlass.rotation.z = Math.PI / 2
    tubeGlass.position.y = 0.34
    scene.add(tubeGlass)
    for (const x of [-7, -3.5, 3.5, 7]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), metal(0x9fb0e0, { roughness: 0.25 }))
      clamp.rotation.y = Math.PI / 2
      clamp.position.set(x, 0.34, 0)
      scene.add(clamp)
    }
    const PULSES = 16
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, toneMapped: false }), PULSES)
    pulses.frustumCulled = false
    scene.add(pulses)
    const pd = new THREE.Object3D()

    const e1 = envelope(hi)
    const e2 = envelope(hi)
    scene.add(e1.g, e2.g)
    e1.g.visible = e2.g.visible = false

    const keys = [0, 1, 2].map(() => {
      const k = keyModel()
      k.g.visible = false
      scene.add(k.g)
      return k
    })
    const secretGeo = new THREE.SphereGeometry(0.38, 24, 18)
    const orbitGeo = new THREE.SphereGeometry(0.06, 8, 6)
    const secret = (p: THREE.Vector3) => {
      const g = new THREE.Group()
      const s = new THREE.Mesh(secretGeo, additive(0x35d49a, 0))
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 40), additive(0x35d49a, 0))
      const sat = [0, 1, 2].map(() => new THREE.Mesh(orbitGeo, additive(0x35d49a, 0)))
      g.add(s, ring, ...sat)
      g.position.set(p.x, 4.0, 0)
      scene.add(g)
      return { g, s, ring, sat }
    }
    const sharedA = secret(A)
    const sharedB = secret(B)

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 28, 1, true), additive(0xff3d6b, 0))
    beam.position.set(0, 4.8, 0)
    beam.rotation.x = Math.PI
    scene.add(beam)
    const scan = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), additive(0xff3d6b, 0))
    scan.rotation.x = -Math.PI / 2
    scan.position.set(0, 0.3, 0)
    scene.add(scan)
    const tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0xff3d6b, dashSize: 0.2, gapSize: 0.12, transparent: true, opacity: 0.9, toneMapped: false }))
    tether.frustumCulled = false
    tether.visible = false
    scene.add(tether)

    const SP = 16
    const sparks = Array.from({ length: SP }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: i % 2 ? 0xffb020 : 0xff3d6b, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      s.scale.setScalar(0.5)
      s.visible = false
      scene.add(s)
      const a = (i / SP) * Math.PI * 2
      return { s, v: new THREE.Vector3(Math.cos(a) * (1.2 + (i % 3) * 0.5), 1.4 + (i % 4) * 0.5, Math.sin(a) * (1.0 + (i % 2) * 0.6)) }
    })

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 48), additive(0x35f0a8, 0))
    ring.rotation.x = -Math.PI / 2
    ring.position.set(B.x, 0.3, 0)
    scene.add(ring)

    const shield = new THREE.Mesh(shieldGeo(), new THREE.MeshStandardMaterial({ color: 0x0a2018, emissive: 0x35f0a8, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.25, toneMapped: false }))
    shield.position.set(B.x, 7.9, 0)
    shield.visible = false
    scene.add(shield)
    const mark = makeLabel('✓', '#ffffff', 1.1)
    mark.position.set(B.x, 7.9, 0.4)
    mark.visible = false
    scene.add(mark)

    const cap = makeLabel('', '#ffffff', 1.1)
    cap.position.set(0, 7, 0)
    scene.add(cap)
    const verdict = makeLabel('', '#35f0a8', 1)
    verdict.position.set(B.x, 5.9, 0)
    scene.add(verdict)

    let seen = -1
    let burstKey = -1
    let t0 = 0
    let lastView = ''
    const lerp = (a: THREE.Vector3, b: THREE.Vector3, f: number, arc: number) => {
      const p = a.clone().lerp(b, f)
      p.y = 1.8 + Math.sin(Math.PI * f) * arc
      return p
    }
    const dress = (e: ReturnType<typeof envelope>, c: Cfg, t: number, bad: boolean) => {
      const enc = c.enc !== 'none'
      e.shell.visible = enc
      e.shell.rotation.y = t * 0.8
      e.lock.visible = enc
      e.seal.visible = c.auth === 'hash' || c.auth === 'hmac' || c.enc === 'gcm'
      e.seal.position.y = 0.18 + Math.sin(t * 2) * 0.02
      e.sealMat.color.set(c.auth === 'hash' ? 0x7d8398 : 0xc0392b)
      e.sealMat.emissive.set(c.auth === 'hash' ? 0x9aa3b8 : 0xffc247)
      e.sigRing.visible = c.auth === 'sign'
      e.sigRing.rotation.y = t * 1.1
      e.crate.rotation.y = t * 0.5
      e.ledMat.color.set(bad ? 0xff3d6b : 0x35d49a)
      const txt = bad ? 'مبلغ عوض شد' : enc ? 'x7#Qe▒▒k9' : 'متن آشکار'
      if (txt !== e.last) {
        e.last = txt
        e.text.setText(txt, bad ? '#ff6a86' : enc ? '#8aa0d6' : '#ffd2a8')
      }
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
      for (let i = 0; i < PULSES; i++) {
        const f = (t * 0.12 + i / PULSES) % 1
        pd.position.set(-12 + f * 24, 0.34, Math.sin(t * 3 + i) * 0.08)
        pd.scale.setScalar(0.8 + Math.sin(t * 5 + i) * 0.2)
        pd.updateMatrix()
        pulses.setMatrixAt(i, pd.matrix)
      }
      pulses.instanceMatrix.needsUpdate = true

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
      const capColor = '#ffffff'
      keys.forEach((k) => (k.g.visible = false))
      for (const sh of [sharedA, sharedB]) {
        ;(sh.s.material as THREE.MeshBasicMaterial).opacity = 0
        ;(sh.ring.material as THREE.MeshBasicMaterial).opacity = 0
        sh.sat.forEach((x) => ((x.material as THREE.MeshBasicMaterial).opacity = 0))
      }
      e1.g.visible = e2.g.visible = false
      ;(beam.material as THREE.MeshBasicMaterial).opacity = 0
      ;(scan.material as THREE.MeshBasicMaterial).opacity = 0
      ;(ring.material as THREE.MeshBasicMaterial).opacity = 0
      tether.visible = false
      sparks.forEach((x) => (x.s.visible = false))
      verdict.visible = false
      shield.visible = false
      mark.visible = false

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
            const k = keys[i]
            k.g.visible = true
            k.g.rotation.set(t * 2, t * 3, 0)
            const pos = viaMal ? (f < 0.5 ? lerp(from, M, f * 2, 0.8) : lerp(M, to, (f - 0.5) * 2, 0.8)) : lerp(from, to, f, 0.8)
            k.g.position.copy(pos).setY(3.2 + Math.sin(f * Math.PI) * 0.8)
            const hot = viaMal && f > 0.35 && f < 0.65
            k.mat.color.set(hot ? 0xff3d6b : 0xffc247)
            k.mat.emissive.set(hot ? 0xff3d6b : 0xffa500)
            ;(k.glow.material as THREE.SpriteMaterial).color.set(hot ? 0xff3d6b : 0xffc247)
          }
          mk(0, A, B)
          mk(1, B, A)
        } else if (kx > 0) {
          const gr = Math.min(1, (u - kx) / 0.8)
          const mitm = atk === 'mitm' && !cfg.pinned
          const col = mitm ? 0xff3d6b : 0x35d49a
          for (const sh of [sharedA, sharedB]) {
            const sm = sh.s.material as THREE.MeshBasicMaterial
            sm.opacity = 0.55 * gr
            sm.color.set(col)
            const rm = sh.ring.material as THREE.MeshBasicMaterial
            rm.opacity = 0.8 * gr
            rm.color.set(col)
            sh.ring.rotation.set(Math.PI / 2.4, t * 1.2, 0)
            sh.sat.forEach((x, j) => {
              const a = t * 2 + (j * Math.PI * 2) / 3
              x.position.set(Math.cos(a) * 0.62, Math.sin(a * 1.3) * 0.2, Math.sin(a) * 0.62)
              const xm = x.material as THREE.MeshBasicMaterial
              xm.opacity = gr
              xm.color.set(col)
            })
          }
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
              const sc = (t * 0.8) % 1
              scan.scale.setScalar(1 + sc * 2.2)
              ;(scan.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - sc)
              tether.visible = true
              const tp = tether.geometry.attributes.position as THREE.BufferAttribute
              tp.setXYZ(0, M.x, 2.2, M.z)
              tp.setXYZ(1, pos.x, pos.y, pos.z)
              tp.needsUpdate = true
              tether.computeLineDistances()
              if (atk === 'eavesdrop') capText = o?.verdict === 'success' ? 'مهاجم محتوای پیام را می‌خواند' : 'مهاجم فقط بایت‌های درهم می‌بیند'
              if (atk === 'tamper') {
                capText = 'مهاجم بیتی از بسته را عوض می‌کند'
                const age = s - T1
                sparks.forEach((x) => {
                  x.s.visible = age > 0.3 && age < 1.5
                  const q = Math.max(0, age - 0.3)
                  x.s.position.set(pos.x + x.v.x * q, pos.y + x.v.y * q - 2.2 * q * q, pos.z + x.v.z * q)
                  ;(x.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - q / 1.2)
                })
              }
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
            const colN = succ ? 0xff3d6b : o?.verdict === 'blocked' ? 0xffc247 : 0x35f0a8
            const txt = !atk ? 'پیام تحویل شد' : succ ? 'حمله موفق شد' : o?.verdict === 'blocked' ? 'حمله خنثی شد' : 'حمله‌ای نبود'
            verdict.visible = true
            verdict.setText(txt, col)
            if (burstKey !== seen) {
              burstKey = seen
              stage.fx.burst(new THREE.Vector3(B.x, 2.4, 0), colN, 40, 5)
            }
            const age = Math.min(1.6, s - end)
            const rm = ring.material as THREE.MeshBasicMaterial
            rm.color.set(colN)
            ring.scale.setScalar(1 + age * 2.5)
            rm.opacity = Math.max(0, 0.9 - age / 1.6)
            shield.visible = true
            mark.visible = true
            const grow = Math.min(1, (s - end) / 0.5)
            const ease = 1 - Math.pow(1 - grow, 3)
            shield.scale.setScalar(Math.max(0.001, ease))
            shield.rotation.y = Math.sin(t * 1.2) * 0.35
            shield.position.y = 7.9 + Math.sin(t * 2) * 0.1
            const sm = shield.material as THREE.MeshStandardMaterial
            sm.emissive.set(colN)
            mark.setText(succ ? '✕' : '✓', col)
            mark.position.y = shield.position.y
            mark.scale.setScalar(Math.max(0.001, ease) * 1.1)
            capText = o?.detail ? '' : txt
          }
          if (atk === 'replay' && s > T1 + HOLD + T2 + 1) {
            const f2 = Math.min(1, (s - (T1 + HOLD + T2 + 1)) / T2)
            e2.g.visible = true
            e2.g.position.copy(lerp(M, B, f2, 1.4))
            dress(e2, cfg, t, false)
            e2.ledMat.color.set(0xffb020)
            capText = 'مهاجم همان بستهٔ ضبط‌شده را دوباره می‌فرستد'
            if (f2 >= 1) {
              verdict.visible = true
              const succ = o?.verdict === 'success'
              verdict.setText(succ ? 'بستهٔ تکراری پذیرفته شد' : 'بستهٔ تکراری رد شد', succ ? '#ff6a86' : '#ffc247')
              ;(ring.material as THREE.MeshBasicMaterial).color.set(succ ? 0xff3d6b : 0xffc247)
              ;(ring.material as THREE.MeshBasicMaterial).opacity = 0.5
            }
          }
        }
      }
      cap.visible = !!capText
      if (capText) cap.setText(capText, capColor)
      stage.bloom.strength = 0.4
    })

    return () => {
      off()
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="crypto3d" />
}
