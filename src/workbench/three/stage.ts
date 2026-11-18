import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type FrameFn = (t: number, dt: number) => void

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)
  readonly controls: OrbitControls
  readonly composer: EffectComposer
  readonly bloom: UnrealBloomPass
  readonly ground: THREE.Mesh
  private frames = new Set<FrameFn>()
  private raf = 0
  private clock = new THREE.Clock()
  private ro: ResizeObserver
  private disposed = false

  constructor(private host: HTMLElement, dark: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(this.renderer.domElement)
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.touchAction = 'none'

    const pm = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = dark ? 0.9 : 0.8
    const bg = dark ? 0x070b16 : 0xe8edf7
    this.scene.background = new THREE.Color(bg)
    this.scene.fog = new THREE.FogExp2(bg, dark ? 0.008 : 0.006)

    const hemi = new THREE.HemisphereLight(dark ? 0x6f86c9 : 0xffffff, dark ? 0x0a0f22 : 0x9aa7c7, dark ? 0.95 : 0.9)
    this.scene.add(hemi)
    const key = new THREE.DirectionalLight(0xffffff, dark ? 1.1 : 1.4)
    key.position.set(-10, 18, 8)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -22
    key.shadow.camera.right = 22
    key.shadow.camera.top = 16
    key.shadow.camera.bottom = -16
    key.shadow.camera.far = 60
    key.shadow.bias = -0.0004
    this.scene.add(key)

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 60),
      new THREE.MeshStandardMaterial({ color: dark ? 0x121c3a : 0xdfe6f5, roughness: 0.55, metalness: 0.35 })
    )
    this.ground.rotation.x = -Math.PI / 2
    this.ground.receiveShadow = true
    this.scene.add(this.ground)
    const grid = new THREE.GridHelper(60, 60, dark ? 0x2b3d7a : 0x9fb0d8, dark ? 0x16224a : 0xc3cfe8)
    grid.position.y = 0.01
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = dark ? 0.5 : 0.6
    this.scene.add(grid)

    this.camera.position.set(0, 16.5, 19)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.maxPolarAngle = Math.PI / 2.08
    this.controls.minDistance = 7
    this.controls.maxDistance = 64
    this.controls.target.set(0, 0, 0)

    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), dark ? 0.55 : 0.3, 0.55, dark ? 0.7 : 0.9)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    const vig = new ShaderPass(VignetteShader)
    vig.uniforms['offset'].value = 0.95
    vig.uniforms['darkness'].value = dark ? 1.15 : 0.55
    this.composer.addPass(vig)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(host)
    this.resize()
    this.loop()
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
    const p = name === 'top' ? [0, 36, 0.1] : name === 'side' ? [0, 8, 30] : [0, 16.5, 19]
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
    this.frames.forEach((f) => f(t, dt))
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
    this.composer.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
