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
