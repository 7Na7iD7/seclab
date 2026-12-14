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

