import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { Kind, SimEvent, Topology, Node } from '@/core/netsim'
import { Stage } from '../three/stage'
import { makeLabel, type Label } from '../three/labels'
import { attackerDevice, clientDevice, firewallDevice, idsDevice, internetDevice, serverDevice, switchDevice, type Device } from '../three/devices'
import { dotsAt } from './packets'

type Props = {
  topo: Topology
  sel: string | null
  linkFrom: string | null
  byTick: SimEvent[][]
  cursor: number
  compromisedAt: Record<string, number>
  alertsAt: Record<string, number[]>
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
  view: 'iso' | 'top' | 'side'
  dark: boolean
}

const W = 900
const H = 520
const toWorld = (x: number, y: number) => new THREE.Vector3((x - W / 2) / 30, 0, (y - H / 2) / 30)
const toBoard = (v: THREE.Vector3) => ({ x: Math.max(30, Math.min(W - 30, v.x * 30 + W / 2)), y: Math.max(30, Math.min(H - 40, v.z * 30 + H / 2)) })

const build = (kind: Kind): Device => {
  switch (kind) {
    case 'internet':
      return internetDevice()
    case 'attacker':
      return attackerDevice()
    case 'client':
      return clientDevice()
    case 'web':
      return serverDevice(0x3d8bff, 5, 'web')
    case 'db':
      return serverDevice(0xb06bff, 6, 'db')
    case 'fw':
      return firewallDevice()
    case 'ids':
      return idsDevice()
    default:
      return switchDevice()
  }
}

const PCOL: Record<string, number> = { legit: 0x35f0a8, flood: 0xffb020 }
const MAXP = 900

const xTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.strokeStyle = '#ff4d6d'
  g.lineWidth = 16
  g.lineCap = 'round'
  g.shadowColor = '#ff4d6d'
  g.shadowBlur = 18
  g.beginPath()
  g.moveTo(32, 32)
  g.lineTo(96, 96)
  g.moveTo(96, 32)
  g.lineTo(32, 96)
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

type NodeObj = { dev: Device; name: Label; tag: Label; shock: THREE.Mesh; kind: Kind; id: string }

export default function Board3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const api = useRef<{ stage: Stage } | null>(null)
  const sig = props.topo.nodes.map((n) => n.id + n.kind).join('|') + '#' + props.topo.links.map((l) => l.join('-')).join('|')

  useEffect(() => {
    const el = host.current!
    const stage = new Stage(el, ref.current.dark)
    api.current = { stage }
    const scene = stage.scene
    const world = new THREE.Group()
    scene.add(world)
    const nodes = new Map<string, NodeObj>()
    const topo = ref.current.topo
    topo.nodes.forEach((n) => {
      const dev = build(n.kind)
      const name = makeLabel(n.name)
      name.position.set(0, 4.3, 0)
      dev.group.add(name)
      const tag = makeLabel('', '#ffb020', 0.62)
      tag.position.set(0, 3.55, 0)
      dev.group.add(tag)
      const shock = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.0, 64),
        new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      )
      shock.rotation.x = -Math.PI / 2
      shock.position.y = 0.3
      dev.group.add(shock)
      dev.group.userData.id = n.id
      dev.group.traverse((o) => (o.userData.id = n.id))
      world.add(dev.group)
      nodes.set(n.id, { dev, name, tag, shock, kind: n.kind, id: n.id })
    })

    const linkGroup = new THREE.Group()
    world.add(linkGroup)
    const linkMeshes: { a: string; b: string; m: THREE.Mesh; glowM: THREE.Mesh; plugs: THREE.Mesh[]; dashes: THREE.Mesh[] }[] = []
    topo.links.forEach(([a, b]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), new THREE.MeshStandardMaterial({ color: 0x1d2a55, metalness: 0.8, roughness: 0.3, emissive: 0x2c4bd1, emissiveIntensity: 0.55 }))
      const glowM = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 10), new THREE.MeshBasicMaterial({ color: 0x3d6bff, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      const plugs = [0, 1].map(() => {
        const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 12), new THREE.MeshPhysicalMaterial({ color: 0x9aa7d0, metalness: 0.9, roughness: 0.25 }))
        linkGroup.add(pl)
        return pl
      })
      const dashes = Array.from({ length: 5 }, () => {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7fa6ff, toneMapped: false }))
        linkGroup.add(d)
        return d
      })
      linkGroup.add(m, glowM)
      linkMeshes.push({ a, b, m, glowM, plugs, dashes })
    })

    const pgeo = new THREE.SphereGeometry(0.14, 12, 10)
    const mk = (c: number) => {
      const im = new THREE.InstancedMesh(pgeo, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), MAXP)
      im.count = 0
      im.frustumCulled = false
      scene.add(im)
      return im
    }
    const meshes = { legit: mk(0x35f0a8), flood: mk(0xffb020), atk: mk(0xff3d6b) }
    const dummy = new THREE.Object3D()

    const xtex = xTexture()
    const xs: THREE.Sprite[] = []
    for (let i = 0; i < 90; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: xtex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      s.visible = false
      s.renderOrder = 15
      scene.add(s)
      xs.push(s)
    }
    const ripples: THREE.Mesh[] = []
    for (let i = 0; i < 40; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      r.rotation.x = -Math.PI / 2
      r.visible = false
      scene.add(r)
      ripples.push(r)
    }

    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const dom = stage.renderer.domElement
    let drag: { id: string; moved: boolean } | null = null
    const setNdc = (e: PointerEvent) => {
      const r = dom.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, stage.camera)
    }
    const pickNode = () => {
      const hits = ray.intersectObjects([...nodes.values()].map((n) => n.dev.group), true)
      for (const h of hits) if (h.object.userData.id && !(h.object instanceof THREE.Sprite)) return h.object.userData.id as string
      return null
    }
    const down = (e: PointerEvent) => {
      setNdc(e)
      const id = pickNode()
      if (id) {
        drag = { id, moved: false }
        stage.controls.enabled = false
        dom.setPointerCapture(e.pointerId)
        ref.current.onSelect(id)
      } else if (e.button === 0) {
        drag = null
      }
    }
    const move = (e: PointerEvent) => {
      setNdc(e)
      if (!drag) {
        dom.style.cursor = pickNode() ? 'grab' : 'default'
        return
      }
      drag.moved = true
      dom.style.cursor = 'grabbing'
      const p = new THREE.Vector3()
      if (ray.ray.intersectPlane(plane, p)) {
        const b = toBoard(p)
        ref.current.onMove(drag.id, b.x, b.y)
      }
    }
    const up = (e: PointerEvent) => {
      if (!drag) {
        const downMoved = false
        setNdc(e)
        if (!pickNode() && !downMoved) ref.current.onSelect(null)
      }
      drag = null
      stage.controls.enabled = true
    }
    dom.addEventListener('pointerdown', down)
    dom.addEventListener('pointermove', move)
    dom.addEventListener('pointerup', up)

    const vec = new THREE.Vector3()
    const up3 = new THREE.Vector3(0, 1, 0)
    const wasHit = new Map<string, boolean>()
    let lastView = ''
    const off = stage.onFrame((t) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
      }
      const pos = new Map(p.topo.nodes.map((n) => [n.id, n]))
      const hitNow = (id: string) => p.compromisedAt[id] !== undefined && p.cursor >= p.compromisedAt[id]
      const busy: Record<string, number> = {}
      const dots = dotsAt(p.byTick, p.cursor, pos, 4)
      for (const d of dots) {
        busy[d.seg[0]] = Math.min(1, (busy[d.seg[0]] ?? 0) + 0.04)
        busy[d.seg[1]] = Math.min(1, (busy[d.seg[1]] ?? 0) + 0.04)
      }

      p.topo.nodes.forEach((n: Node) => {
        const o = nodes.get(n.id)
        if (!o) return
        const w = toWorld(n.x, n.y)
        o.dev.group.position.x = w.x
        o.dev.group.position.z = w.z
        const alerts = p.alertsAt[n.id] ?? []
        const alert = alerts.some((a) => p.cursor >= a && p.cursor - a < 3)
        const hit = hitNow(n.id)
        if (hit && !wasHit.get(n.id) && p.cursor - p.compromisedAt[n.id] < 1.5) stage.fx.burst(new THREE.Vector3(w.x, 1.6, w.z), 0xff3358)
        wasHit.set(n.id, hit)
        o.dev.update(t, { hit, sel: p.sel === n.id || p.linkFrom === n.id, busy: busy[n.id] ?? 0, alert })
        o.name.setText(n.name, hit ? '#ff6a86' : p.sel === n.id ? '#ffffff' : '#e8eefc')
        let tag = ''
        let c = '#ffb020'
        if (n.kind === 'fw') tag = n.rateLimit > 0 ? `حد نرخ ${n.rateLimit}/t` : `${n.rules.length} قاعده`
        else if (n.kind === 'ids') {
          tag = n.mode === 'prevent' ? 'IPS فعال' : 'IDS'
          c = n.mode === 'prevent' ? '#35d49a' : '#8bb4ff'
        } else if (n.kind === 'web' || n.kind === 'db') {
          tag = n.vulnerable ? 'آسیب‌پذیر' : 'وصله‌شده'
          c = n.vulnerable ? '#ff6a86' : '#35d49a'
        }
        if (hit) {
          tag = 'نفوذ شد'
          c = '#ff6a86'
        }
        o.tag.visible = !!tag
        if (tag) o.tag.setText(tag, c)
        const age = hit ? p.cursor - p.compromisedAt[n.id] : 99
        const sm = o.shock.material as THREE.MeshBasicMaterial
        if (age >= 0 && age < 3) {
          o.shock.visible = true
          o.shock.scale.setScalar(1 + age * 2.2)
          sm.opacity = Math.max(0, 0.9 - age / 3)
        } else o.shock.visible = false
      })

      linkMeshes.forEach(({ a, b, m, glowM, plugs, dashes }) => {
        const A = pos.get(a)
        const B = pos.get(b)
        if (!A || !B) return
        const va = toWorld(A.x, A.y).setY(0.9)
        const vb = toWorld(B.x, B.y).setY(0.9)
        const mid = va.clone().add(vb).multiplyScalar(0.5)
        const len = va.distanceTo(vb)
        for (const o of [m, glowM]) {
          o.position.copy(mid)
          o.scale.set(1, len, 1)
          o.quaternion.setFromUnitVectors(up3, vb.clone().sub(va).normalize())
        }
        const dir = vb.clone().sub(va).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(up3, dir)
        plugs[0].position.copy(va).addScaledVector(dir, 0.6)
        plugs[1].position.copy(vb).addScaledVector(dir, -0.6)
        plugs.forEach((pl) => pl.quaternion.copy(q))
        const load = Math.min(1, (busy[a] ?? 0) * 0.5 + (busy[b] ?? 0) * 0.5)
        dashes.forEach((d, i) => {
          const f = (t * (0.25 + load * 0.9) + i / dashes.length) % 1
          d.position.lerpVectors(va, vb, f)
          d.scale.setScalar(0.6 + load * 1.2)
          ;(d.material as THREE.MeshBasicMaterial).color.set(load > 0.5 ? 0xffd27f : 0x7fa6ff)
        })
        ;(m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + load * 2.2
        ;(glowM.material as THREE.MeshBasicMaterial).opacity = 0.08 + load * 0.2
      })

      const counts = { legit: 0, flood: 0, atk: 0 }
      let xi = 0
      let ri = 0
      for (const d of dots) {
        const a = pos.get(d.seg[0])
        const b = pos.get(d.seg[1])
        if (!a || !b) continue
        const va = toWorld(a.x, a.y)
        const vb = toWorld(b.x, b.y)
        const lane = ((Number(d.key.split('-')[1]) * 7) % 5) - 2
        const side = vec.copy(vb).sub(va).setY(0).normalize()
        const ox = -side.z * lane * 0.045
        const oz = side.x * lane * 0.045
        if (d.drop) {
          if (xi < xs.length) {
            const s = xs[xi++]
            s.visible = true
            const at = pos.get(d.at ?? d.seg[1]) ?? b
            const w = toWorld(at.x, at.y)
            s.position.set(w.x + ox * 4, 1.4 + (1 - d.fade) * 1.1, w.z + oz * 4)
            s.scale.setScalar(0.55 * d.fade + 0.15)
            ;(s.material as THREE.SpriteMaterial).opacity = d.fade
          }
          if (ri < ripples.length && Number(d.key.split('-')[1]) % 3 === 0) {
            const r = ripples[ri++]
            const at = pos.get(d.at ?? d.seg[1]) ?? b
            const w = toWorld(at.x, at.y)
            r.visible = true
            r.position.set(w.x, 0.35, w.z)
            r.scale.setScalar(1.2 + (1 - d.fade) * 2.4)
            ;(r.material as THREE.MeshBasicMaterial).opacity = d.fade * 0.6
          }
          continue
        }
        const target = d.kind === 'legit' ? meshes.legit : d.kind === 'flood' ? meshes.flood : meshes.atk
        const key = d.kind === 'legit' ? 'legit' : d.kind === 'flood' ? 'flood' : 'atk'
        for (let tr = 0; tr < 3; tr++) {
          if (counts[key] >= MAXP) break
          const ff = Math.max(0, d.f - tr * 0.07)
          const px = va.x + (vb.x - va.x) * ff + ox
          const pz = va.z + (vb.z - va.z) * ff + oz
          dummy.position.set(px, 0.95 + Math.sin(t * 5 + d.p * 20) * 0.03, pz)
          dummy.scale.setScalar(tr === 0 ? 1 : tr === 1 ? 0.62 : 0.34)
          dummy.updateMatrix()
          target.setMatrixAt(counts[key]++, dummy.matrix)
        }
      }
      for (; xi < xs.length; xi++) xs[xi].visible = false
      for (; ri < ripples.length; ri++) ripples[ri].visible = false
      meshes.legit.count = counts.legit
      meshes.flood.count = counts.flood
      meshes.atk.count = counts.atk
      meshes.legit.instanceMatrix.needsUpdate = true
      meshes.flood.instanceMatrix.needsUpdate = true
      meshes.atk.instanceMatrix.needsUpdate = true
      stage.bloom.strength = (ref.current.dark ? 0.55 : 0.3) + Math.min(0.35, dots.length * 0.004)
    })

    return () => {
      off()
      dom.removeEventListener('pointerdown', down)
      dom.removeEventListener('pointermove', move)
      dom.removeEventListener('pointerup', up)
      stage.dispose()
      api.current = null
    }
  }, [sig, props.dark])

  return <div ref={host} className="bn-3d" data-testid="board3d" />
}

export { PCOL }
