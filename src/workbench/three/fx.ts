import * as THREE from 'three'
import { glowSprite } from './materials'

type P = { s: THREE.Sprite; v: THREE.Vector3; life: number; max: number }
type R = { m: THREE.Mesh; life: number; max: number; size: number }

export class Fx {
  private parts: P[] = []
  private rings: R[] = []

  constructor(scene: THREE.Scene) {
    const map = glowSprite('rgba(255,255,255,1)')
    for (let i = 0; i < 180; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      s.visible = false
      scene.add(s)
      this.parts.push({ s, v: new THREE.Vector3(), life: 0, max: 1 })
    }
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 56), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }))
      m.rotation.x = -Math.PI / 2
      m.visible = false
      scene.add(m)
      this.rings.push({ m, life: 0, max: 1, size: 4 })
    }
  }

  burst(pos: THREE.Vector3, color: number, n = 28, power = 4.5) {
    let k = 0
    for (const p of this.parts) {
      if (p.life > 0) continue
      const a = Math.random() * Math.PI * 2
      const u = Math.random() * 2 - 1
      const r = Math.sqrt(1 - u * u)
      p.v.set(Math.cos(a) * r, Math.abs(u) * 0.8 + 0.3, Math.sin(a) * r).multiplyScalar(power * (0.4 + Math.random() * 0.8))
      p.s.position.copy(pos)
      ;(p.s.material as THREE.SpriteMaterial).color.setHex(color)
      p.max = p.life = 0.7 + Math.random() * 0.7
      p.s.visible = true
      if (++k >= n) break
    }
    this.shock(new THREE.Vector3(pos.x, 0.25, pos.z), color, 5)
  }

  shock(pos: THREE.Vector3, color: number, size = 4) {
    const r = this.rings.find((x) => x.life <= 0)
    if (!r) return
    r.m.position.copy(pos)
    ;(r.m.material as THREE.MeshBasicMaterial).color.setHex(color)
    r.size = size
    r.max = r.life = 1.1
    r.m.visible = true
  }

  update(dt: number) {
    for (const p of this.parts) {
      if (p.life <= 0) continue
      p.life -= dt
      if (p.life <= 0) {
        p.s.visible = false
        continue
      }
      p.v.y -= 6 * dt
      p.s.position.addScaledVector(p.v, dt)
      const f = p.life / p.max
      ;(p.s.material as THREE.SpriteMaterial).opacity = f
      p.s.scale.setScalar(0.25 + f * 0.7)
    }
    for (const r of this.rings) {
      if (r.life <= 0) continue
      r.life -= dt
      if (r.life <= 0) {
        r.m.visible = false
        continue
      }
      const f = 1 - r.life / r.max
      r.m.scale.setScalar(0.3 + f * r.size)
      ;(r.m.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.9
    }
  }
}
