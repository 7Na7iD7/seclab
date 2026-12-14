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

