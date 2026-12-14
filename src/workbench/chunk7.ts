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

