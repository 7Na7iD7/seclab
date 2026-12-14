export const metal = (color: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
  const m = brushedMaps()
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0.85, roughness: 0.38, roughnessMap: m.rough, bumpMap: m.bump, bumpScale: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.4, ...o })
}

export const plastic = (color: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.05, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o })

export const floorMaps = (dark: boolean) => {
  const c = canvas(1024, 1024)
  const g = c.getContext('2d')!
  g.fillStyle = dark ? '#0d1430' : '#dfe6f5'
  g.fillRect(0, 0, 1024, 1024)
  const r = rng(5)
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = dark ? `rgba(120,150,255,${r() * 0.05})` : `rgba(40,60,120,${r() * 0.05})`
    g.fillRect(r() * 1024, r() * 1024, 2, 2)
  }
  const line = (n: number, w: number, a: number) => {
    g.strokeStyle = dark ? `rgba(90,130,255,${a})` : `rgba(60,90,170,${a})`
    g.lineWidth = w
    for (let i = 0; i <= 1024; i += 1024 / n) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i, 1024)
      g.moveTo(0, i)
      g.lineTo(1024, i)
      g.stroke()
    }
  }
  line(32, 1, 0.16)
  line(8, 2.5, 0.38)
  g.fillStyle = dark ? 'rgba(120,170,255,.7)' : 'rgba(60,90,170,.6)'
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) g.fillRect(i * 128 - 4, j * 128 - 4, 8, 8)
  const rough = canvas(256, 256)
  const gr = rough.getContext('2d')!
  gr.fillStyle = '#5a5a5a'
  gr.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2500; i++) {
    const v = Math.floor(60 + r() * 90)
    gr.fillStyle = `rgb(${v},${v},${v})`
    gr.fillRect(r() * 256, r() * 256, 3, 3)
  }
  return { map: tex(c, [4, 3], true), rough: tex(rough, [8, 6]) }
}

export const glowSprite = (color: string) => {
  const c = canvas(128, 128)
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, color)
  gr.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.45)'))
  gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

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

