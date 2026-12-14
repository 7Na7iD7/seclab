import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { glowSprite, metal, plastic } from './materials'

export type DeviceState = { hit: boolean; sel: boolean; busy: number; alert: boolean }
export type Device = { group: THREE.Group; update: (t: number, s: DeviceState) => void; pick: THREE.Object3D[] }

const glow = (color: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: i, toneMapped: false })

const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2))

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = true
  o.receiveShadow = true
  return o
}

const bolt = (parent: THREE.Object3D, x: number, y: number, z: number, axis: 'y' | 'z' = 'y') => {
  const b = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), metal(0xaab4cc, { roughness: 0.3 }), x, y, z)
  if (axis === 'z') b.rotation.x = Math.PI / 2
  b.castShadow = false
  parent.add(b)
}

const base = (color: number, r = 1.5) => {
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(r, r * 1.1, 0.14, 56), metal(0x1b2447, { metalness: 0.8, roughness: 0.3 }), 0, 0.07, 0))
  g.add(mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.98, 0.1, 56), metal(0x232f5c), 0, 0.17, 0))
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.04, 12, 72), glow(color, 2.4))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.23
  g.add(ring)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    bolt(g, Math.cos(a) * r * 0.82, 0.23, Math.sin(a) * r * 0.82)
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(120,160,255,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35, color }))
  halo.scale.set(r * 4.6, r * 4.6, 1)
  halo.position.y = 0.2
  g.add(halo)
  return { g, ring, halo }
}

const aura = (r: number) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  m.position.y = 1.4
  return m
}

const finish = (group: THREE.Group, ring: THREE.Mesh, halo: THREE.Sprite, accent: number, hitAura: THREE.Mesh, extra: (t: number, s: DeviceState) => void, pick: THREE.Object3D[]): Device => {
  group.add(hitAura)
  const ringMat = ring.material as THREE.MeshStandardMaterial
  const haloMat = halo.material as THREE.SpriteMaterial
  const auraMat = hitAura.material as THREE.MeshBasicMaterial
  const col = new THREE.Color(accent)
  const red = new THREE.Color(0xff2d55)
  const amber = new THREE.Color(0xffb020)
  const white = new THREE.Color(0xffffff)
  return {
    group,
    pick,
    update: (t, s) => {
      const c = s.hit ? red : s.alert ? amber : s.sel ? white : col
      ringMat.emissive.copy(c)
      ringMat.emissiveIntensity = s.hit ? 2.2 + Math.sin(t * 8) * 1.1 : s.sel ? 3.2 : 2.2 + s.busy * 1.2
      haloMat.color.copy(c)
      haloMat.opacity = s.hit ? 0.5 + Math.sin(t * 8) * 0.15 : s.sel ? 0.55 : 0.3 + s.busy * 0.2
      auraMat.opacity = s.hit ? 0.1 + (Math.sin(t * 6) + 1) * 0.06 : 0
      hitAura.scale.setScalar(1 + (s.hit ? Math.sin(t * 4) * 0.06 : 0))
      group.position.y = s.sel ? 0.12 + Math.sin(t * 3) * 0.04 : 0
      extra(t, s)
    }
  }
}

const globeTexture = () => {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#0a2a66'
  g.fillRect(0, 0, 512, 256)
  let s = 7
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 70; i++) {
    const x = r() * 512
    const y = 40 + r() * 170
    const w = 14 + r() * 40
    g.fillStyle = `rgba(40,150,255,${0.35 + r() * 0.4})`
    for (let k = 0; k < 14; k++) {
      g.beginPath()
      g.arc(x + (r() - 0.5) * w, y + (r() - 0.5) * w * 0.6, 3 + r() * 9, 0, 7)
      g.fill()
    }
  }
  g.fillStyle = 'rgba(180,230,255,.9)'
  for (let i = 0; i < 90; i++) g.fillRect(r() * 512, r() * 256, 2, 2)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export const internetDevice = (): Device => {
  const { g, ring, halo } = base(0x4aa8ff, 1.8)
  const globe = new THREE.Group()
  globe.position.y = 2.2
  const body = mesh(new THREE.SphereGeometry(1.12, 56, 40), new THREE.MeshPhysicalMaterial({ map: globeTexture(), emissiveMap: globeTexture(), emissive: 0x2a6bd0, emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.35, clearcoat: 0.8 }))
  globe.add(body)
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.28, 40, 28), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.14, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
  globe.add(atmo)
  const wire = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, wireframe: true, transparent: true, opacity: 0.18, toneMapped: false }))
  globe.add(wire)
  const arcs: THREE.Line[] = []
  for (let i = 0; i < 5; i++) {
    const a = new THREE.Vector3().setFromSphericalCoords(1.15, 0.9 + i * 0.35, i * 1.4)
    const b = new THREE.Vector3().setFromSphericalCoords(1.15, 2.1 - i * 0.2, i * 1.4 + 2.2)
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(2)
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineDashedMaterial({ color: 0x9fd4ff, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.9 }))
    line.computeLineDistances()
    globe.add(line)
    arcs.push(line)
  }
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(1.6 + i * 0.2, 0.012, 8, 100), glow(0x4aa8ff, 1.6))
    o.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0)
    globe.add(o)
  }
  const sats = [0, 1, 2].map((i) => {
    const s = new THREE.Group()
    s.add(mesh(rbox(0.16, 0.1, 0.1, 0.02), metal(0xdde6ff)))
    s.add(mesh(new THREE.BoxGeometry(0.34, 0.01, 0.12), glow(0x4aa8ff, 1.2), 0.26, 0, 0))
    s.add(mesh(new THREE.BoxGeometry(0.34, 0.01, 0.12), glow(0x4aa8ff, 1.2), -0.26, 0, 0))
    globe.add(s)
    return { s, i }
  })
  g.add(globe)
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.9, 20), metal(0x34437e), 0, 0.65, 0))
  const a = aura(1.9)
  a.position.y = 2.2
  return finish(g, ring, halo, 0x4aa8ff, a, (t) => {
    globe.rotation.y = t * 0.22
    arcs.forEach((l, i) => ((l.material as THREE.LineDashedMaterial).dashSize = 0.14 + Math.sin(t * 2 + i) * 0.05))
    sats.forEach(({ s, i }) => {
      s.position.set(Math.cos(t * 0.9 + i * 2.1) * 1.8, Math.sin(t * 0.7 + i) * 0.7, Math.sin(t * 0.9 + i * 2.1) * 1.8)
      s.lookAt(0, 0, 0)
    })
  }, [globe, g])
}

export const attackerDevice = (): Device => {
  const { g, ring, halo } = base(0xff3358, 1.6)
  g.add(mesh(rbox(2.6, 0.12, 1.3, 0.05), metal(0x2a1a2e), 0, 0.46, 0.35))
  g.add(mesh(rbox(2.2, 0.08, 0.9, 0.04), plastic(0x15101c), 0, 0.53, 0.45))
  const hinge = new THREE.Group()
  hinge.position.set(0, 0.52, -0.25)
  hinge.rotation.x = -0.22
  hinge.add(mesh(rbox(2.0, 1.25, 0.07, 0.05), metal(0x2a1a2e), 0, 0.64, 0))
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 240
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  disp.position.set(0, 0.64, 0.045)
  hinge.add(disp)
  g.add(hinge)
  const cols = Array.from({ length: 32 }, () => ({ y: Math.random() * 240, v: 2 + Math.random() * 5 }))
  const glyph = 'アイウエオ01ABCDEF$#>_/\\'
  let last = 0
  const hood = mesh(new THREE.ConeGeometry(0.62, 1.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a1a26, side: THREE.DoubleSide, roughness: 0.95 }), 0, 1.95, -0.55)
  g.add(hood)
  g.add(mesh(new THREE.SphereGeometry(0.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2a1018, roughness: 0.95 }), 0, 1.55, -0.55))
  const eyes = [-0.14, 0.14].map((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), glow(0xff3358, 4))
    e.position.set(x, 1.62, -0.28)
    g.add(e)
    return e
  })
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.9, 0.5, 0.3), new THREE.Vector3(1.4, 0.2, 0.6), new THREE.Vector3(1.9, 0.12, 0.2)]), 20, 0.035, 8), glow(0xff3358, 1.2))
  g.add(cable)
  const a = aura(1.7)
  return finish(g, ring, halo, 0xff3358, a, (t, s) => {
    const k = Math.floor(t * 14)
    if (k !== last) {
      last = k
      const c = canvas.getContext('2d')!
      c.fillStyle = 'rgba(14,2,8,0.28)'
      c.fillRect(0, 0, 384, 240)
      c.font = '15px JetBrains Mono, monospace'
      cols.forEach((col, i) => {
        col.y = (col.y + col.v * (s.busy > 0.2 ? 2 : 1)) % 252
        c.fillStyle = '#ffd0da'
        c.fillText(glyph[Math.floor(Math.random() * glyph.length)], i * 12, col.y)
        c.fillStyle = s.busy > 0.2 ? '#ff4a72' : '#a02a48'
        c.fillText(glyph[Math.floor(Math.random() * glyph.length)], i * 12, col.y - 15)
      })
      tex.needsUpdate = true
    }
    eyes.forEach((e) => ((e.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(t * 5) * 1.5 + s.busy * 3))
  }, [g])
}

export const clientDevice = (): Device => {
  const { g, ring, halo } = base(0x35d49a, 1.5)
  g.add(mesh(rbox(2.8, 0.1, 1.3, 0.04), metal(0x2c3868), 0, 0.5, 0.1))
  g.add(mesh(rbox(0.5, 0.5, 0.3, 0.05), metal(0x1b2447), 0, 0.8, -0.35))
  g.add(mesh(new THREE.BoxGeometry(0.14, 0.7, 0.1), metal(0x1b2447), 0, 1.15, -0.4))
  g.add(mesh(rbox(1.95, 1.2, 0.09, 0.05), plastic(0x0b1020, { metalness: 0.7 }), 0, 1.75, -0.35))
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 240
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  disp.position.set(0, 1.75, -0.295)
  g.add(disp)
  g.add(mesh(rbox(1.3, 0.06, 0.42, 0.03), plastic(0x1a2244), 0, 0.58, 0.45))
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) g.add(mesh(new THREE.BoxGeometry(0.09, 0.02, 0.09), plastic(0x2f3a66), -0.52 + c * 0.115, 0.625, 0.33 + r * 0.11))
  g.add(mesh(rbox(0.17, 0.05, 0.26, 0.02), plastic(0x1a2244), 0.95, 0.58, 0.45))
  const cam = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), glow(0x35f0a8, 3))
  cam.position.set(0, 2.33, -0.29)
  g.add(cam)
  let last = -1
  const a = aura(1.6)
  return finish(g, ring, halo, 0x35d49a, a, (t, s) => {
    const k = Math.floor(t * 5)
    if (k === last) return
    last = k
    const c = canvas.getContext('2d')!
    const gr = c.createLinearGradient(0, 0, 384, 240)
    gr.addColorStop(0, s.hit ? '#3a0714' : '#0c3b34')
    gr.addColorStop(1, s.hit ? '#10020a' : '#0a1030')
    c.fillStyle = gr
    c.fillRect(0, 0, 384, 240)
    c.fillStyle = 'rgba(255,255,255,.1)'
    c.fillRect(0, 0, 384, 22)
    c.fillStyle = s.hit ? '#ff6a86' : '#35d49a'
    for (let i = 0; i < 6; i++) c.fillRect(24, 44 + i * 30, 60 + ((k * 17 + i * 41) % 220), 10)
    c.fillStyle = s.hit ? '#ff2d55' : '#4aa8ff'
    c.fillRect(300, 50, 60, 60)
    c.fillStyle = 'rgba(255,255,255,.14)'
    c.fillRect(0, (k * 11) % 240, 384, 3)
    tex.needsUpdate = true
  }, [g])
}

export const serverDevice = (accent: number, units = 5, kind: 'web' | 'db' = 'web'): Device => {
  const { g, ring, halo } = base(accent, 1.6)
  g.add(mesh(rbox(1.5, 2.7, 1.3, 0.05), metal(0x2a3a70), 0, 1.58, 0))
  for (const x of [-0.78, 0.78]) g.add(mesh(rbox(0.07, 2.76, 1.36, 0.02), metal(0x161f40, { metalness: 0.95 }), x, 1.58, 0))
  const leds: THREE.Mesh[] = []
  const unitH = 2.2 / units
  for (let i = 0; i < units; i++) {
    const y = 0.5 + i * unitH + unitH / 2
    g.add(mesh(rbox(1.34, unitH - 0.07, 0.07, 0.025), metal(0x0e1530, { metalness: 0.9 }), 0, y + 0.13, 0.66))
    for (let b = 0; b < 4; b++) {
      g.add(mesh(rbox(0.22, unitH - 0.22, 0.05, 0.015), plastic(0x060a18), -0.44 + b * 0.25, y + 0.13, 0.7))
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.03), glow(b % 2 ? accent : 0x35d49a, 2))
      l.position.set(-0.44 + b * 0.25, y + 0.13 + (unitH - 0.22) / 2 - 0.04, 0.73)
      g.add(l)
      leds.push(l)
    }
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.04, 0.04), glow(accent, 0.8), 0.46, y + 0.13, 0.7))
    g.add(mesh(rbox(0.05, unitH - 0.2, 0.05, 0.01), metal(0xbfc8e8), 0.62, y + 0.13, 0.72))
  }
  const fans: THREE.Mesh[] = []
  for (let k = 0; k < 2; k++) {
    const fan = new THREE.Group()
    fan.position.set(-0.35 + k * 0.7, 2.93, 0)
    fan.add(mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), metal(0x161f40), 0, 0, 0).rotateX(Math.PI / 2))
    const rotor = new THREE.Group()
    for (let b = 0; b < 5; b++) {
      const blade = mesh(new THREE.BoxGeometry(0.22, 0.01, 0.08), plastic(0x0a0f24), 0.12, 0, 0)
      const holder = new THREE.Group()
      holder.rotation.y = (b / 5) * Math.PI * 2
      holder.add(blade)
      rotor.add(holder)
    }
    fan.add(rotor)
    g.add(fan)
    fans.push(rotor as unknown as THREE.Mesh)
  }
  for (let i = 0; i < 3; i++) {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3 + i * 0.3, 0.5, -0.6), new THREE.Vector3(-0.5 + i * 0.5, 0.2, -1.4), new THREE.Vector3(-0.2 + i * 0.4, 0.1, -2.0)])
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 16, 0.04, 8), plastic([accent, 0x35d49a, 0xffb020][i])))
  }
  let discs: THREE.Group | null = null
  if (kind === 'db') {
    discs = new THREE.Group()
    discs.position.set(0, 3.55, 0)
    for (let i = 0; i < 4; i++) {
      const d = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 40), metal(accent, { metalness: 1, roughness: 0.18 }), 0, i * 0.17, 0)
      discs.add(d)
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 40), glow(accent, 2))
      rim.rotation.x = Math.PI / 2
      rim.position.y = i * 0.17 + 0.03
      discs.add(rim)
    }
    g.add(discs)
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xaecbff, transparent: true, opacity: 0.18, roughness: 0.05, transmission: 0.9, thickness: 0.3, side: THREE.DoubleSide, depthWrite: false }))
    glass.position.set(0, 3.8, 0)
    g.add(glass)
  }
  const a = aura(2)
  a.position.y = 1.8
  return finish(g, ring, halo, accent, a, (t, s) => {
    leds.forEach((l, i) => {
      const on = Math.sin(t * (3 + (i % 5)) + i * 1.7) > 0.1 - s.busy * 0.9
      const m = l.material as THREE.MeshStandardMaterial
      m.emissive.set(s.hit ? 0xff2d55 : i % 2 ? accent : 0x35d49a)
      m.emissiveIntensity = on ? 2.6 : 0.15
    })
    fans.forEach((f) => (f.rotation.y = t * (6 + s.busy * 14)))
    if (discs) discs.rotation.y = t * (0.8 + s.busy * 3)
  }, [g])
}

const hexTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.strokeStyle = 'rgba(255,170,90,.95)'
  g.lineWidth = 2.2
  const r = 18
  for (let row = -1; row < 12; row++)
    for (let col = -1; col < 10; col++) {
      const x = col * r * 1.75 + (row % 2 ? r * 0.875 : 0)
      const y = row * r * 1.52
      g.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6
        const px = x + Math.cos(a) * r
        const py = y + Math.sin(a) * r
        if (k) g.lineTo(px, py)
        else g.moveTo(px, py)
      }
      g.closePath()
      g.stroke()
    }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export const firewallDevice = (): Device => {
  const { g, ring, halo } = base(0xff8a2b, 1.8)
  const bricks: THREE.Mesh[] = []
  const bm = new THREE.MeshStandardMaterial({ color: 0x8a3a1c, roughness: 0.75, metalness: 0.15, emissive: 0x401000, emissiveIntensity: 0.2 })
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 4; c++) {
      const w = 0.62
      const b = mesh(rbox(w - 0.05, 0.36, 0.55, 0.05), bm.clone(), -1.12 + c * w + (r % 2 ? w / 2 : 0) + 0.02, 0.5 + r * 0.4, 0)
      g.add(b)
      bricks.push(b)
    }
  g.add(mesh(rbox(2.9, 0.12, 0.7, 0.04), metal(0x2a3a70), 0, 2.95, 0))
  const ht = hexTexture()
  const shield = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.5),
    new THREE.MeshBasicMaterial({ map: ht, color: 0xffa347, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  shield.position.set(0, 1.7, 0.45)
  g.add(shield)
  const shield2 = shield.clone()
  shield2.position.z = -0.45
  g.add(shield2)
  const flames: THREE.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.55, 10), new THREE.MeshBasicMaterial({ color: 0xffa347, transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }))
    f.position.set(-1.2 + i * 0.34, 3.2, 0)
    g.add(f)
    flames.push(f)
  }
  const a = aura(2)
  return finish(g, ring, halo, 0xff8a2b, a, (t, s) => {
    flames.forEach((f, i) => {
      const k = 0.7 + Math.abs(Math.sin(t * 6 + i * 1.3)) * (0.7 + s.busy * 1.2)
      f.scale.set(1, k, 1)
      f.position.y = 3.15 + k * 0.25
      ;(f.material as THREE.MeshBasicMaterial).color.set(s.hit ? 0xff2d55 : i % 2 ? 0xff8a2b : 0xffc15c)
    })
    ht.offset.y = -t * 0.08
    ;(shield.material as THREE.MeshBasicMaterial).opacity = 0.22 + s.busy * 0.4 + Math.sin(t * 2) * 0.04
    ;(shield2.material as THREE.MeshBasicMaterial).opacity = 0.22 + s.busy * 0.4 + Math.sin(t * 2 + 1) * 0.04
    bricks.forEach((b, i) => ((b.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + s.busy * 0.9 + (Math.sin(t * 3 + i) + 1) * 0.08))
  }, [g])
}

export const idsDevice = (): Device => {
  const { g, ring, halo } = base(0x8b7bff, 1.6)
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.46, 1.3, 24), metal(0x34437e), 0, 0.85, 0))
  g.add(mesh(rbox(0.9, 0.35, 0.9, 0.08), metal(0x232f5c), 0, 1.65, 0))
  const head = new THREE.Group()
  head.position.y = 2.2
  const dish = mesh(new THREE.SphereGeometry(1.0, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2.3), metal(0xdbe2ff, { side: THREE.DoubleSide, metalness: 1, roughness: 0.15 }))
  dish.rotation.x = -Math.PI / 2.4
  head.add(dish)
  for (let i = 0; i < 3; i++) {
    const strut = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), metal(0xdbe2ff), Math.cos((i / 3) * Math.PI * 2) * 0.25, 0, 0.55 + Math.sin((i / 3) * Math.PI * 2) * 0.25)
    strut.rotation.x = Math.PI / 2
    head.add(strut)
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), glow(0x8b7bff, 4))
  tip.position.set(0, 0, 1.0)
  head.add(tip)
  g.add(head)
  const sweep = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 64, 0, Math.PI / 5),
    new THREE.MeshBasicMaterial({ color: 0x8b7bff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  sweep.rotation.x = -Math.PI / 2
  sweep.position.y = 0.26
  g.add(sweep)
  const rings = [1.3, 2.3, 3.3].map((r) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.012, r + 0.012, 96), new THREE.MeshBasicMaterial({ color: 0x8b7bff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }))
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.24
    g.add(m)
    return m
  })
  const holo = new THREE.Mesh(new THREE.TorusKnotGeometry(0.3, 0.06, 80, 10), new THREE.MeshBasicMaterial({ color: 0xb6abff, wireframe: true, transparent: true, opacity: 0.7, toneMapped: false }))
  holo.position.y = 3.3
  g.add(holo)
  const a = aura(1.7)
  return finish(g, ring, halo, 0x8b7bff, a, (t, s) => {
    head.rotation.y = t * 1.2
    sweep.rotation.z = -t * 1.6
    holo.rotation.set(t * 0.8, t * 1.1, 0)
    ;(tip.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(t * 9) * 2 + s.busy * 4
    rings.forEach((r, i) => ((r.material as THREE.MeshBasicMaterial).opacity = 0.1 + (Math.sin(t * 2 - i) + 1) * 0.06 + (s.alert ? 0.2 : 0)))
    ;(holo.material as THREE.MeshBasicMaterial).color.set(s.alert ? 0xffb020 : 0xb6abff)
  }, [g])
}

export const switchDevice = (): Device => {
  const { g, ring, halo } = base(0x35c9e8, 1.4)
  g.add(mesh(rbox(2.3, 0.55, 1.1, 0.07), metal(0x1d3a66), 0, 0.55, 0))
  g.add(mesh(rbox(2.0, 0.12, 0.9, 0.03), plastic(0x0b1226), 0, 0.88, 0))
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    const x = -0.86 + i * 0.245
    g.add(mesh(rbox(0.17, 0.16, 0.06, 0.02), plastic(0x040712), x, 0.5, 0.56))
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.04, 0.03), metal(0xd0b060), x, 0.45, 0.58))
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.03), glow(0x35d49a, 2))
    l.position.set(x - 0.04, 0.62, 0.58)
    g.add(l)
    leds.push(l)
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.03), glow(0xffb020, 2))
    l2.position.set(x + 0.04, 0.62, 0.58)
    g.add(l2)
    leds.push(l2)
    if (i % 3 === 0) {
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.45, 0.6), new THREE.Vector3(x + 0.1, 0.25, 1.0), new THREE.Vector3(x + 0.3, 0.1, 1.5)])
      g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.03, 8), plastic([0x35c9e8, 0x35d49a, 0xffb020][(i / 3) | 0])))
    }
  }
  for (const x of [-1.05, 1.05]) {
    const ant = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.8, 8), plastic(0x0b1226), x, 1.3, -0.3)
    g.add(ant)
  }
  const a = aura(1.4)
  a.position.y = 0.8
  return finish(g, ring, halo, 0x35c9e8, a, (t, s) => {
    leds.forEach((l, i) => {
      const m = l.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = Math.sin(t * (4 + i * 0.7) + i) > -0.2 + (1 - s.busy) * 0.5 ? 2.5 : 0.15
    })
  }, [g])
}
