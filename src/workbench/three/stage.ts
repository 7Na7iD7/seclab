import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { floorMaps, glowSprite } from './materials'
import { Fx } from './fx'

const GRAIN = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: 0.035 }, aberr: { value: 0.0007 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:
    'uniform sampler2D tDiffuse;uniform float time;uniform float amount;uniform float aberr;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}void main(){vec2 d=(vUv-0.5);float r=dot(d,d);vec2 o=d*r*aberr*14.0;float R=texture2D(tDiffuse,vUv+o).r;float G=texture2D(tDiffuse,vUv).g;float B=texture2D(tDiffuse,vUv-o).b;vec3 c=vec3(R,G,B);c+=(h(vUv*1000.0)-0.5)*amount;gl_FragColor=vec4(c,1.0);}'
}

export type Quality = 'high' | 'low'

const isSoftware = () => {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    return /swiftshader|llvmpipe|software|basic render/i.test(name)
  } catch {
    return false
  }
}

const loadQuality = (): Quality => {
  try {
    const v = localStorage.getItem('seclab-quality')
    if (v === 'low' || v === 'high') return v
  } catch {
    void 0
  }
  return isSoftware() ? 'low' : 'high'
}

export type FrameFn = (t: number, dt: number) => void

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500)
  readonly controls: OrbitControls
  readonly composer: EffectComposer
  readonly bloom: UnrealBloomPass
  readonly ground: THREE.Mesh
  readonly quality: Quality
  readonly fx: Fx
  private intro = 0
  private touched = false
  private frames = new Set<FrameFn>()
  private raf = 0
  private clock = new THREE.Clock()
  private ro: ResizeObserver
  private disposed = false
  private grain: ShaderPass
  private dust: THREE.Points
  private hud: HTMLElement
  private reflector: Reflector | null = null

  constructor(private host: HTMLElement, private dark: boolean) {
    this.quality = loadQuality()
    const hi = this.quality === 'high'
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = dark ? 1.08 : 1.0
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = hi ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap
    host.appendChild(this.renderer.domElement)
    const cv = this.renderer.domElement
    cv.style.display = 'block'
    cv.style.width = '100%'
    cv.style.height = '100%'
    cv.style.touchAction = 'none'

    const pm = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
    this.scene.environmentIntensity = dark ? 0.85 : 0.8
    const bg = dark ? 0x060a18 : 0xe8edf7
    this.scene.background = this.skyTexture(dark)
    this.scene.fog = new THREE.FogExp2(bg, dark ? 0.0085 : 0.006)

    this.scene.add(new THREE.HemisphereLight(dark ? 0x7a92d8 : 0xffffff, dark ? 0x0a0f22 : 0x9aa7c7, dark ? 0.85 : 0.9))
    const key = new THREE.DirectionalLight(dark ? 0xdfe8ff : 0xffffff, dark ? 1.25 : 1.4)
    key.position.set(-12, 20, 9)
    key.castShadow = true
    key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024)
    Object.assign(key.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, far: 70 })
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.03
    key.shadow.radius = 5
    this.scene.add(key)
    const rim = new THREE.DirectionalLight(0x5a7bff, dark ? 0.45 : 0.2)
    rim.position.set(14, 8, -16)
    this.scene.add(rim)

    const fm = floorMaps(dark)
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: fm.map,
      roughnessMap: fm.rough,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.12,
      transparent: hi,
      opacity: hi ? 0.9 : 1,
      clearcoat: 0
    })
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), floorMat)
    this.ground.rotation.x = -Math.PI / 2
    this.ground.receiveShadow = true
    this.ground.position.y = 0
    this.scene.add(this.ground)
    if (hi) {
      this.reflector = new Reflector(new THREE.PlaneGeometry(120, 80), { textureWidth: 1024, textureHeight: 1024, color: dark ? 0x3a4a80 : 0xaab6d8, clipBias: 0.003 })
      this.reflector.rotation.x = -Math.PI / 2
      this.reflector.position.y = -0.03
      this.scene.add(this.reflector)
    }

    const n = 420
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 60, Math.random() * 14, (Math.random() - 0.5) * 40], i * 3)
    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowSprite('rgba(170,200,255,1)'), size: 0.22, transparent: true, opacity: dark ? 0.55 : 0.25, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }))
    this.scene.add(this.dust)

    this.camera.position.set(0, 18, 21.5)
    this.controls = new OrbitControls(this.camera, cv)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.07
    this.controls.maxPolarAngle = Math.PI / 2.06
    this.controls.minDistance = 5
    this.controls.maxDistance = 70
    this.controls.zoomSpeed = 0.8
    this.controls.target.set(0, 0, 0)
    this.controls.addEventListener('start', () => (this.touched = true))
    this.fx = new Fx(this.scene)
    if (hi) this.shafts()

    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: hi ? 4 : 2 })
    this.composer = new EffectComposer(this.renderer, rt)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), dark ? 0.55 : 0.3, 0.6, dark ? 0.72 : 0.9)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.grain = new ShaderPass(GRAIN)
    this.composer.addPass(this.grain)
    const vig = new ShaderPass(VignetteShader)
    vig.uniforms['offset'].value = 0.95
    vig.uniforms['darkness'].value = dark ? 1.2 : 0.55
    this.composer.addPass(vig)

    this.hud = this.buildHud()
    host.appendChild(this.hud)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(host)
    this.resize()
    this.loop()
  }

  private shafts() {
    const mat = new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(this.dark ? 0x7fa4ff : 0xffffff) }, k: { value: this.dark ? 0.085 : 0.05 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 vUv;void main(){float a=k*(0.1+0.9*vUv.y)*smoothstep(0.0,0.25,vUv.y);gl_FragColor=vec4(c,a);}',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    })
    ;[
      [-10, 0.1, -3, 0.18],
      [6, 0.1, -9, -0.12],
      [14, 0.1, 4, 0.1]
    ].forEach(([x, , z, tilt]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 4.6, 28, 28, 1, true), mat)
      m.position.set(x, 13, z)
      m.rotation.z = tilt
      this.scene.add(m)
    })
  }

  private skyTexture(dark: boolean) {
    const c = document.createElement('canvas')
    c.width = 16
    c.height = 512
    const g = c.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 0, 512)
    if (dark) {
      gr.addColorStop(0, '#02040c')
      gr.addColorStop(0.55, '#0a1330')
      gr.addColorStop(0.82, '#1b2a62')
      gr.addColorStop(1, '#2a3f8a')
    } else {
      gr.addColorStop(0, '#9db6e8')
      gr.addColorStop(0.7, '#dfe8f8')
      gr.addColorStop(1, '#f4f7fd')
    }
    g.fillStyle = gr
    g.fillRect(0, 0, 16, 512)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }

  private buildHud() {
    const h = document.createElement('div')
    h.className = 'bn-hud'
    const mk = (label: string, title: string, fn: () => void) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = label
      b.title = title
      b.addEventListener('click', fn)
      h.appendChild(b)
      return b
    }
    mk(this.quality === 'high' ? 'کیفیت: بالا' : 'کیفیت: سبک', 'تغییر کیفیت رندر (صفحه دوباره ساخته می‌شود)', () => {
      try {
        localStorage.setItem('seclab-quality', this.quality === 'high' ? 'low' : 'high')
      } catch {
        void 0
      }
      location.reload()
    })
    mk('⤢ تمام‌صفحه', 'تمام‌صفحه', () => {
      if (document.fullscreenElement) void document.exitFullscreen()
      else void this.host.requestFullscreen?.()
    })
    mk('📷 عکس', 'ذخیرهٔ تصویر', () => {
      this.composer.render()
      const a = document.createElement('a')
      a.href = this.renderer.domElement.toDataURL('image/png')
      a.download = 'seclab-3d.png'
      a.click()
    })
    mk('⟲ بازنشانی دید', 'بازنشانی دوربین', () => this.view('iso'))
    return h
  }

  resize() {
    const w = Math.max(1, this.host.clientWidth)
    const h = Math.max(1, this.host.clientHeight)
    this.renderer.setSize(w, h, false)
    this.composer.setSize(w, h)
    this.bloom.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  onFrame(fn: FrameFn) {
    this.frames.add(fn)
    return () => this.frames.delete(fn)
  }

  view(name: 'iso' | 'top' | 'side') {
    const p = name === 'top' ? [0, 36, 0.1] : name === 'side' ? [0, 8, 30] : [0, 18, 21.5]
    this.camera.position.set(p[0], p[1], p[2])
    this.controls.target.set(0, 0, 0)
    this.controls.update()
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(0.05, this.clock.getDelta())
    const t = this.clock.elapsedTime
    this.controls.update()
    if (!this.touched && this.intro < 2.2) {
      this.intro += dt
      const e = 1 - Math.pow(1 - Math.min(1, this.intro / 2.2), 3)
      this.camera.fov = 40 + (1 - e) * 34
      this.camera.updateProjectionMatrix()
    } else if (this.camera.fov !== 40) {
      this.camera.fov = 40
      this.camera.updateProjectionMatrix()
    }
    this.fx.update(dt)
    this.frames.forEach((f) => f(t, dt))
    this.dust.rotation.y = t * 0.012
    const p = this.dust.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i += 7) p.setY(i, (p.getY(i) + dt * 0.12) % 14)
    p.needsUpdate = true
    ;(this.grain.uniforms['time'] as { value: number }).value = t % 10
    this.composer.render()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.controls.dispose()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
      else mat?.dispose()
    })
    this.reflector?.dispose()
    this.composer.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
    this.hud.remove()
  }
}
