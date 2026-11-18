import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'

export type Item = { id: string; label: string; l0: number; i0: number; l: number; i: number; ale: number; ale0: number }

type Props = { items: Item[]; dark: boolean; view: 'iso' | 'top' | 'side' }

const tileColor = (score: number) => {
  const c = new THREE.Color()
  c.setHSL(0.36 - 0.36 * Math.min(1, (score - 1) / 24), 0.65, 0.2)
  return c
}

const cell = 2.3

export default function Risk3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.items.map((x) => x.id).join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const world = (l: number, i: number) => new THREE.Vector3((l - 3) * cell, 0, (3 - i) * cell)

    for (let l = 1; l <= 5; l++)
      for (let i = 1; i <= 5; i++) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(cell - 0.12, 0.2, cell - 0.12), new THREE.MeshStandardMaterial({ color: tileColor(l * i), metalness: 0.3, roughness: 0.5, emissive: tileColor(l * i), emissiveIntensity: 0.06 }))
        t.position.copy(world(l, i)).setY(0.1)
        t.receiveShadow = true
        scene.add(t)
      }
    const axL = makeLabel('احتمال ←', '#9fb3ff', 0.9)
    axL.position.set(0, 0.5, 3.3 * cell)
    scene.add(axL)
    const axI = makeLabel('پیامد ↑', '#9fb3ff', 0.9)
    axI.position.set(-3.7 * cell, 0.5, 0)
    scene.add(axI)

    type O = { id: string; g: THREE.Group; orb: THREE.Mesh; pillar: THREE.Mesh; ghost: THREE.Mesh; line: THREE.Line; label: ReturnType<typeof makeLabel>; cur: THREE.Vector3; h: number }
    const objs: O[] = ref.current.items.map((it) => {
      const g = new THREE.Group()
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff4d6d, emissiveIntensity: 1.2, toneMapped: false }))
      orb.castShadow = true
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, toneMapped: false }))
      const ghost = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshBasicMaterial({ color: 0x9aa3b8, wireframe: true, transparent: true, opacity: 0.6, toneMapped: false }))
      const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
      const line = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0x35d49a, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.7 }))
      const label = makeLabel(it.label, '#ffffff', 0.6)
      g.add(orb, pillar, label)
      scene.add(g, ghost, line)
      return { id: it.id, g, orb, pillar, ghost, line, label, cur: world(it.l0, it.i0), h: 1 }
    })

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
        const off = new THREE.Vector3(((k % 3) - 1) * 0.5, 0, (Math.floor(k / 3) % 3 - 1) * 0.5)
        const target = world(it.l, it.i).add(off)
        o.cur.lerp(target, Math.min(1, dt * 3.5))
        const h = 0.6 + (it.ale / maxAle) * 4.2
        o.h += (h - o.h) * Math.min(1, dt * 3.5)
        o.g.position.set(o.cur.x, 0.2, o.cur.z)
        o.orb.position.y = o.h + 0.55 + Math.sin(t * 2 + k) * 0.08
        o.pillar.scale.set(1, o.h, 1)
        o.pillar.position.y = o.h / 2
        o.label.position.y = o.h + 1.5 + (k % 3) * 0.55
        const m = o.orb.material as THREE.MeshStandardMaterial
        m.emissive.copy(tileColor(it.l * it.i)).multiplyScalar(0.75)
        const gp = world(it.l0, it.i0).add(off)
        o.ghost.position.set(gp.x, 0.6, gp.z)
        o.ghost.rotation.y = t
        const moved = Math.hypot(it.l - it.l0, it.i - it.i0) > 0.05
        o.ghost.visible = moved
        o.line.visible = moved
        const pos = o.line.geometry.attributes.position as THREE.BufferAttribute
        pos.setXYZ(0, gp.x, 0.6, gp.z)
        pos.setXYZ(1, o.cur.x, 0.6, o.cur.z)
        pos.needsUpdate = true
        o.line.computeLineDistances()
      })
      stage.bloom.strength = 0.3
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="risk3d" />
}
