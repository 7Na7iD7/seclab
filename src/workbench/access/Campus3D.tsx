import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RESOURCES, USERS, type Cell } from '@/core/access'

export type Attempt = { key: number; res: string; allow: boolean }

type Props = { sel: string; cells: Record<string, Cell>; attempt: Attempt; onSelect: (id: string) => void; onTry: (id: string) => void; dark: boolean; view: 'iso' | 'top' | 'side' }

const ROLE_COL: Record<string, number> = { student: 0x4aa8ff, teacher: 0x35d49a, registrar: 0xffb020, admin: 0xb06bff, intern: 0xff7a95 }
const LABEL_COL = [0, 0x35d49a, 0xffb020, 0xff4d6d]

const roomPos = (i: number) => new THREE.Vector3(-9 + (i % 4) * 6, 0, -4 + Math.floor(i / 4) * -6.5 + 3)
const lobby = (i: number) => new THREE.Vector3(-9 + i * 3, 0, 8)

export default function Campus3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const rooms = RESOURCES.map((r, i) => {
      const g = new THREE.Group()
      g.position.copy(roomPos(i))
      const col = LABEL_COL[r.label]
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 4.6), new THREE.MeshStandardMaterial({ color: 0x1a2550, metalness: 0.6, roughness: 0.4 }))
      floor.position.y = 0.1
      floor.receiveShadow = true
      g.add(floor)
      const rim = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.06, 4.7), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 1.2, toneMapped: false }))
      rim.position.y = 0.03
      g.add(rim)
      const wm = new THREE.MeshStandardMaterial({ color: 0x34437e, metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.88 })
      const mkWall = (w: number, d: number, x: number, z: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), wm)
        m.position.set(x, 1.6, z)
        m.castShadow = true
        g.add(m)
      }
      mkWall(4.6, 0.2, 0, -2.3)
      mkWall(0.2, 4.6, -2.3, 0)
      mkWall(0.2, 4.6, 2.3, 0)
      mkWall(1.4, 0.2, -1.6, 2.3)
      mkWall(1.4, 0.2, 1.6, 2.3)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.2), wm)
      lintel.position.set(0, 2.65, 2.3)
      g.add(lintel)
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      door.position.set(0, 1.2, 2.3)
      g.add(door)
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2, toneMapped: false }))
      core.position.y = 1.4
      g.add(core)
      const warn = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 8, 40), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb020, emissiveIntensity: 3, toneMapped: false }))
      warn.rotation.x = Math.PI / 2
      warn.position.set(0, 0.35, 3.3)
      g.add(warn)
      const prop = new THREE.Group()
      const pm = new THREE.MeshPhysicalMaterial({ color: 0x8794c8, metalness: 0.7, roughness: 0.3 })
      if (r.kind === 'transcript' || r.kind === 'grades') {
        for (let k = 0; k < 4; k++) {
          const sh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.9), pm)
          sh.position.set(-0.9 + (k % 2) * 1.8, 0.7 + Math.floor(k / 2) * 0.7, -1.5)
          prop.add(sh)
        }
        for (let k = 0; k < 9; k++) {
          const folder = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: [0x4aa8ff, 0x35d49a, 0xffb020][k % 3], roughness: 0.6 }))
          folder.position.set(-1.4 + (k % 3) * 0.3, 1.0 + Math.floor(k / 3) * 0.7 - 0.05, -1.5)
          prop.add(folder)
        }
      } else if (r.kind === 'exam' || r.kind === 'payroll') {
        const safe = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 1.2, 3, 0.08), pm)
        safe.position.set(0, 0.95, -1.3)
        prop.add(safe)
        const dial = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2, toneMapped: false }))
        dial.position.set(0, 1.0, -0.68)
        prop.add(dial)
      } else {
        for (let k = 0; k < 3; k++) {
          const rack = new THREE.Mesh(new RoundedBoxGeometry(0.7, 2.0, 0.8, 3, 0.05), pm)
          rack.position.set(-1.2 + k * 1.2, 1.2, -1.5)
          prop.add(rack)
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2.4, toneMapped: false }))
          led.position.set(-1.2 + k * 1.2, 1.5, -1.08)
          prop.add(led)
        }
      }
      g.add(prop)
      const label = makeLabel(r.title, '#e8eefc', 0.8)
      label.position.set(0, 4.2, 0)
      g.add(label)
      g.traverse((o) => (o.userData.room = r.id))
      scene.add(g)
      return { id: r.id, g, door, core, warn, label }
    })

    const people = USERS.map((u, i) => {
      const g = new THREE.Group()
      g.position.copy(lobby(i))
      const c = ROLE_COL[u.role]
      const skin = new THREE.MeshStandardMaterial({ color: 0xf0cfb8, roughness: 0.6 })
      const cloth = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, metalness: 0.1, clearcoat: 0.3, emissive: c, emissiveIntensity: 0.18 })
      const dark = new THREE.MeshStandardMaterial({ color: 0x1b2040, roughness: 0.7 })
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 6, 16), cloth)
      body.position.y = 1.45
      body.castShadow = true
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), skin)
      head.position.y = 2.28
      head.castShadow = true
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.38), dark)
      hair.position.y = 2.31
      const mkLimb = (x: number, y: number, len: number, m: THREE.Material) => {
        const pivot = new THREE.Group()
        pivot.position.set(x, y, 0)
        const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, len, 4, 10), m)
        l.position.y = -len / 2 - 0.1
        l.castShadow = true
        pivot.add(l)
        return pivot
      }
      const armL = mkLimb(-0.46, 1.78, 0.55, cloth)
      const armR = mkLimb(0.46, 1.78, 0.55, cloth)
      const legL = mkLimb(-0.17, 1.05, 0.7, dark)
      const legR = mkLimb(0.17, 1.05, 0.7, dark)
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 2, toneMapped: false }))
      badge.position.set(0.15, 1.7, 0.33)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 32), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 2, toneMapped: false }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.12
      g.add(body, head, hair, armL, armR, legL, legR, badge, ring)
      const label = makeLabel(u.name, '#ffffff', 0.7)
      label.position.set(0, 3.2, 0)
      g.add(label)
      g.traverse((o) => (o.userData.user = u.id))
      scene.add(g)
      return { id: u.id, g, body, ring, limbs: [armL, armR, legL, legR], label, home: lobby(i), walk: null as null | { t0: number; to: THREE.Vector3; allow: boolean } }
    })

    const flash = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    flash.rotation.x = -Math.PI / 2
    scene.add(flash)
    const cap = makeLabel('', '#ffffff', 1)
    cap.position.set(0, 7.5, 6)
    scene.add(cap)

    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const dom = stage.renderer.domElement
    let down: { x: number; y: number } | null = null
    const pd = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
    const pu = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
      const r = dom.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, stage.camera)
      const hits = ray.intersectObjects(scene.children, true).filter((h) => !(h.object instanceof THREE.Sprite))
      for (const h of hits) {
        if (h.object.userData.user) return ref.current.onSelect(h.object.userData.user)
        if (h.object.userData.room) return ref.current.onTry(h.object.userData.room)
      }
    }
    dom.addEventListener('pointerdown', pd)
    dom.addEventListener('pointerup', pu)

    let seenKey = -1
    let lastView = ''
    let capUntil = 0
    let flashT = -9
    let flashAt = new THREE.Vector3()
    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.95)
        stage.controls.target.set(0, 0, 1)
        stage.controls.update()
      }
      if (p.attempt.key !== seenKey) {
        seenKey = p.attempt.key
        const who = people.find((x) => x.id === p.sel)
        const ri = RESOURCES.findIndex((r) => r.id === p.attempt.res)
        if (who && ri >= 0 && p.attempt.key > 0) {
          who.walk = { t0: t, to: roomPos(ri).add(new THREE.Vector3(0, 0, 3.6)), allow: p.attempt.allow }
          cap.setText(p.attempt.allow ? 'دسترسی مجاز شد' : 'دسترسی رد شد', p.attempt.allow ? '#35f0a8' : '#ff6a86')
          capUntil = t + 3.2
        }
      }
      cap.visible = capUntil > t
      people.forEach((pe) => {
        const sel = pe.id === p.sel
        const ringM = pe.ring.material as THREE.MeshStandardMaterial
        ringM.emissiveIntensity = sel ? 4 + Math.sin(t * 5) : 1.2
        pe.g.scale.setScalar(sel ? 1.12 : 1)
        pe.label.setText(USERS.find((u) => u.id === pe.id)!.name, sel ? '#ffffff' : '#aab6d8')
        const moving = !!pe.walk
        const sw = moving ? Math.sin(t * 11) * 0.7 : Math.sin(t * 1.5 + pe.id.length) * 0.05
        pe.limbs[0].rotation.x = sw
        pe.limbs[1].rotation.x = -sw
        pe.limbs[2].rotation.x = -sw
        pe.limbs[3].rotation.x = sw
        if (pe.walk) {
          const u = (t - pe.walk.t0) / 1.6
          if (u < 1) {
            const f = Math.min(1, u * 1.15)
            pe.g.position.lerpVectors(pe.home, pe.walk.to, f)
            pe.g.position.y = Math.abs(Math.sin(t * 12)) * 0.12
          } else if (u < 1.6) {
            if (!pe.walk.allow) {
              const b = (u - 1) / 0.6
              pe.g.position.lerpVectors(pe.walk.to, pe.home, b)
              if (flashT < pe.walk.t0 + 1.5) {
                flashT = t
                flashAt = pe.walk.to.clone()
              }
            } else {
              pe.g.position.copy(pe.walk.to).add(new THREE.Vector3(0, 0, -(u - 1) * 3))
              pe.g.position.y = 0
            }
          } else if (u < 2.2) {
            const b = (u - 1.6) / 0.6
            pe.g.position.lerpVectors(pe.g.position, pe.home, b)
          } else {
            pe.g.position.copy(pe.home)
            pe.walk = null
          }
        }
      })
      const fa = t - flashT
      const fm = flash.material as THREE.MeshBasicMaterial
      flash.visible = fa >= 0 && fa < 1
      if (flash.visible) {
        flash.position.set(flashAt.x, 0.4, flashAt.z)
        flash.scale.setScalar(1 + fa * 2.5)
        fm.opacity = 0.9 * (1 - fa)
      }
      rooms.forEach((r, i) => {
        const c = p.cells[r.id]
        const allow = !!c?.allow
        const mism = !!c && c.allow !== c.want
        const dm = r.door.material as THREE.MeshBasicMaterial
        dm.color.set(allow ? 0x35f0a8 : 0xff3d6b)
        dm.opacity = allow ? 0.18 + Math.sin(t * 3 + i) * 0.04 : 0.5
        r.warn.visible = mism
        ;(r.warn.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(t * 6)
        r.core.rotation.y = t
        r.core.position.y = 1.4 + Math.sin(t * 2 + i) * 0.1
        r.label.setText(RESOURCES[i].title, mism ? '#ffc247' : allow ? '#35f0a8' : '#ff8aa0')
      })
      stage.bloom.strength = 0.5
    })
    return () => {
      off()
      dom.removeEventListener('pointerdown', pd)
      dom.removeEventListener('pointerup', pu)
      stage.dispose()
    }
  }, [props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="campus3d" />
}
