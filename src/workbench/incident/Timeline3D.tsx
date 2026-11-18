import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { RULES, type LogEv, type Outcome } from '@/core/ir'

type Props = { log: LogEv[]; out: Outcome; cursor: number; dark: boolean; view: 'iso' | 'top' | 'side' }

const X = (t: number) => (t / 1440) * 32 - 16
const lane = (e: LogEv) => (e.kind === 'login_ok' || e.kind === 'login_fail' ? -2.6 : e.kind === 'page' ? 0 : 2.6)
const RC: Record<string, number> = { brute: 0xff8a2b, offhours: 0xb06bff, newadmin: 0xffc247, bulk: 0xff3d6b, logtamper: 0x4aa8ff }

export default function Timeline3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.log.length + '|' + props.out.alerts.map((a) => a.rule + a.t).join(',') + '|' + props.out.containedAt

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const { log, out } = ref.current

    const lanes = [
      { z: -2.6, name: 'احراز هویت', c: 0x4aa8ff },
      { z: 0, name: 'فعالیت عادی', c: 0x6f86c9 },
      { z: 2.6, name: 'عملیات حساس', c: 0xffb020 }
    ]
    lanes.forEach((l) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(32.6, 0.06, 1.7), new THREE.MeshStandardMaterial({ color: 0x1a2550, emissive: l.c, emissiveIntensity: 0.18, metalness: 0.5, roughness: 0.4 }))
      bar.position.set(0, 0.04, l.z)
      bar.receiveShadow = true
      scene.add(bar)
      const lb = makeLabel(l.name, '#9fb3ff', 0.7)
      lb.position.set(-18.4, 0.8, l.z)
      scene.add(lb)
    })
    for (let h = 0; h <= 24; h += 3) {
      const tk = makeLabel(`${String(h).padStart(2, '0')}:00`, '#8ea0d6', 0.5)
      tk.position.set(X(h * 60), 0.5, 4.9)
      scene.add(tk)
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 9.6), new THREE.MeshBasicMaterial({ color: 0x3a4a8a, transparent: true, opacity: 0.5 }))
      line.position.set(X(h * 60), 0.08, 0)
      scene.add(line)
    }

    const cube = new THREE.BoxGeometry(0.22, 0.22, 0.22)
    const mk = (c: number, n: number, emissive = false) => {
      const m = new THREE.InstancedMesh(cube, emissive ? new THREE.MeshBasicMaterial({ color: c, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: c, metalness: 0.4, roughness: 0.4, emissive: c, emissiveIntensity: 0.35 }), Math.max(1, n))
      m.frustumCulled = false
      scene.add(m)
      return m
    }
    const groups = {
      normal: log.filter((e) => !e.evil && e.kind !== 'login_fail'),
      fail: log.filter((e) => !e.evil && e.kind === 'login_fail'),
      evil: log.filter((e) => e.evil)
    }
    const im = { normal: mk(0x6f86c9, groups.normal.length), fail: mk(0xffa05a, groups.fail.length), evil: mk(0xff2d55, groups.evil.length, true) }
    const d = new THREE.Object3D()

    const dwell = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, 0.8), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.55, toneMapped: false }))
    scene.add(dwell)
    const dwellL = makeLabel('', '#ff8aa0', 0.8)
    scene.add(dwellL)

    const beacons = out.alerts.map((a) => {
      const g = new THREE.Group()
      const col = RC[a.rule]
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2.4, toneMapped: false }))
      cone.position.y = 2.4
      cone.rotation.x = Math.PI
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, toneMapped: false }))
      stem.position.y = 1
      const lb = makeLabel(RULES.find((r) => r.id === a.rule)!.label, '#' + col.toString(16).padStart(6, '0'), 0.55)
      lb.position.y = 3.5
      g.add(cone, stem, lb)
      g.position.set(X(a.t), 0, a.ev.evil ? lane(a.ev) : lane(a.ev))
      scene.add(g)
      return { g, a, cone }
    })

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({ color: 0x35f0a8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    wall.rotation.y = Math.PI / 2
    wall.position.set(out.containedAt !== null ? X(out.containedAt) : 0, 2, 0)
    wall.visible = false
    scene.add(wall)
    const wallL = makeLabel('مهار', '#35f0a8', 0.8)
    wallL.position.set(wall.position.x, 4.6, 0)
    wallL.visible = false
    scene.add(wallL)

    const head = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, toneMapped: false }))
    head.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
    head.position.y = 0.12
    scene.add(head)

    const set = (m: THREE.InstancedMesh, evs: LogEv[], cursor: number, scale: (e: LogEv) => number) => {
      evs.forEach((e, i) => {
        const vis = e.t <= cursor
        d.position.set(X(e.t), 0.2 + (e.evil ? 0.2 : 0), lane(e) + (((i * 53) % 7) / 7 - 0.5) * 1.1)
        d.scale.setScalar(vis ? scale(e) : 0.0001)
        d.updateMatrix()
        m.setMatrixAt(i, d.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    }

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
      set(im.normal, groups.normal, p.cursor, () => 1)
      set(im.fail, groups.fail, p.cursor, () => 1.3)
      set(im.evil, groups.evil, p.cursor, (e) => (e.mb ? 1.5 + Math.min(2.2, e.mb / 250) : 1.7) + Math.sin(t * 8) * 0.15)
      head.position.x = X(p.cursor)
      const first = p.out.firstEvil
      const end = p.out.detectedAt ?? 1440
      const show = p.cursor >= first
      const to = Math.min(p.cursor, end)
      dwell.visible = show
      if (show) {
        const w = Math.max(0.05, X(to) - X(first))
        dwell.scale.set(w, 1, 1)
        dwell.position.set(X(first) + w / 2, 0.2, -4.0)
        dwellL.visible = true
        dwellL.position.set(X(first) + w / 2, 1.1, -4.0)
        const mins = Math.max(0, to - first)
        dwellL.setText(p.out.detectedAt === null || p.cursor < p.out.detectedAt ? `بی‌خبر: ${Math.round(mins)} دقیقه` : `ماندگاری: ${Math.round(mins)} دقیقه`, p.out.detectedAt === null ? '#ff6a86' : '#ffc247')
      } else dwellL.visible = false
      beacons.forEach((b) => {
        const vis = p.cursor >= b.a.t
        b.g.visible = vis
        if (vis) {
          b.cone.position.y = 2.4 + Math.sin(t * 4) * 0.12
          b.cone.rotation.y = t * 2
        }
      })
      const c = p.out.containedAt
      wall.visible = c !== null && p.cursor >= c
      wallL.visible = wall.visible
      stage.bloom.strength = 0.5
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="timeline3d" />
}
