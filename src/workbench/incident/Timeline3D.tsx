import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'
import { RULES, type LogEv, type Outcome } from '@/core/ir'

type Props = { log: LogEv[]; out: Outcome; cursor: number; dark: boolean; view: 'iso' | 'top' | 'side' }

const X = (t: number) => (t / 1440) * 32 - 16
const lane = (e: LogEv) => (e.kind === 'login_ok' || e.kind === 'login_fail' ? -2.6 : e.kind === 'page' ? 0 : 2.6)
const RC: Record<string, number> = { brute: 0xff8a2b, offhours: 0xb06bff, newadmin: 0xffc247, bulk: 0xff3d6b, logtamper: 0x4aa8ff }
const clock = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })

const hexTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(120,255,200,0.9)'
  g.lineWidth = 3
  const r = 32
  const h = r * Math.sqrt(3)
  for (let row = -1; row < 6; row++)
    for (let col = -1; col < 6; col++) {
      const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0)
      const cy = row * h * 0.5
      g.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k
        const px = cx + Math.cos(a) * r
        const py = cy + Math.sin(a) * r
        if (k === 0) g.moveTo(px, py)
        else g.lineTo(px, py)
      }
      g.closePath()
      g.stroke()
    }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 1.5)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function Timeline3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.log.length + '|' + props.out.alerts.map((a) => a.rule + a.t).join(',') + '|' + props.out.containedAt

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const { log, out } = ref.current
    const spark = glowSprite('rgba(255,255,255,1)')

    const lanes = [
      { z: -2.6, name: 'احراز هویت', c: 0x4aa8ff },
      { z: 0, name: 'فعالیت عادی', c: 0x6f86c9 },
      { z: 2.6, name: 'عملیات حساس', c: 0xffb020 }
    ]
    lanes.forEach((l) => {
      const bed = new THREE.Mesh(new RoundedBoxGeometry(33, 0.16, 1.9, 3, 0.06), metal(0x1a2550, { roughness: 0.45 }))
      bed.position.set(0, 0.06, l.z)
      bed.receiveShadow = true
      scene.add(bed)
      for (const s of [-1, 1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(33, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: l.c, toneMapped: false }))
        edge.position.set(0, 0.17, l.z + s * 0.92)
        scene.add(edge)
      }
      const lb = makeLabel(l.name, '#9fb3ff', 0.7)
      lb.position.set(-18.6, 0.9, l.z)
      scene.add(lb)
    })

    const night = (a: number, b: number) => {
      const w = X(b) - X(a)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 9.2), additive(0x8a5cff, 0.09))
      m.rotation.x = -Math.PI / 2
      m.position.set(X(a) + w / 2, 0.19, 0)
      scene.add(m)
      const l = makeLabel('خارج از ساعت کاری', '#b99bff', 0.5)
      l.position.set(X(a) + w / 2, 0.6, -4.9)
      scene.add(l)
    }
    night(0, 360)
    night(1320, 1440)

    for (let h = 0; h <= 24; h += 3) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), new THREE.MeshBasicMaterial({ color: 0x5a74d6, transparent: true, opacity: 0.7, toneMapped: false }))
      pole.position.set(X(h * 60), 0.6, 4.9)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fb3ff, toneMapped: false }))
      cap.position.set(X(h * 60), 1.25, 4.9)
      scene.add(pole, cap)
      const tk = makeLabel(`${String(h).padStart(2, '0')}:00`, '#8ea0d6', 0.5)
      tk.position.set(X(h * 60), 1.8, 4.9)
      scene.add(tk)
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 9.6), new THREE.MeshBasicMaterial({ color: 0x3a4a8a, transparent: true, opacity: 0.45 }))
      line.position.set(X(h * 60), 0.2, 0)
      scene.add(line)
    }

    const stdMat = (c: number, e: number) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.45, roughness: 0.35, emissive: c, emissiveIntensity: e })
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
      const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n))
      m.frustumCulled = false
      m.castShadow = true
      scene.add(m)
      return m
    }
    const isSens = (e: LogEv) => e.kind === 'export' || e.kind === 'user_create' || e.kind === 'log_clear' || e.kind === 'priv_use'
    const groups = {
      ok: log.filter((e) => !e.evil && e.kind === 'login_ok'),
      fail: log.filter((e) => !e.evil && e.kind === 'login_fail'),
      page: log.filter((e) => !e.evil && e.kind === 'page'),
      sens: log.filter((e) => !e.evil && isSens(e)),
      evil: log.filter((e) => e.evil),
      tower: log.filter((e) => e.evil && (e.mb ?? 0) > 0)
    }
    const im = {
      ok: mk(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), stdMat(0x4aa8ff, 0.4), groups.ok.length),
      fail: mk(new THREE.OctahedronGeometry(0.17), stdMat(0xffa05a, 0.5), groups.fail.length),
      page: mk(new RoundedBoxGeometry(0.22, 0.22, 0.22, 2, 0.04), stdMat(0x6f86c9, 0.3), groups.page.length),
      sens: mk(new THREE.OctahedronGeometry(0.22), stdMat(0xffc247, 0.6), groups.sens.length),
      evil: mk(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0xff2d55, toneMapped: false }), groups.evil.length),
      tower: mk(new THREE.CylinderGeometry(0.16, 0.16, 1, 14), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }), groups.tower.length)
    }
    im.tower.castShadow = false
    const d = new THREE.Object3D()

    const chain = groups.evil.filter((e) => e.kind !== 'login_fail').sort((a, b) => a.t - b.t)
    let ribbon: THREE.Mesh | null = null
    let ribbonCurve: THREE.CatmullRomCurve3 | null = null
    const ribbonT: number[] = []
    let segs = 0
    if (chain.length >= 2) {
      const pts = chain.map((e, i) => new THREE.Vector3(X(e.t), 1.3 + (i % 2) * 0.35, lane(e)))
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4)
      ribbonCurve = curve
      segs = chain.length * 10
      const tg = new THREE.TubeGeometry(curve, segs, 0.05, 6, false)
      ribbon = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xff2d55, toneMapped: false }))
      ribbon.frustumCulled = false
      scene.add(ribbon)
      for (let i = 0; i <= segs; i++) {
        const f = (i / segs) * (chain.length - 1)
        const i0 = Math.min(chain.length - 1, Math.floor(f))
        const i1 = Math.min(chain.length - 1, i0 + 1)
        ribbonT.push(chain[i0].t + (chain[i1].t - chain[i0].t) * (f - i0))
      }
    }
    const headGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff2d55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    headGlow.scale.setScalar(1.6)
    scene.add(headGlow)

    const dwell = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.7), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.5, toneMapped: false }))
    scene.add(dwell)
    const post = (c: number) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))
      scene.add(m)
      return m
    }
    const dwellA = post(0xff6a86)
    const dwellB = post(0xff6a86)
    const dwellL = makeLabel('', '#ff8aa0', 0.8)
    scene.add(dwellL)

    const beacons = out.alerts.map((a) => {
      const g = new THREE.Group()
      const col = RC[a.rule]
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.14, 28), metal(0x26335f))
      pad.position.y = 0.2
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 12), metal(0x8aa0e6, { roughness: 0.3 }))
      pylon.position.y = 1.3
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2.4, toneMapped: false }))
      cone.rotation.x = Math.PI
      cone.position.y = 3.2
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.025, 8, 40), additive(col, 0.9))
      orbit.position.y = 3.2
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: col, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }))
      glow.scale.setScalar(2.4)
      glow.position.y = 3.2
      const shock = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 48), additive(col, 0.8))
      shock.rotation.x = -Math.PI / 2
      shock.position.y = 0.25
      const lb = makeLabel(RULES.find((r) => r.id === a.rule)!.label, '#' + col.toString(16).padStart(6, '0'), 0.55)
      lb.position.y = 4.5
      g.add(pad, pylon, cone, orbit, glow, shock, lb)
      g.position.set(X(a.t), 0, lane(a.ev))
      scene.add(g)
      return { g, a, cone, orbit, shock }
    })

    const hex = hexTexture()
    const wallMat = new THREE.MeshBasicMaterial({ map: hex, color: 0x35f0a8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.5), wallMat)
    wall.rotation.y = Math.PI / 2
    wall.position.set(out.containedAt !== null ? X(out.containedAt) : 0, 2.3, 0)
    const wallFrame = new THREE.LineSegments(new THREE.EdgesGeometry(wall.geometry), new THREE.LineBasicMaterial({ color: 0x35f0a8, toneMapped: false }))
    wall.add(wallFrame)
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.12), additive(0xb9ffe6, 0.9))
    wall.add(sweep)
    wall.visible = false
    scene.add(wall)
    const wallL = makeLabel('مهار', '#35f0a8', 0.9)
    wallL.position.set(wall.position.x, 5.1, 0)
    wallL.visible = false
    scene.add(wallL)

    const gate = new THREE.Group()
    const gplane = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 2.4), additive(0x7fc1ff, 0.07))
    gplane.rotation.y = Math.PI / 2
    gplane.position.y = 1.3
    const gfloor = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 10.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, toneMapped: false }))
    gfloor.rotation.x = -Math.PI / 2
    gfloor.position.y = 0.2
    gate.add(gplane, gfloor)
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 10), metal(0xaabcf5, { roughness: 0.25 }))
      pillar.position.set(0, 1.3, s * 5.2)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, toneMapped: false }))
      cap.position.set(0, 2.7, s * 5.2)
      gate.add(pillar, cap)
    }
    scene.add(gate)
    const clockL = makeLabel('', '#ffffff', 0.9)
    scene.add(clockL)

    const set = (m: THREE.InstancedMesh, evs: LogEv[], cursor: number, y: number, scale: (e: LogEv) => number, spin = 0) => {
      evs.forEach((e, i) => {
        const vis = e.t <= cursor
        d.position.set(X(e.t), y + (e.evil ? 0.25 : 0), lane(e) + (((i * 53) % 7) / 7 - 0.5) * 1.1)
        d.rotation.set(spin, spin * 1.3, 0)
        d.scale.setScalar(vis ? scale(e) : 0.0001)
        d.updateMatrix()
        m.setMatrixAt(i, d.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    }

    const fired = new Set<number>()
    let lastView = ''
    const off = stage.onFrame((t) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.62)
        stage.controls.target.x = X(p.cursor)
        stage.camera.position.x = X(p.cursor)
        stage.controls.update()
      }
      const dx = (Math.max(-12, Math.min(12, X(p.cursor))) - stage.controls.target.x) * 0.06
      stage.controls.target.x += dx
      stage.camera.position.x += dx
      set(im.ok, groups.ok, p.cursor, 0.27, () => 1)
      set(im.fail, groups.fail, p.cursor, 0.3, () => 1.2, t * 0.6)
      set(im.page, groups.page, p.cursor, 0.3, () => 1)
      set(im.sens, groups.sens, p.cursor, 0.34, () => 1.1, t * 0.5)
      set(im.evil, groups.evil, p.cursor, 0.32, (e) => (e.mb ? 1.5 + Math.min(2.2, e.mb / 250) : 1.6) + Math.sin(t * 8) * 0.15, t * 1.2)
      groups.tower.forEach((e, i) => {
        const vis = e.t <= p.cursor
        const hgt = 0.5 + Math.min(4.5, (e.mb ?? 0) / 120)
        d.position.set(X(e.t), 0.2 + hgt / 2, lane(e))
        d.rotation.set(0, 0, 0)
        d.scale.set(vis ? 1 : 0.0001, vis ? hgt : 0.0001, vis ? 1 : 0.0001)
        d.updateMatrix()
        im.tower.setMatrixAt(i, d.matrix)
      })
      im.tower.instanceMatrix.needsUpdate = true

      gate.position.x = X(p.cursor)
      clockL.position.set(X(p.cursor), 3.9, -5.4)
      clockL.setText(clock(p.cursor), '#e8eefc')

      if (ribbon) {
        let c = 0
        while (c < ribbonT.length - 1 && ribbonT[c + 1] <= p.cursor) c++
        const started = p.cursor >= ribbonT[0]
        ribbon.visible = started
        ribbon.geometry.setDrawRange(0, Math.max(0, c) * 6 * 6)
        headGlow.visible = started
        const u = Math.min(1, c / Math.max(1, segs))
        if (ribbonCurve) headGlow.position.copy(ribbonCurve.getPoint(u))
        ;(headGlow.material as THREE.SpriteMaterial).opacity = 0.7 + Math.sin(t * 6) * 0.2
      } else headGlow.visible = false

      const first = p.out.firstEvil
      const end = p.out.detectedAt ?? 1440
      const show = p.cursor >= first
      const to = Math.min(p.cursor, end)
      dwell.visible = dwellA.visible = dwellB.visible = show
      if (show) {
        const w = Math.max(0.05, X(to) - X(first))
        dwell.scale.set(w, 1, 1)
        dwell.position.set(X(first) + w / 2, 0.3, -4.0)
        dwellA.position.set(X(first), 0.6, -4.0)
        dwellB.position.set(X(to), 0.6, -4.0)
        dwellL.visible = true
        dwellL.position.set(X(first) + w / 2, 1.4, -4.0)
        const mins = Math.max(0, to - first)
        dwellL.setText(p.out.detectedAt === null || p.cursor < p.out.detectedAt ? `بی‌خبر: ${Math.round(mins)} دقیقه` : `ماندگاری: ${Math.round(mins)} دقیقه`, p.out.detectedAt === null ? '#ff6a86' : '#ffc247')
      } else dwellL.visible = false

      beacons.forEach((b) => {
        const vis = p.cursor >= b.a.t
        b.g.visible = vis
        if (!vis) fired.delete(beacons.indexOf(b))
        if (vis && !fired.has(beacons.indexOf(b)) && p.cursor - b.a.t < 12) {
          fired.add(beacons.indexOf(b))
          stage.fx.burst(new THREE.Vector3(b.g.position.x, 3.2, b.g.position.z), RC[b.a.rule], 24, 3.5)
        }
        if (vis) {
          b.cone.position.y = 3.2 + Math.sin(t * 4) * 0.12
          b.cone.rotation.y = t * 2
          b.orbit.rotation.set(Math.PI / 2.6, t * 2.4, 0)
          const age = Math.min(1, (p.cursor - b.a.t) / 25)
          b.shock.scale.setScalar(1 + age * 3.2)
          ;(b.shock.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - age)
        }
      })
      const c = p.out.containedAt
      wall.visible = c !== null && p.cursor >= c
      wallL.visible = wall.visible
      if (wall.visible) {
        sweep.position.y = ((t * 0.8) % 1) * 4.2 - 2.1
        wallMat.opacity = 0.5 + Math.sin(t * 2) * 0.1
        hex.offset.y = t * 0.05
      }
      stage.bloom.strength = 0.5
    })
    return () => {
      off()
      hex.dispose()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="timeline3d" />
}
