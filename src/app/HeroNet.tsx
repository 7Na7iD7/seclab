import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { glowSprite } from '@/workbench/three/materials'

type Role = { id: string; name: string; role: string; color: string }

const ROLES: Role[] = [
  { id: 'alice', name: 'Alice', role: 'فرستنده', color: '#5ee1ff' },
  { id: 'bob', name: 'Bob', role: 'گیرنده', color: '#3ddc97' },
  { id: 'eve', name: 'Eve', role: 'شنودگر', color: '#ffb84d' },
  { id: 'mallory', name: 'Mallory', role: 'مهاجم فعال', color: '#ff5d73' },
  { id: 'trudy', name: 'Trudy', role: 'نفوذی', color: '#8b7cff' }
]

const canvasTex = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { c, g: c.getContext('2d')!, t }
}

const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase()

const keyboardTex = () => {
  const { c, g, t } = canvasTex(512, 256)
  g.fillStyle = '#16181e'
  g.fillRect(0, 0, 512, 256)
  const rows = [14, 14, 13, 12, 8]
  rows.forEach((n, r) => {
    const kw = 512 / 15.2
    const x0 = (512 - n * kw) / 2
    for (let i = 0; i < n; i++) {
      const w = r === 4 && i === 3 ? kw * 3.4 : kw - 5
      g.fillStyle = '#2a2d36'
      g.beginPath()
      g.roundRect(x0 + i * kw + 2, 12 + r * 46, w, 38, 6)
      g.fill()
      g.fillStyle = 'rgba(255,255,255,.07)'
      g.fillRect(x0 + i * kw + 6, 14 + r * 46, w - 8, 3)
    }
  })
  void c
  return t
}

const metalMat = (color: number, rough = 0.35, met = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: met, envMapIntensity: 1 })

const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r)

const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = shadow
  m.receiveShadow = true
  parent.add(m)
  return m
}

const desk = (dark: boolean) => {
  const g = new THREE.Group()
  const top = new THREE.MeshStandardMaterial({ color: dark ? 0x23262e : 0xc9ced8, roughness: 0.55, metalness: 0.15 })
  add(g, rbox(4.2, 0.12, 2.4, 0.05), top, 0, 1.3, 0)
  const leg = metalMat(0x8a90a0, 0.4, 0.9)
  for (const x of [-1.9, 1.9])
    for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.28, 12), leg, x, 0.64, z)
  add(g, rbox(3.9, 0.05, 0.06, 0.02), leg, 0, 0.45, -1)
  return g
}

const laptop = (draw: (g: CanvasRenderingContext2D, t: number, w: number, h: number) => void, kb: THREE.Texture) => {
  const g = new THREE.Group()
  const alu = metalMat(0xb7bcc7, 0.32, 0.95)
  add(g, rbox(2.3, 0.09, 1.55, 0.04), alu, 0, 0.045, 0)
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.98), new THREE.MeshStandardMaterial({ map: kb, roughness: 0.6, metalness: 0.2 }))
  keys.rotation.x = -Math.PI / 2
  keys.position.set(0, 0.092, -0.17)
  g.add(keys)
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.46), new THREE.MeshStandardMaterial({ color: 0xa4a9b5, roughness: 0.25, metalness: 0.9 }))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, 0.092, 0.5)
  g.add(pad)
  const hinge = new THREE.Group()
  hinge.position.set(0, 0.09, -0.74)
  hinge.rotation.x = -0.28
  g.add(hinge)
  add(hinge, rbox(2.3, 1.5, 0.06, 0.04), alu, 0, 0.75, 0)
  const { c, g: ctx, t } = canvasTex(640, 400)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.34), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
  scr.position.set(0, 0.75, 0.034)
  hinge.add(scr)
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ color: 0x07080b }))
  bezel.position.set(0, 0.75, 0.032)
  hinge.add(bezel)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(255,255,255,1)'), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }))
  glow.scale.set(5, 3.6, 1)
  glow.position.set(0, 0.8, 0.5)
  hinge.add(glow)
  let last = -1
  const tick = (time: number) => {
    const k = Math.floor(time * 4)
    if (k === last) return
    last = k
    draw(ctx, time, c.width, c.height)
    t.needsUpdate = true
  }
  return { g, tick, glow }
}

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

    const rk = rack()
    rk.g.position.set(4.5, 0, -0.9)
    rk.g.rotation.y = -0.38
    rig.add(rk.g)

    const pts = [new THREE.Vector3(-3.4, 0.08, 0.1), new THREE.Vector3(-1.6, 0.08, 2.4), new THREE.Vector3(0.3, 0.08, 1.0), new THREE.Vector3(2.0, 0.08, 2.2), new THREE.Vector3(3.6, 0.08, 0.6)]
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)
    const SEG = 220
    const PK = 6
    const pulseU = new Array<number>(PK).fill(0)
    const pulseC = Array.from({ length: PK }, () => new THREE.Color(0x7fd4ff))
    const coreMat = new THREE.ShaderMaterial({
      uniforms: { u: { value: pulseU }, col: { value: pulseC }, base: { value: new THREE.Color(dark ? 0x2f7fb8 : 0x3a78b8) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        'uniform float u[6];uniform vec3 col[6];uniform vec3 base;varying vec2 vUv;void main(){vec3 c=base*0.32;for(int i=0;i<6;i++){float d=vUv.x-u[i];float g=exp(-pow(d/0.011,2.0));float tl=step(d,0.0)*exp(d/0.03)*0.5;c+=col[i]*(g*2.6+tl);}gl_FragColor=vec4(c,1.0);}'
    })
    add(rig, new THREE.TubeGeometry(curve, SEG, 0.038, 8), coreMat, 0, 0.1, 0, false)
    const sheath = new THREE.MeshPhysicalMaterial({ color: dark ? 0x9db6e6 : 0x8aa4d8, roughness: 0.28, metalness: 0, transparent: true, opacity: dark ? 0.3 : 0.38, clearcoat: 1, clearcoatRoughness: 0.15, depthWrite: false, envMapIntensity: 1.2 })
    const sh = add(rig, new THREE.TubeGeometry(curve, SEG, 0.105, 16), sheath, 0, 0.1, 0, false)
    sh.castShadow = false
    const frames = curve.computeFrenetFrames(SEG, false)
    const cpts = curve.getPoints(SEG)
    const strandMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x6fb4ff, emissiveIntensity: 0.55, toneMapped: false })
    for (let j = 0; j < 3; j++) {
      const sp = cpts.map((pt, i) => {
        const a = i * 0.28 + (j * Math.PI * 2) / 3
        return pt.clone().addScaledVector(frames.normals[i], Math.cos(a) * 0.06).addScaledVector(frames.binormals[i], Math.sin(a) * 0.06)
      })
      add(rig, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), SEG, 0.011, 5), strandMat, 0, 0.1, 0, false)
    }
    const tie = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6 })
    for (const u of [0.12, 0.47, 0.83]) {
      const pt = curve.getPoint(u)
      const tg = curve.getTangent(u)
      const ring = add(rig, new THREE.TorusGeometry(0.125, 0.022, 8, 20), tie, pt.x, pt.y + 0.1, pt.z, false)
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg)
    }
    const plug = (u: number, flip: number) => {
      const pt = curve.getPoint(u)
      const tg = curve.getTangent(u).multiplyScalar(flip)
      const g = new THREE.Group()
      g.position.set(pt.x, pt.y + 0.1, pt.z)
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg)
      rig.add(g)
      const clear = new THREE.MeshPhysicalMaterial({ color: 0xdfe8f5, roughness: 0.12, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false })
      add(g, rbox(0.24, 0.2, 0.36, 0.03), clear, 0, 0, 0.2, false)
      const gold = metalMat(0xd4a93a, 0.25, 1)
      for (let k = 0; k < 8; k++) add(g, new THREE.BoxGeometry(0.012, 0.04, 0.18), gold, -0.085 + k * 0.024, -0.05, 0.3, false)
      add(g, new THREE.CylinderGeometry(0.11, 0.075, 0.34, 14), new THREE.MeshStandardMaterial({ color: 0x1a1d25, roughness: 0.55 }), 0, 0, -0.1, false).rotation.x = Math.PI / 2
      const box = add(g, rbox(0.6, 0.26, 0.5, 0.05), metalMat(0x2b2f39, 0.45, 0.7), 0, -0.02, 0.75)
      box.castShadow = true
      add(g, new THREE.BoxGeometry(0.28, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0x050608 }), 0, 0, 0.495, false)
    }
    plug(0.003, -1)
    plug(0.997, 1)

    const branch = (from: THREE.Vector3, u: number, color: number) => {
      const to = curve.getPoint(u)
      const mid = from.clone().lerp(to, 0.5)
      mid.x += 0.9
      const c = new THREE.CatmullRomCurve3([from, mid, to])
      add(rig, new THREE.TubeGeometry(c, 40, 0.045, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 }))
      const box = add(rig, rbox(0.5, 0.22, 0.4, 0.05), metalMat(0x2a2e38, 0.5, 0.7), to.x, 0.18, to.z)
      box.rotation.y = 0.4
      const led = add(box, new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0.16, 0.12, 0.1, false)
      return led
    }
    const ledM = branch(new THREE.Vector3(-1.0, 0.06, -3.4), 0.58, 0xff5d73)
    const ledT = branch(new THREE.Vector3(2.7, 0.06, -3.4), 0.9, 0x8b7cff)

    const eve = new THREE.Group()
    const eu = 0.3
    const ep = curve.getPoint(eu)
    eve.position.set(ep.x, 0, ep.z)
    rig.add(eve)
    add(eve, rbox(0.85, 0.36, 0.6, 0.06), metalMat(0x20242d, 0.45, 0.8), 0, 0.22, 0)
    add(eve, new THREE.CylinderGeometry(0.035, 0.035, 1.7, 10), metalMat(0xaab0bf, 0.3, 0.9), 0.2, 1.1, 0)
    const dish = add(eve, new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2.6), new THREE.MeshStandardMaterial({ color: 0xd8dce6, roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide }), 0.2, 2.0, 0)
    dish.rotation.set(-0.5, 0.3, 0)
    const ledE = add(eve, new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb84d, toneMapped: false }), -0.28, 0.42, 0.22, false)
    const scanMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })
    const scan = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 64), scanMat)
    scan.rotation.x = -Math.PI / 2
    scan.position.y = 0.04
    eve.add(scan)

    const anchors: Record<string, THREE.Vector3> = {
      alice: new THREE.Vector3(-4.3, 3.6, -0.6),
      bob: new THREE.Vector3(4.5, 4.2, -0.9),
      eve: new THREE.Vector3(ep.x, 2.9, ep.z),
      mallory: new THREE.Vector3(-1.0, 3.6, -4.8),
      trudy: new THREE.Vector3(2.9, 1.0, -3.2)
    }

    let w = 1
    let h = 1
    const layout = () => {
      const r = cv.getBoundingClientRect()
      w = Math.max(1, r.width)
      h = Math.max(1, r.height)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const lookY = 1.4
      camera.lookAt(0, lookY, 0)
      const wide = w > 900
      const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * 26
      const visW = visH * camera.aspect
      const sc = Math.min(1.25, (visW * (wide ? 0.48 : 0.96)) / 12.8, (visH * 0.94) / 9.5)
      rig.scale.setScalar(sc)
      rig.position.x = wide ? -(visW / 2 - (12.8 * sc) / 2 - visW * 0.02) : 0
      rig.position.y = wide ? -0.9 : visH * 0.06
    }
    layout()
    const ro = new ResizeObserver(layout)
    ro.observe(cv)

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    const host = cv.parentElement
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
      mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
    }
    const leave = () => {
      mouse.tx = 0
      mouse.ty = 0
    }
    host?.addEventListener('pointermove', move)
    host?.addEventListener('pointerleave', leave)

    let live = true
    const io = new IntersectionObserver(([e]) => {
      live = e.isIntersecting
    })
    io.observe(cv)

    const proj = new THREE.Vector3()

    const frame = (t: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.05
      mouse.y += (mouse.ty - mouse.y) * 0.05
      rig.rotation.y = mouse.x * 0.16 + Math.sin(t * 0.18) * 0.03
      rig.rotation.x = mouse.y * 0.04
      lA.tick(t)
      lM.tick(t + 1)
      lT.tick(t + 2)
      rk.tick(t)
      ;(ledE.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 5) > 0 ? 0xffb84d : 0x4a3410)
      ;(ledM.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 3 + 1) > -0.2 ? 0xff5d73 : 0x4a1620)
      ;(ledT.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 2.4 + 2) > -0.2 ? 0x8b7cff : 0x241d4a)
      const sw = (t * 0.6) % 1
      scan.scale.setScalar(0.8 + sw * 3.4)
      scanMat.opacity = 0.3 * (1 - sw)
      dish.rotation.y = 0.3 + Math.sin(t * 0.7) * 0.5

      for (let k = 0; k < PK; k++) {
        const u = (t * 0.055 + k / PK) % 1
        pulseU[k] = u
        const bad = u > 0.58 && u < 0.76 && k % 2 === 1
        pulseC[k].setHex(bad ? 0xff4d66 : 0x7fd4ff)
      }
      rig.updateMatrixWorld(true)
      camera.updateMatrixWorld()
      ROLES.forEach((r) => {
        const el = tags.current[r.id]
        if (!el) return
        proj.copy(anchors[r.id])
        rig.localToWorld(proj)
        proj.project(camera)
        el.style.transform = `translate(${((proj.x + 1) / 2) * w}px,${((1 - proj.y) / 2) * h}px) translate(-50%,-100%)`
      })
      renderer.render(scene, camera)
    }

    let id = 0
    const clock = new THREE.Clock()
    const loop = () => {
      id = requestAnimationFrame(loop)
      if (!live) return
      frame(clock.getElapsedTime())
    }
    if (calm) frame(2.4)
    else loop()

    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
      io.disconnect()
      host?.removeEventListener('pointermove', move)
      host?.removeEventListener('pointerleave', leave)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose?.()
      })
      pm.dispose()
      renderer.dispose()
    }
  }, [dark])

  return (
    <>
      <canvas key={String(dark)} ref={ref} aria-hidden />
      <div className="hero-tags" aria-hidden>
        {ROLES.map((r) => (
          <span key={r.id} ref={(el) => (tags.current[r.id] = el)} className="htag" style={{ ['--c' as string]: r.color }}>
            <i />
            <b>{r.name}</b>
            <small>{r.role}</small>
          </span>
        ))}
      </div>
    </>
  )
}
