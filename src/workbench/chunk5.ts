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

import * as THREE from 'three'

export type Label = THREE.Sprite & { setText: (text: string, color?: string) => void }

export const makeLabel = (text: string, color = '#e8eefc', scale = 1): Label => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })
  const sprite = new THREE.Sprite(mat) as Label
  sprite.scale.set(5 * scale, 1.25 * scale, 1)
  sprite.renderOrder = 20
  const draw = (t: string, c: string) => {
    const g = canvas.getContext('2d')!
    g.clearRect(0, 0, 512, 128)
    g.font = '600 46px Vazirmatn, Tahoma, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const w = Math.min(496, g.measureText(t).width + 44)
    g.fillStyle = 'rgba(8,12,26,.72)'
    g.beginPath()
    g.roundRect(256 - w / 2, 22, w, 84, 30)
    g.fill()
    g.strokeStyle = c
    g.globalAlpha = 0.8
    g.lineWidth = 3
    g.stroke()
    g.globalAlpha = 1
    g.fillStyle = c
    g.fillText(t, 256, 66)
    tex.needsUpdate = true
  }
  let last = ''
  sprite.setText = (t, c = color) => {
    const key = t + c
    if (key === last) return
    last = key
    draw(t, c)
  }
  sprite.setText(text, color)
  if (document.fonts) document.fonts.ready.then(() => {
    last = ''
    sprite.setText(text, color)
  })
  return sprite
}

import * as THREE from 'three'

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const tex = (c: HTMLCanvasElement, repeat?: [number, number], color = false) => {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (repeat) t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

let brushed: { rough: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null

export const brushedMaps = () => {
  if (brushed) return brushed
  const r = rng(11)
  const a = canvas(256, 256)
  const b = canvas(256, 256)
  const ga = a.getContext('2d')!
  const gb = b.getContext('2d')!
  ga.fillStyle = '#7a7a7a'
  ga.fillRect(0, 0, 256, 256)
  gb.fillStyle = '#808080'
  gb.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    const y = r() * 256
    const v = Math.floor(90 + r() * 90)
    ga.fillStyle = `rgba(${v},${v},${v},${0.15 + r() * 0.3})`
    ga.fillRect(0, y, 256, 1 + r() * 1.5)
    const w = Math.floor(100 + r() * 60)
    gb.fillStyle = `rgba(${w},${w},${w},${0.2 + r() * 0.3})`
    gb.fillRect(0, y, 256, 1)
  }
  brushed = { rough: tex(a, [2, 2]), bump: tex(b, [2, 2]) }
  return brushed
}

