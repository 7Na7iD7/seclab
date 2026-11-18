import * as THREE from 'three'

export type DeviceState = { hit: boolean; sel: boolean; busy: number; alert: boolean }
export type Device = { group: THREE.Group; update: (t: number, s: DeviceState) => void; pick: THREE.Object3D[] }

const std = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.5, ...o })
const glow = (color: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: i, toneMapped: false })

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = true
  o.receiveShadow = true
  return o
}

const base = (color: number, r = 1.5) => {
  const g = new THREE.Group()
  const plate = mesh(new THREE.CylinderGeometry(r, r * 1.08, 0.18, 48), std(0x131b36, { metalness: 0.7, roughness: 0.3 }))
  plate.position.y = 0.09
  g.add(plate)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.045, 12, 64), glow(color, 2.4))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.19
  g.add(ring)
  return { g, ring }
}

const aura = (r: number) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  m.position.y = 1.4
  return m
}

const finish = (group: THREE.Group, ring: THREE.Mesh, accent: number, hitAura: THREE.Mesh, extra: (t: number, s: DeviceState) => void, pick: THREE.Object3D[]): Device => {
  group.add(hitAura)
  const ringMat = ring.material as THREE.MeshStandardMaterial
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
      auraMat.opacity = s.hit ? 0.1 + (Math.sin(t * 6) + 1) * 0.06 : 0
      hitAura.scale.setScalar(1 + (s.hit ? Math.sin(t * 4) * 0.06 : 0))
      group.position.y = s.sel ? 0.12 + Math.sin(t * 3) * 0.04 : 0
      extra(t, s)
    }
  }
}

export const internetDevice = (): Device => {
  const { g, ring } = base(0x4aa8ff, 1.7)
  const globe = new THREE.Group()
  globe.position.y = 2
  globe.add(mesh(new THREE.SphereGeometry(1.05, 40, 28), std(0x153a8a, { metalness: 0.2, roughness: 0.35, transparent: true, opacity: 0.85 })))
  const wire = new THREE.Mesh(new THREE.SphereGeometry(1.1, 22, 14), new THREE.MeshBasicMaterial({ color: 0x5fb6ff, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false }))
  globe.add(wire)
  for (let i = 0; i < 3; i++) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.55 + i * 0.18, 0.015, 8, 80), glow(0x4aa8ff, 1.6))
    orbit.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0)
    globe.add(orbit)
  }
  const sats = [0, 1, 2].map((i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glow(0xbfe0ff, 3))
    globe.add(s)
    return { s, i }
  })
  g.add(globe)
  const a = aura(1.8)
  a.position.y = 2
  return finish(g, ring, 0x4aa8ff, a, (t) => {
    globe.rotation.y = t * 0.25
    sats.forEach(({ s, i }) => s.position.set(Math.cos(t * 0.9 + i * 2.1) * 1.7, Math.sin(t * 0.7 + i) * 0.6, Math.sin(t * 0.9 + i * 2.1) * 1.7))
  }, [globe, g])
}

export const attackerDevice = (): Device => {
  const { g, ring } = base(0xff3358, 1.5)
  const body = mesh(new THREE.BoxGeometry(1.7, 0.1, 1.15), std(0x5a2a44, { metalness: 0.6, roughness: 0.3 }), 0, 0.27, 0.2)
  g.add(body)
  const hinge = new THREE.Group()
  hinge.position.set(0, 0.32, -0.38)
  hinge.rotation.x = -0.28
  const screen = mesh(new THREE.BoxGeometry(1.7, 1.1, 0.06), std(0x0a0a12), 0, 0.55, 0)
  hinge.add(screen)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 160
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  disp.position.set(0, 0.55, 0.04)
  hinge.add(disp)
  g.add(hinge)
  const lines: string[] = []
  const glyph = '01ABCDEF$#>_'
  let lastRow = 0
  const hood = mesh(new THREE.ConeGeometry(0.5, 0.9, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a2a3c, side: THREE.DoubleSide, roughness: 0.9, metalness: 0.1 }), 0, 1.9, 0.55)
  g.add(hood)
  const eyes = [-0.12, 0.12].map((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glow(0xff3358, 4))
    e.position.set(x, 1.65, 0.78)
    g.add(e)
    return e
  })
  const a = aura(1.6)
  return finish(g, ring, 0xff3358, a, (t, s) => {
    const row = Math.floor(t * 8)
    if (row !== lastRow) {
      lastRow = row
      let l = ''
      for (let i = 0; i < 26; i++) l += glyph[Math.floor(Math.random() * glyph.length)]
      lines.push(l)
      if (lines.length > 9) lines.shift()
      const c = canvas.getContext('2d')!
      c.fillStyle = '#12020a'
      c.fillRect(0, 0, 256, 160)
      c.font = '14px JetBrains Mono, monospace'
      c.fillStyle = s.busy > 0.2 ? '#ff6a86' : '#aa3350'
      lines.forEach((ln, i) => c.fillText(ln, 8, 20 + i * 16))
      tex.needsUpdate = true
    }
    eyes.forEach((e) => ((e.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(t * 5) * 1.5 + s.busy * 3))
  }, [g])
}

export const clientDevice = (): Device => {
  const { g, ring } = base(0x35d49a, 1.4)
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 24), std(0x222c4a), 0, 0.3, 0))
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), std(0x222c4a), 0, 0.66, 0))
  g.add(mesh(new THREE.BoxGeometry(1.7, 1.05, 0.08), std(0x0b1020, { metalness: 0.9, roughness: 0.2 }), 0, 1.45, 0))
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 160
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.93), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  disp.position.set(0, 1.45, 0.045)
  g.add(disp)
  let last = -1
  const a = aura(1.5)
  return finish(g, ring, 0x35d49a, a, (t, s) => {
    const k = Math.floor(t * 4)
    if (k === last) return
    last = k
    const c = canvas.getContext('2d')!
    const gr = c.createLinearGradient(0, 0, 256, 160)
    gr.addColorStop(0, s.hit ? '#3a0714' : '#0c3b34')
    gr.addColorStop(1, s.hit ? '#10020a' : '#0a1030')
    c.fillStyle = gr
    c.fillRect(0, 0, 256, 160)
    c.fillStyle = s.hit ? '#ff6a86' : '#35d49a'
    for (let i = 0; i < 5; i++) c.fillRect(18, 22 + i * 24, 40 + ((k * 13 + i * 37) % 150), 8)
    c.fillStyle = 'rgba(255,255,255,.18)'
    c.fillRect(0, (k * 9) % 160, 256, 3)
    tex.needsUpdate = true
  }, [g])
}

export const serverDevice = (accent: number, units = 5, kind: 'web' | 'db' = 'web'): Device => {
  const { g, ring } = base(accent, 1.45)
  const rack = mesh(new THREE.BoxGeometry(1.4, 2.5, 1.2), std(0x2a3a70, { metalness: 0.6, roughness: 0.35 }), 0, 1.44, 0)
  g.add(rack)
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < units; i++) {
    const y = 0.5 + i * (2.1 / units) + 0.25
    g.add(mesh(new THREE.BoxGeometry(1.28, 2.1 / units - 0.08, 0.06), std(0x0c1228, { metalness: 0.9, roughness: 0.2 }), 0, y + 0.18, 0.62))
    for (let j = 0; j < 4; j++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), glow(j % 2 ? accent : 0x35d49a, 2))
      l.position.set(-0.45 + j * 0.15, y + 0.18, 0.67)
      g.add(l)
      leds.push(l)
    }
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.04), glow(accent, 0.7))
    vent.position.set(0.3, y + 0.18, 0.67)
    g.add(vent)
  }
  if (kind === 'db') {
    const cyl = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 28), std(accent, { metalness: 0.9, roughness: 0.2 }), 0, 3.0, 0)
    g.add(cyl)
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 28), std(accent, { metalness: 0.9, roughness: 0.2 }), 0, 3.2, 0))
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 28), std(accent, { metalness: 0.9, roughness: 0.2 }), 0, 3.4, 0))
  }
  const a = aura(1.9)
  a.position.y = 1.6
  return finish(g, ring, accent, a, (t, s) => {
    leds.forEach((l, i) => {
      const on = Math.sin(t * (3 + (i % 5)) + i * 1.7) > 0.1 - s.busy * 0.9
      const m = l.material as THREE.MeshStandardMaterial
      m.emissive.set(s.hit ? 0xff2d55 : i % 2 ? accent : 0x35d49a)
      m.emissiveIntensity = on ? 2.6 : 0.15
    })
  }, [g])
}

export const firewallDevice = (): Device => {
  const { g, ring } = base(0xff8a2b, 1.7)
  const bricks: THREE.Mesh[] = []
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 4; c++) {
      const w = 0.62
      const b = mesh(new THREE.BoxGeometry(w - 0.04, 0.38, 0.5), std(0x6b2a14, { metalness: 0.4, roughness: 0.6 }), -1.1 + c * w + (r % 2 ? w / 2 : 0), 0.45 + r * 0.42, 0)
      g.add(b)
      bricks.push(b)
    }
  const shield = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.35),
    new THREE.MeshBasicMaterial({ color: 0xff8a2b, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  shield.position.y = 1.6
  g.add(shield)
  const flames: THREE.Mesh[] = []
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xffa347, transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }))
    f.position.set(-1.15 + i * 0.38, 2.75, 0)
    g.add(f)
    flames.push(f)
  }
  const a = aura(1.9)
  return finish(g, ring, 0xff8a2b, a, (t, s) => {
    flames.forEach((f, i) => {
      const k = 0.7 + Math.abs(Math.sin(t * 6 + i * 1.3)) * (0.7 + s.busy * 1.2)
      f.scale.set(1, k, 1)
      f.position.y = 2.55 + k * 0.25
      ;(f.material as THREE.MeshBasicMaterial).color.set(s.hit ? 0xff2d55 : i % 2 ? 0xff8a2b : 0xffc15c)
    })
    ;(shield.material as THREE.MeshBasicMaterial).opacity = 0.07 + s.busy * 0.16 + Math.sin(t * 2) * 0.015
    bricks.forEach((b, i) => ((b.material as THREE.MeshStandardMaterial).emissive.set(0xff5a1a).multiplyScalar(0.05 + s.busy * 0.12 + (Math.sin(t * 3 + i) + 1) * 0.02)))
  }, [g])
}

export const idsDevice = (): Device => {
  const { g, ring } = base(0x8b7bff, 1.5)
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.3, 20), std(0x34437e, { metalness: 0.6 }), 0, 0.8, 0))
  const head = new THREE.Group()
  head.position.y = 1.7
  const dish = mesh(new THREE.SphereGeometry(0.95, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: 0xcfd6ff, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }))
  dish.rotation.x = -Math.PI / 2.4
  head.add(dish)
  head.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), std(0xcfd6ff), 0, 0, 0.45).rotateX(Math.PI / 2))
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), glow(0x8b7bff, 4))
  tip.position.set(0, 0, 0.92)
  head.add(tip)
  g.add(head)
  const sweep = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 48, 0, Math.PI / 5),
    new THREE.MeshBasicMaterial({ color: 0x8b7bff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  sweep.rotation.x = -Math.PI / 2
  sweep.position.y = 0.25
  g.add(sweep)
  const rings = [1.2, 2.2, 3.2].map((r) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.012, r + 0.012, 64), new THREE.MeshBasicMaterial({ color: 0x8b7bff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }))
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.22
    g.add(m)
    return m
  })
  const a = aura(1.6)
  return finish(g, ring, 0x8b7bff, a, (t, s) => {
    head.rotation.y = t * 1.2
    sweep.rotation.z = -t * 1.6
    ;(tip.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(t * 9) * 2 + s.busy * 4
    rings.forEach((r, i) => ((r.material as THREE.MeshBasicMaterial).opacity = 0.1 + (Math.sin(t * 2 - i) + 1) * 0.06 + (s.alert ? 0.15 : 0)))
  }, [g])
}

export const switchDevice = (): Device => {
  const { g, ring } = base(0x35c9e8, 1.3)
  g.add(mesh(new THREE.BoxGeometry(2, 0.5, 1), std(0x16284a, { metalness: 0.8, roughness: 0.25 }), 0, 0.5, 0))
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.14, 0.05), std(0x050912), -0.82 + i * 0.235, 0.5, 0.52))
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.03), glow(0x35d49a, 2))
    l.position.set(-0.82 + i * 0.235, 0.62, 0.54)
    g.add(l)
    leds.push(l)
  }
  const a = aura(1.3)
  a.position.y = 0.8
  return finish(g, ring, 0x35c9e8, a, (t, s) => {
    leds.forEach((l, i) => {
      const m = l.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = Math.sin(t * (4 + i) + i) > -0.2 + (1 - s.busy) * 0.5 ? 2.5 : 0.2
    })
  }, [g])
}
