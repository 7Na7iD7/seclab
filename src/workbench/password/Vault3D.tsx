import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'

type Props = { names: string[]; times: number[]; elapsed: number; dark: boolean; view: 'iso' | 'top' | 'side' }

const emi = (c: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false })

export default function Vault3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.names.join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const n = ref.current.names.length
    const cols = 6
    const pos = (i: number) => new THREE.Vector3(-4 + (i % cols) * 3.2 + 3, 0, -3.2 + Math.floor(i / cols) * 6.4)

    const rig = new THREE.Group()
    rig.position.set(-12.5, 0, 0)
    const rack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x3a2a4a, metalness: 0.7, roughness: 0.3 }))
    rack.position.y = 1.7
    rack.castShadow = true
    rig.add(rack)
    const fans: THREE.Mesh[] = []
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const fan = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 20), emi(0xff3d6b, 2.2))
        fan.position.set(-0.45 + c * 0.9, 0.7 + r * 1.0, 1.32)
        rig.add(fan)
        fans.push(fan)
      }
    }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 0.2, 40), new THREE.MeshStandardMaterial({ color: 0x131b36, metalness: 0.7, roughness: 0.3 }))
    base.position.y = 0.1
    rig.add(base)
    const rl = makeLabel('دستگاه شکستن گذرواژه', '#ff8aa0')
    rl.position.set(0, 5, 0)
    rig.add(rl)
    scene.add(rig)

    type V = { g: THREE.Group; door: THREE.Group; ring: THREE.Mesh; label: ReturnType<typeof makeLabel>; sparks: THREE.Points; open: number; boom: number }
    const vs: V[] = ref.current.names.map((name, i) => {
      const g = new THREE.Group()
      g.position.copy(pos(i))
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x34437e, metalness: 0.7, roughness: 0.3 }))
      body.position.y = 1.2
      body.castShadow = true
      g.add(body)
      const door = new THREE.Group()
      door.position.set(-1.1, 1.2, 1.12)
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 0.12), new THREE.MeshStandardMaterial({ color: 0x4a5aa0, metalness: 0.85, roughness: 0.22 }))
      panel.position.x = 1
      door.add(panel)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 10, 40), emi(0x35d49a, 2.4))
      ring.position.set(1, 0, 0.1)
      door.add(ring)
      const spokes = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), emi(0x35d49a, 1.6))
      spokes.position.set(1, 0, 0.12)
      door.add(spokes)
      g.add(door)
      const label = makeLabel(name, '#e8eefc', 0.9)
      label.position.set(0, 3.7, 0)
      g.add(label)
      const sg = new THREE.BufferGeometry()
      const arr = new Float32Array(60 * 3)
      for (let k = 0; k < 60; k++) arr.set([(Math.random() - 0.5) * 1.6, Math.random() * 2, (Math.random() - 0.5) * 1.6], k * 3)
      sg.setAttribute('position', new THREE.BufferAttribute(arr, 3))
      const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xff5a7a, size: 0.12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      sparks.position.y = 2.4
      g.add(sparks)
      scene.add(g)
      return { g, door, ring, label, sparks, open: 0, boom: 0 }
    })

    const bead = new THREE.SphereGeometry(0.09, 8, 8)
    const beads = Array.from({ length: 40 }, () => {
      const m = new THREE.Mesh(bead, new THREE.MeshBasicMaterial({ color: 0xff7a95, toneMapped: false }))
      scene.add(m)
      return m
    })
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), beamMat)
    scene.add(beam)

    let lastView = ''
    const up = new THREE.Vector3(0, 1, 0)
    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(1.05)
        stage.controls.update()
      }
      let target = -1
      let best = Infinity
      vs.forEach((v, i) => {
        const T = p.times[i]
        const cracked = T <= p.elapsed
        if (!cracked && T < best) {
          best = T
          target = i
        }
        const goal = cracked ? 1 : 0
        v.open += (goal - v.open) * Math.min(1, dt * 3)
        if (cracked && v.boom === 0) v.boom = 0.001
        if (!cracked) v.boom = 0
        if (v.boom > 0) v.boom += dt
        v.door.rotation.y = -v.open * 1.9
        const rm = v.ring.material as THREE.MeshStandardMaterial
        rm.emissive.set(cracked ? 0xff3d6b : 0x35d49a)
        rm.emissiveIntensity = cracked ? 2.5 + Math.sin(t * 8) : 2.4
        v.label.setText(p.names[i], cracked ? '#ff6a86' : '#e8eefc')
        const sm = v.sparks.material as THREE.PointsMaterial
        sm.opacity = cracked ? Math.max(0, 0.9 - v.boom * 0.25) : 0
        v.sparks.position.y = 2.4 + Math.min(3, v.boom * 1.5)
      })
      const hasTarget = target >= 0 && p.elapsed > 0
      beam.visible = hasTarget
      beads.forEach((b) => (b.visible = hasTarget))
      if (hasTarget) {
        const a = new THREE.Vector3(rig.position.x + 1.2, 2.3, 0)
        const b = pos(target).setY(1.5)
        beam.position.copy(a).lerp(b, 0.5)
        beam.scale.set(1, a.distanceTo(b), 1)
        beam.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
        beads.forEach((m, k) => {
          const f = (t * 1.6 + k / beads.length) % 1
          m.position.lerpVectors(a, b, f)
          m.position.y += Math.sin(f * Math.PI * 4 + k) * 0.08
        })
      }
      fans.forEach((f, i) => {
        f.rotation.z = t * (4 + i)
        ;(f.material as THREE.MeshStandardMaterial).emissiveIntensity = hasTarget ? 3 + Math.sin(t * 9 + i) : 0.5
      })
      stage.bloom.strength = 0.55
    })
    return () => {
      off()
      stage.dispose()
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d bn-3d-wide" data-testid="vault3d" />
}
