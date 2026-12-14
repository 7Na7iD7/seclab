  g.add(crate)
  const lock = padlock()
  lock.position.set(0, 0.1, 0.52)
  g.add(lock)
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 2), glass(hi, 0x8ec1ff))
  const shellWire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.03, 1), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }))
  shell.add(shellWire)
  g.add(shell)
  const sealMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.4, metalness: 0.2, emissive: 0xffc247, emissiveIntensity: 0.6 })
  const seal = new THREE.Group()
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24), sealMat)
  disc.rotation.x = Math.PI / 2
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 28), sealMat)
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.02), new THREE.MeshStandardMaterial({ color: 0xb02a1d, roughness: 0.6 }))
  tail.position.set(0.12, -0.28, -0.03)
  seal.add(disc, rim, tail)
  seal.position.set(0.48, 0.18, 0.2)
  seal.rotation.y = Math.PI / 2
  g.add(seal)
  const sigRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.035, 10, 72), emi(0xb06bff, 2.8))
  sigRing.rotation.set(Math.PI / 3, 0, Math.PI / 5)
  g.add(sigRing)
  const text = makeLabel('', '#ffffff', 0.5)
  text.position.y = 1.5
  g.add(text)
  return { g, crate, ledMat, lock, shell, seal, sealMat, sigRing, text, last: '' }
}

export default function Scene3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const hi = stage.quality === 'high'
    const spark = glowSprite('rgba(255,255,255,1)')
    const dev = (d: ReturnType<typeof clientDevice>, name: string, p: THREE.Vector3, rot: number, c = '#e8eefc') => {
      d.group.position.copy(p)
      d.group.rotation.y = rot
      const l = makeLabel(name, c)
      l.position.set(0, 4.4, 0)
      d.group.add(l)
      scene.add(d.group)
      return d
    }
    const alice = dev(clientDevice(), 'علی (فرستنده)', A, Math.PI / 2)
    const bob = dev(serverDevice(0x3d8bff, 5, 'web'), 'بابک (گیرنده)', B, -Math.PI / 2)
    const mal = dev(attackerDevice(), 'مهاجم (میانی)', M, 0, '#ff8aa0')

    const channel = new THREE.Mesh(new RoundedBoxGeometry(24, 0.2, 1.3, 3, 0.07), metal(0x1d2a55, { roughness: 0.45 }))
    channel.position.set(0, 0.08, 0)
    channel.receiveShadow = true
    scene.add(channel)
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 24, 12), emi(0x4aa8ff, 0.8))
    core.rotation.z = Math.PI / 2
    core.position.y = 0.34
    scene.add(core)
    const tubeGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 24, 24, 1, true), glass(false, 0xbcd4ff))
    tubeGlass.rotation.z = Math.PI / 2
    tubeGlass.position.y = 0.34
    scene.add(tubeGlass)
    for (const x of [-7, -3.5, 3.5, 7]) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), metal(0x9fb0e0, { roughness: 0.25 }))
      clamp.rotation.y = Math.PI / 2
      clamp.position.set(x, 0.34, 0)
      scene.add(clamp)
    }
    const PULSES = 16
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, toneMapped: false }), PULSES)
    pulses.frustumCulled = false
    scene.add(pulses)
    const pd = new THREE.Object3D()

    const e1 = envelope(hi)
    const e2 = envelope(hi)
    scene.add(e1.g, e2.g)
    e1.g.visible = e2.g.visible = false

    const keys = [0, 1, 2].map(() => {
      const k = keyModel()
      k.g.visible = false
      scene.add(k.g)
      return k
    })
    const secretGeo = new THREE.SphereGeometry(0.38, 24, 18)
    const orbitGeo = new THREE.SphereGeometry(0.06, 8, 6)
    const secret = (p: THREE.Vector3) => {
      const g = new THREE.Group()
      const s = new THREE.Mesh(secretGeo, additive(0x35d49a, 0))
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 40), additive(0x35d49a, 0))
      const sat = [0, 1, 2].map(() => new THREE.Mesh(orbitGeo, additive(0x35d49a, 0)))
      g.add(s, ring, ...sat)
      g.position.set(p.x, 4.0, 0)
      scene.add(g)
      return { g, s, ring, sat }
    }
    const sharedA = secret(A)
    const sharedB = secret(B)

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 28, 1, true), additive(0xff3d6b, 0))
    beam.position.set(0, 4.8, 0)
    beam.rotation.x = Math.PI
    scene.add(beam)
    const scan = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), additive(0xff3d6b, 0))
    scan.rotation.x = -Math.PI / 2
    scan.position.set(0, 0.3, 0)
    scene.add(scan)
    const tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0xff3d6b, dashSize: 0.2, gapSize: 0.12, transparent: true, opacity: 0.9, toneMapped: false }))
    tether.frustumCulled = false
    tether.visible = false
    scene.add(tether)

    const SP = 16
    const sparks = Array.from({ length: SP }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: i % 2 ? 0xffb020 : 0xff3d6b, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      s.scale.setScalar(0.5)
      s.visible = false
      scene.add(s)
      const a = (i / SP) * Math.PI * 2
      return { s, v: new THREE.Vector3(Math.cos(a) * (1.2 + (i % 3) * 0.5), 1.4 + (i % 4) * 0.5, Math.sin(a) * (1.0 + (i % 2) * 0.6)) }
    })

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 48), additive(0x35f0a8, 0))
    ring.rotation.x = -Math.PI / 2
    ring.position.set(B.x, 0.3, 0)
    scene.add(ring)

    const shield = new THREE.Mesh(shieldGeo(), new THREE.MeshStandardMaterial({ color: 0x0a2018, emissive: 0x35f0a8, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.25, toneMapped: false }))
    shield.position.set(B.x, 7.9, 0)
    shield.visible = false
    scene.add(shield)
    const mark = makeLabel('✓', '#ffffff', 1.1)
    mark.position.set(B.x, 7.9, 0.4)
    mark.visible = false
    scene.add(mark)

    const cap = makeLabel('', '#ffffff', 1.1)
    cap.position.set(0, 7, 0)
    scene.add(cap)
    const verdict = makeLabel('', '#35f0a8', 1)
    verdict.position.set(B.x, 5.9, 0)
    scene.add(verdict)

    let seen = -1
    let burstKey = -1
    let t0 = 0
    let lastView = ''
    const lerp = (a: THREE.Vector3, b: THREE.Vector3, f: number, arc: number) => {
      const p = a.clone().lerp(b, f)
      p.y = 1.8 + Math.sin(Math.PI * f) * arc
      return p
    }
    const dress = (e: ReturnType<typeof envelope>, c: Cfg, t: number, bad: boolean) => {
      const enc = c.enc !== 'none'
      e.shell.visible = enc
      e.shell.rotation.y = t * 0.8
      e.lock.visible = enc
      e.seal.visible = c.auth === 'hash' || c.auth === 'hmac' || c.enc === 'gcm'
      e.seal.position.y = 0.18 + Math.sin(t * 2) * 0.02
      e.sealMat.color.set(c.auth === 'hash' ? 0x7d8398 : 0xc0392b)
      e.sealMat.emissive.set(c.auth === 'hash' ? 0x9aa3b8 : 0xffc247)
      e.sigRing.visible = c.auth === 'sign'
      e.sigRing.rotation.y = t * 1.1
      e.crate.rotation.y = t * 0.5
      e.ledMat.color.set(bad ? 0xff3d6b : 0x35d49a)
      const txt = bad ? 'مبلغ عوض شد' : enc ? 'x7#Qe▒▒k9' : 'متن آشکار'
      if (txt !== e.last) {
        e.last = txt
        e.text.setText(txt, bad ? '#ff6a86' : enc ? '#8aa0d6' : '#ffd2a8')
      }
    }

    const off = stage.onFrame((t) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(0.8)
        stage.controls.update()
      }
      if (p.run.key !== seen) {
        seen = p.run.key
        t0 = t
      }
      for (let i = 0; i < PULSES; i++) {
        const f = (t * 0.12 + i / PULSES) % 1
        pd.position.set(-12 + f * 24, 0.34, Math.sin(t * 3 + i) * 0.08)
        pd.scale.setScalar(0.8 + Math.sin(t * 5 + i) * 0.2)
        pd.updateMatrix()
        pulses.setMatrixAt(i, pd.matrix)
      }
      pulses.instanceMatrix.needsUpdate = true

