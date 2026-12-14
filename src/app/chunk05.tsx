const chatScreen = (g: CanvasRenderingContext2D, t: number, w: number, h: number) => {
  g.fillStyle = '#0d1220'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#151c30'
  g.fillRect(0, 0, w, 54)
  g.fillStyle = '#5ee1ff'
  g.beginPath()
  g.arc(36, 27, 14, 0, 7)
  g.fill()
  g.fillStyle = '#e8eefc'
  g.font = '600 22px sans-serif'
  g.fillText('Bob', 62, 34)
  g.fillStyle = '#3ddc97'
  g.font = '15px sans-serif'
  g.fillText('end-to-end encrypted', 410, 32)
  const bub = (x: number, y: number, bw: number, c: string) => {
    g.fillStyle = c
    g.beginPath()
    g.roundRect(x, y, bw, 46, 14)
    g.fill()
  }
  bub(40, 80, 280, '#1b2540')
  bub(300, 144, 300, '#2a5bd7')
  bub(40, 208, 220, '#1b2540')
  bub(340, 272, 260, '#2a5bd7')
  const n = Math.floor(t * 2) % 4
  g.fillStyle = '#9fb3ff'
  for (let i = 0; i < 3; i++) {
    g.globalAlpha = i < n ? 1 : 0.25
    g.beginPath()
    g.arc(64 + i * 18, 352, 5, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

const termScreen = (color: string, title: string) => (g: CanvasRenderingContext2D, t: number, w: number, h: number) => {
  g.fillStyle = '#07090d'
  g.fillRect(0, 0, w, h)
  g.fillStyle = color
  g.font = '600 18px monospace'
  g.fillText(title, 20, 34)
  g.font = '16px monospace'
  const off = Math.floor(t * 4)
  for (let i = 0; i < 14; i++) {
    g.globalAlpha = 0.35 + ((i + off) % 5) * 0.13
    g.fillText(`> ${hex(4)} ${hex(8)} ${hex(8)} ${(i + off) % 3 ? 'ok' : '..'}`, 20, 72 + i * 22)
  }
  g.globalAlpha = 1
  g.fillRect(20, h - 34, 10, 18)
}

const rack = () => {
  const g = new THREE.Group()
  const body = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.42, metalness: 0.8 })
  add(g, rbox(1.6, 3.5, 1.35, 0.06), body, 0, 1.85, 0)
  for (const x of [-0.7, 0.7])
    for (const z of [-0.55, 0.55]) add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12), metalMat(0x30343e), x, 0.05, z)
  const { c, g: ctx, t } = canvasTex(320, 700)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 3.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
  front.position.set(0, 1.85, 0.69)
  g.add(front)
  let last = -1
  const tick = (time: number) => {
    const k = Math.floor(time * 5)
    if (k === last) return
    last = k
    ctx.fillStyle = '#0b0c10'
    ctx.fillRect(0, 0, c.width, c.height)
    for (let u = 0; u < 12; u++) {
      const y = 14 + u * 56
      ctx.fillStyle = '#1a1d25'
      ctx.beginPath()
      ctx.roundRect(12, y, c.width - 24, 48, 5)
      ctx.fill()
      ctx.fillStyle = '#0a0b0f'
      for (let v = 0; v < 18; v++) ctx.fillRect(100 + v * 10, y + 10, 5, 28)
      for (let l = 0; l < 3; l++) {
        const on = (Math.sin(k * 1.7 + u * 3.1 + l * 5.3) + 1) / 2 > 0.45
        ctx.fillStyle = on ? (l === 2 ? '#ffb84d' : '#3ddc97') : '#1f3a2c'
        ctx.beginPath()
        ctx.arc(34 + l * 20, y + 24, 5, 0, 7)
        ctx.fill()
      }
    }
    t.needsUpdate = true
  }
  return { g, tick }
}

const radialAlpha = () => {
  const { g, t } = canvasTex(512, 512)
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 256)
  gr.addColorStop(0, '#fff')
  gr.addColorStop(0.62, '#fff')
  gr.addColorStop(1, '#000')
  g.fillStyle = gr
  g.fillRect(0, 0, 512, 512)
  t.colorSpace = THREE.NoColorSpace
  return t
}

export default function HeroNet() {
  const ref = useRef<HTMLCanvasElement>(null)
  const tags = useRef<Record<string, HTMLSpanElement | null>>({})
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = dark ? 1.05 : 1.15
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const scene = new THREE.Scene()
    const pm = new THREE.PMREMGenerator(renderer)
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = dark ? 0.55 : 0.8
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200)
    camera.position.set(0, 9.5, 24)

    scene.add(new THREE.HemisphereLight(dark ? 0x8fa6d8 : 0xffffff, dark ? 0x0b0d14 : 0xaab0c0, dark ? 0.45 : 0.8))
    const key = new THREE.DirectionalLight(dark ? 0xfff1e0 : 0xffffff, dark ? 2.4 : 2.2)
    key.position.set(-9, 16, 10)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -16
    key.shadow.camera.right = 16
    key.shadow.camera.top = 12
    key.shadow.camera.bottom = -12
    key.shadow.camera.far = 50
    key.shadow.bias = -0.0004
    key.shadow.radius = 5
    scene.add(key)
    const rim = new THREE.DirectionalLight(dark ? 0x6ea0ff : 0xdde6ff, dark ? 1.3 : 0.6)
    rim.position.set(10, 8, -12)
    scene.add(rim)

    const rig = new THREE.Group()
    scene.add(rig)

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 96),
      new THREE.MeshStandardMaterial({ color: dark ? 0x12141b : 0xdfe3ec, roughness: 0.62, metalness: 0.25, alphaMap: radialAlpha(), transparent: true })
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    rig.add(floor)

    const kb = keyboardTex()

    const dA = desk(dark)
    dA.position.set(-4.3, 0, -0.6)
    dA.rotation.y = 0.32
    rig.add(dA)
    const lA = laptop(chatScreen, kb)
    lA.g.position.set(0, 1.36, 0.1)
    dA.add(lA.g)

    const dM = desk(dark)
    dM.position.set(-1.0, 0, -4.8)
    dM.rotation.y = 0.18
    rig.add(dM)
    const lM = laptop(termScreen('#ff5d73', 'mitm@lab:~$ intercept'), kb)
    lM.g.position.set(0, 1.36, 0.1)
    dM.add(lM.g)

    const dT = desk(dark)
    dT.position.set(2.7, 0, -4.6)
    dT.rotation.y = -0.22
    rig.add(dT)
    const lT = laptop(termScreen('#8b7cff', 'sqlmap -u portal'), kb)
    lT.g.position.set(0, 1.36, 0.1)
    dT.add(lT.g)

