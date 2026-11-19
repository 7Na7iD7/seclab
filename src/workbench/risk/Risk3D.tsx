import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'

export type Item = { id: string; label: string; l0: number; i0: number; l: number; i: number; ale: number; ale0: number }

type Props = { items: Item[]; dark: boolean; view: 'iso' | 'top' | 'side' }

const heat = (score: number, light = 0.2, sat = 0.7) => {
  const c = new THREE.Color()
  c.setHSL(0.36 - 0.36 * Math.min(1, (score - 1) / 24), sat, light)
  return c
}

const cell = 2.3
const ARC = 24

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })

export default function Risk3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.items.map((x) => x.id).join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const hi = stage.quality === 'high'
    const world = (l: number, i: number) => new THREE.Vector3((l - 3) * cell, 0, (3 - i) * cell)
    const half = 2.5 * cell + 0.2

    const slab = new THREE.Mesh(new RoundedBoxGeometry(half * 2 + 1.2, 0.22, half * 2 + 1.2, 4, 0.1), metal(0x1b2547, { roughness: 0.5 }))
    slab.position.y = -0.04
    slab.receiveShadow = true
    scene.add(slab)

    const tileGeo = new RoundedBoxGeometry(cell - 0.14, 0.3, cell - 0.14, 3, 0.07)
    for (let l = 1; l <= 5; l++)
      for (let i = 1; i <= 5; i++) {
        const s = l * i
        const m = new THREE.MeshPhysicalMaterial({ color: heat(s, 0.17, 0.6), metalness: 0.25, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.45, emissive: heat(s, 0.14, 0.7), emissiveIntensity: 0.05 })
        const t = new THREE.Mesh(tileGeo, m)
        t.position.copy(world(l, i)).setY(0.2)
        t.receiveShadow = true
        scene.add(t)
        const n = makeLabel(String(s), '#ffffff', 0.34)
        n.position.copy(world(l, i)).add(new THREE.Vector3(0.62, 0.45, 0.62))
        ;(n.material as THREE.SpriteMaterial).opacity = 0.5
        scene.add(n)
      }

    const railMat = metal(0x8aa0e6, { roughness: 0.3 })
    const rail = (len: number, x: number, z: number, rot: number) => {
      const r = new THREE.Mesh(new RoundedBoxGeometry(len, 0.14, 0.14, 2, 0.05), railMat)
      r.position.set(x, 0.42, z)
      r.rotation.y = rot
      scene.add(r)
    }
    rail(half * 2, 0, half, 0)
    rail(half * 2, 0, -half, 0)
    rail(half * 2, half, 0, Math.PI / 2)
    rail(half * 2, -half, 0, Math.PI / 2)
    ;[
      [half, half],
      [half, -half],
      [-half, half],
      [-half, -half]
    ].forEach(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 16), railMat)
      post.position.set(x, 0.55, z)
      post.castShadow = true
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, toneMapped: false }))
      cap.position.set(x, 1.2, z)
      scene.add(post, cap)
    })

    for (let k = 1; k <= 5; k++) {
      const a = makeLabel(String(k), '#9fb3ff', 0.55)
      a.position.set((k - 3) * cell, 0.55, half + 0.9)
      const b = makeLabel(String(k), '#9fb3ff', 0.55)
      b.position.set(-half - 0.9, 0.55, (3 - k) * cell)
      scene.add(a, b)
    }
    const axL = makeLabel('احتمال ←', '#9fb3ff', 0.95)
    axL.position.set(0, 0.6, half + 2.2)
    scene.add(axL)
    const axI = makeLabel('پیامد ↑', '#9fb3ff', 0.95)
    axI.position.set(-half - 2.2, 0.6, 0)
    scene.add(axI)

    const glassMat = () =>
      hi
        ? new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, metalness: 0, roughness: 0.04, transmission: 0.95, thickness: 1.4, ior: 1.4, transparent: true, opacity: 1, clearcoat: 1, envMapIntensity: 1.4, attenuationColor: new THREE.Color(0x7fb0ff), attenuationDistance: 3 })
        : new THREE.MeshPhysicalMaterial({ color: 0x5f7fc0, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.2, clearcoat: 0.6, envMapIntensity: 0.7, depthWrite: false })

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
