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

