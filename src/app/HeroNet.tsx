import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { glowSprite } from '@/workbench/three/materials'
import { makeLabel } from '@/workbench/three/labels'

type Role = { name: string; role: string; color: number; hex: string; p: [number, number, number] }

const ROLES: Record<string, Role> = {
  alice: { name: 'Alice', role: 'فرستنده', color: 0x5ee1ff, hex: '#5ee1ff', p: [-5.2, 0, 0] },
  bob: { name: 'Bob', role: 'گیرنده', color: 0x3ddc97, hex: '#3ddc97', p: [5.2, 0, 0] },
  eve: { name: 'Eve', role: 'شنودگر', color: 0xffb84d, hex: '#ffb84d', p: [-0.4, 3.9, -0.8] },
  mallory: { name: 'Mallory', role: 'مهاجم فعال', color: 0xff5d73, hex: '#ff5d73', p: [-1.2, -3.5, 0.6] },
  trudy: { name: 'Trudy', role: 'نفوذی', color: 0x8b7cff, hex: '#8b7cff', p: [5.6, -3.7, 0.6] }
}

const GLYPHS = ['AES-256', 'RSA', 'SHA-256', 'HMAC', 'TLS 1.3', '0xA3F9', 'ECDH', 'SQLi', 'XSS', 'ACL', 'PKI', 'nonce']

const FRESNEL = {
  vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'uniform vec3 c;uniform float p;uniform float k;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),p);gl_FragColor=vec4(c*(0.6+f),f*k);}'
}

const soft = () => {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    return /swiftshader|llvmpipe|software|basic render/i.test(ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '')
  } catch {
    return false
  }
}

const gridTexture = (dark: boolean) => {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  g.strokeStyle = dark ? 'rgba(94,225,255,0.55)' : 'rgba(10,120,160,0.5)'
  g.lineWidth = 2
  for (let i = 0; i <= 32; i++) {
    const v = (i / 32) * 1024
    g.beginPath()
    g.moveTo(v, 0)
    g.lineTo(v, 1024)
    g.moveTo(0, v)
    g.lineTo(1024, v)
    g.stroke()
  }
  g.globalCompositeOperation = 'destination-in'
  const m = g.createRadialGradient(512, 512, 40, 512, 512, 512)
  m.addColorStop(0, 'rgba(0,0,0,1)')
  m.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = m
  g.fillRect(0, 0, 1024, 1024)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function HeroNet() {
  const ref = useRef<HTMLCanvasElement>(null)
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
    const lite = soft()
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1 : 2))
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = dark ? 1.1 : 1
    const scene = new THREE.Scene()
    const pm = new THREE.PMREMGenerator(renderer)
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = dark ? 0.9 : 0.7
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200)
    camera.position.set(0, 1.2, 19)
    camera.lookAt(0, 0, 0)
    scene.add(new THREE.HemisphereLight(0xaac4ff, 0x10162c, dark ? 0.8 : 1))
    const key = new THREE.DirectionalLight(0xffffff, 1.2)
    key.position.set(-6, 10, 10)
    scene.add(key)

    const blend = dark ? THREE.AdditiveBlending : THREE.NormalBlending
    const glowMap = glowSprite('rgba(255,255,255,1)')
    const sprite = (color: number, scale: number, opacity = 1) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: dark ? opacity : opacity * 0.6, depthWrite: false, blending: blend }))
      s.scale.setScalar(scale)
      return s
    }
    const line = (color: number, opacity: number) => new THREE.LineDashedMaterial({ color, dashSize: 0.22, gapSize: 0.16, transparent: true, opacity, toneMapped: false })

    const rig = new THREE.Group()
    scene.add(rig)

    const grid = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: gridTexture(dark), transparent: true, opacity: dark ? 0.5 : 0.35, depthWrite: false, blending: blend, toneMapped: false }))
    grid.rotation.x = -Math.PI / 2
    grid.position.y = -5.4
    scene.add(grid)

    type N = { g: THREE.Group; core: THREE.Mesh; wire: THREE.Mesh; rings: THREE.Mesh[]; halo: THREE.Sprite; hs: number; base: THREE.Vector3; ph: number }
    const nodes: Record<string, N> = {}
    const fres = (c: number, r: number, k: number) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(r, 48, 36),
        new THREE.ShaderMaterial({ ...FRESNEL, uniforms: { c: { value: new THREE.Color(c) }, p: { value: 2.4 }, k: { value: k } }, transparent: true, depthWrite: false, blending: blend, side: THREE.FrontSide })
      )
    Object.entries(ROLES).forEach(([id, r], idx) => {
      const g = new THREE.Group()
      const R = id === 'alice' || id === 'bob' ? 1.05 : 0.8
      const body = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 36), new THREE.MeshPhysicalMaterial({ color: r.color, transparent: true, opacity: dark ? 0.16 : 0.22, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4, depthWrite: false }))
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.42, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: r.color, emissiveIntensity: 2.4, toneMapped: false }))
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(R * (id === 'mallory' ? 0.95 : 0.7), id === 'mallory' ? 0 : 1), new THREE.MeshBasicMaterial({ color: r.color, wireframe: true, transparent: true, opacity: 0.55 }))
      const rings = [0, 1].map((k) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(R * (1.32 + k * 0.2), 0.022, 8, 96), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: 0.85 - k * 0.3, toneMapped: false }))
        m.rotation.x = Math.PI / (2.3 + k)
        m.rotation.y = k * 1.2
        return m
      })
      const halo = sprite(r.color, R * 6.2, 0.75)
      const name = makeLabel(r.name, r.hex, 0.95)
      name.position.y = -(R + 1.05)
      const role = makeLabel(r.role, '#9fb0d6', 0.55)
      role.position.y = -(R + 1.75)
      g.add(body, fres(r.color, R * 1.04, 1.1), core, wire, ...rings, halo, name, role)
      g.position.set(...r.p)
      rig.add(g)
      nodes[id] = { g, core, wire, rings, halo, hs: R * 6.2, base: new THREE.Vector3(...r.p), ph: idx * 1.7 }
    })

    const A = new THREE.Vector3(...ROLES.alice.p)
    const B = new THREE.Vector3(...ROLES.bob.p)
    const curve = new THREE.CatmullRomCurve3([A, new THREE.Vector3(-2.6, 0.5, 0.5), new THREE.Vector3(0, 0.7, 0.9), new THREE.Vector3(2.6, 0.5, 0.5), B])
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 100, 0.05, 8), new THREE.MeshBasicMaterial({ color: 0x5ee1ff, transparent: true, opacity: 0.9, toneMapped: false }))
    const sheath = new THREE.Mesh(new THREE.TubeGeometry(curve, 100, 0.22, 16), new THREE.MeshBasicMaterial({ color: 0x5ee1ff, transparent: true, opacity: dark ? 0.09 : 0.12, depthWrite: false, blending: blend, side: THREE.DoubleSide, toneMapped: false }))
    rig.add(tube, sheath)

    const attackLink = (from: string, u: number, color: number) => {
      const a = nodes[from].base
      const b = curve.getPoint(u)
      const geo = new THREE.BufferGeometry().setFromPoints([a, b])
      const l = new THREE.Line(geo, line(color, 0.7))
      l.computeLineDistances()
      rig.add(l)
      const bead = sprite(color, 0.8)
      rig.add(bead)
      return { a, b, bead }
    }
    const lEve = attackLink('eve', 0.34, 0xffb84d)
    const lMal = attackLink('mallory', 0.58, 0xff5d73)
    const tl = (() => {
      const geo = new THREE.BufferGeometry().setFromPoints([nodes.trudy.base, B])
      const l = new THREE.Line(geo, line(0x8b7cff, 0.7))
      l.computeLineDistances()
      rig.add(l)
      const bead = sprite(0x8b7cff, 0.8)
      rig.add(bead)
      return { a: nodes.trudy.base, b: B, bead }
    })()

    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.1, depthWrite: false, blending: blend, side: THREE.DoubleSide, toneMapped: false }))
    rig.add(cone)

    const PK = 5
    const TR = 9
    const pk = Array.from({ length: PK }, (_, k) => {
      const g = new THREE.Group()
      const mat = new THREE.MeshStandardMaterial({ color: 0x5ee1ff, emissive: 0x5ee1ff, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.25, toneMapped: false })
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), mat)
      const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: 0x9be8ff, wireframe: true, transparent: true, opacity: 0.8, toneMapped: false }))
      const glow = sprite(0x5ee1ff, 1.3, 0.8)
      g.add(box, shell, glow)
      rig.add(g)
      return { g, mat, box, shell, glow, k }
    })
    const trailPos = new Float32Array(PK * TR * 3)
    const trailCol = new Float32Array(PK * TR * 3)
    const tg = new THREE.BufferGeometry()
    tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3))
    tg.setAttribute('color', new THREE.BufferAttribute(trailCol, 3))
    const trail = new THREE.Points(tg, new THREE.PointsMaterial({ map: glowMap, size: 0.42, vertexColors: true, transparent: true, depthWrite: false, blending: blend, sizeAttenuation: true }))
    trail.frustumCulled = false
    rig.add(trail)

    const ringBig: THREE.Group[] = [0, 1].map((k) => {
      const g = new THREE.Group()
      const r = 8.6 - k * 1.9
      g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 6, 160), new THREE.MeshBasicMaterial({ color: k ? 0x8b7cff : 0x5ee1ff, transparent: true, opacity: dark ? 0.35 : 0.3, blending: blend, toneMapped: false })))
      GLYPHS.slice(k * 6, k * 6 + 6).forEach((tx, i) => {
        const a = (i / 6) * Math.PI * 2
        const l = makeLabel(tx, k ? '#b6adff' : '#8fe9ff', 0.42)
        ;(l.material as THREE.SpriteMaterial).opacity = 0.5
        l.position.set(Math.cos(a) * r, Math.sin(a) * r, 0)
        g.add(l)
      })
      g.rotation.x = Math.PI / (2.15 + k * 0.4)
      g.rotation.y = k * 0.9
      rig.add(g)
      return g
    })

    const N = 480
    const dp = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) dp.set([(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 22 - 2], i * 3)
    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3))
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowMap, size: 0.2, color: dark ? 0xaed2ff : 0x4a6fd0, transparent: true, opacity: dark ? 0.6 : 0.4, depthWrite: false, blending: blend }))
    scene.add(dust)

    let w = 1
    let h = 1
    const layout = () => {
      const r = cv.getBoundingClientRect()
      w = Math.max(1, r.width)
      h = Math.max(1, r.height)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
      const visW = visH * camera.aspect
      const wide = w > 900
      const sc = Math.min(1.15, (visW * (wide ? 0.56 : 0.94)) / 13.5, (visH * 0.8) / 10.2)
      rig.scale.setScalar(sc)
      rig.position.x = wide ? -(visW / 2 - (13.5 * sc) / 2 - visW * 0.02) : 0
      rig.position.y = wide ? 0.55 : visH * 0.1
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

    const tmp = new THREE.Vector3()
    const frame = (t: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.05
      mouse.y += (mouse.ty - mouse.y) * 0.05
      rig.rotation.y = mouse.x * 0.28 + Math.sin(t * 0.25) * 0.08
      rig.rotation.x = mouse.y * 0.12 + Math.sin(t * 0.21) * 0.03
      grid.position.x = rig.position.x
      Object.values(nodes).forEach((n) => {
        n.g.position.y = n.base.y + Math.sin(t * 0.9 + n.ph) * 0.14
        n.core.rotation.set(t * 0.7, t * 1, 0)
        n.wire.rotation.set(-t * 0.35, t * 0.5, 0)
        n.rings[0].rotation.z = t * 0.8 + n.ph
        n.rings[1].rotation.z = -t * 0.6 + n.ph
        n.halo.scale.setScalar(n.hs * (1 + Math.sin(t * 1.6 + n.ph) * 0.06))
      })
      const link = (l: typeof lEve, from: THREE.Vector3, ph: number) => {
        const u = (t * 0.4 + ph) % 1
        l.bead.position.copy(from).lerp(l.b, u)
        ;(l.bead.material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI) * (dark ? 1 : 0.7)
      }
      link(lEve, nodes.eve.g.position, 0)
      link(lMal, nodes.mallory.g.position, 0.35)
      link(tl, nodes.trudy.g.position, 0.6)
      cone.position.copy(nodes.eve.g.position).lerp(curve.getPoint(0.34), 0.5)
      cone.lookAt(curve.getPoint(0.34))
      cone.rotateX(Math.PI / 2)
      cone.scale.setScalar(1)
      ;(cone.material as THREE.MeshBasicMaterial).opacity = (dark ? 0.1 : 0.12) + Math.sin(t * 3) * 0.04

      pk.forEach((p) => {
        const u = (t * 0.075 + p.k / PK) % 1
        curve.getPoint(u, tmp)
        p.g.position.copy(tmp)
        p.box.rotation.set(t * 1.4 + p.k, t * 1.1, 0)
        p.shell.rotation.set(-t * 0.8, t, 0)
        const bad = u > 0.5 && u < 0.66 && p.k % 2 === 1
        const eve = u > 0.28 && u < 0.4
        p.mat.color.set(bad ? 0xff5d73 : 0x5ee1ff)
        p.mat.emissive.set(bad ? 0xff5d73 : 0x5ee1ff)
        ;(p.glow.material as THREE.SpriteMaterial).color.set(bad ? 0xff5d73 : 0x5ee1ff)
        p.shell.visible = !bad
        ;(p.shell.material as THREE.MeshBasicMaterial).opacity = eve ? 0.35 + Math.sin(t * 20) * 0.35 : 0.8
        p.box.scale.setScalar(bad ? 1 + Math.sin(t * 30) * 0.15 : 1)
        for (let j = 0; j < TR; j++) {
          const uu = ((u - j * 0.011) % 1 + 1) % 1
          curve.getPoint(uu, tmp)
          const i = (p.k * TR + j) * 3
          trailPos[i] = tmp.x
          trailPos[i + 1] = tmp.y
          trailPos[i + 2] = tmp.z
          const f = (1 - j / TR) * (dark ? 0.9 : 0.7)
          const c = bad ? [1, 0.36, 0.45] : [0.37, 0.88, 1]
          trailCol[i] = c[0] * f
          trailCol[i + 1] = c[1] * f
          trailCol[i + 2] = c[2] * f
        }
      })
      ;(tg.attributes.position as THREE.BufferAttribute).needsUpdate = true
      ;(tg.attributes.color as THREE.BufferAttribute).needsUpdate = true
      ringBig[0].rotation.z = t * 0.07
      ringBig[1].rotation.z = -t * 0.1
      const pa = dg.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < N; i++) {
        let y = pa.getY(i) + 0.004
        if (y > 9) y = -9
        pa.setY(i, y)
      }
      pa.needsUpdate = true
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

  return <canvas key={String(dark)} ref={ref} aria-hidden />
}
