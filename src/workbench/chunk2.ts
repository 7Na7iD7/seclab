export const alertTimes = (res: Result | null) => {
  const out: Record<string, number[]> = {}
  res?.alerts.forEach((a) => (out[a.ids] ??= []).push(a.t))
  return out
}

export const insights = (res: Result, topo: Topology) => {
  const out: { tone: 'ok' | 'warn' | 'bad'; text: string }[] = []
  const has = (k: string) => topo.nodes.some((n) => n.kind === k)
  const hit = Object.keys(res.compromisedAt)
  if (res.leaked) out.push({ tone: 'bad', text: `داده نشت کرد (${res.leakedPackets} بسته). حداقل یک مسیر مستقیم از مهاجم به پایگاه داده یا حرکت جانبی بدون مانع وجود دارد.` })
  else out.push({ tone: 'ok', text: 'هیچ دادهٔ حساسی از شبکه خارج نشد.' })
  if (hit.length) out.push({ tone: 'bad', text: `دستگاه‌های نفوذشده: ${hit.map((id) => topo.nodes.find((n) => n.id === id)?.name ?? id).join('، ')}` })
  if (res.availability < 0.9) out.push({ tone: 'warn', text: `دسترس‌پذیری ${Math.round(res.availability * 100)}٪؛ سیل درخواست یا بستن بیش‌ازحد، کاربر مجاز را آسیب زده است.` })
  if (!has('fw')) out.push({ tone: 'warn', text: 'فایروالی در شبکه نیست؛ پویش و حدس رمز بدون مانع به هدف می‌رسند.' })
  if (has('fw') && !has('ids')) out.push({ tone: 'warn', text: `${KIND_LABEL.ids} ندارید؛ حمله‌ای که از پورت مجاز می‌گذرد دیده نمی‌شود.` })
  const open = topo.nodes.filter((n) => (n.kind === 'web' || n.kind === 'db') && n.vulnerable)
  if (open.length) out.push({ tone: 'warn', text: `${open.map((n) => n.name).join('، ')} آسیب‌پذیر است؛ اصلاح (وصله) لایهٔ دفاعی آخر است.` })
  return out
}

let ctx: AudioContext | null = null
let master: GainNode | null = null

const muted = () => {
  try {
    return localStorage.getItem('seclab-sound') === 'off'
  } catch {
    return false
  }
}

const ensure = () => {
  if (muted()) return null
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
    master = ctx.createGain()
    master.gain.value = 0.18
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const tone = (f: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) => {
  const c = ensure()
  if (!c || !master) return
  const o = c.createOscillator()
  const g = c.createGain()
  const t = c.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export const sfx = {
  start: () => (tone(520, 0.12, 'sine', 0.5), tone(780, 0.18, 'sine', 0.4, 0, 0.1)),
  ok: () => tone(880, 0.07, 'sine', 0.25),
  block: () => (tone(220, 0.16, 'square', 0.35, -120), tone(150, 0.2, 'sawtooth', 0.2, -60, 0.05)),
  alert: () => (tone(1040, 0.1, 'triangle', 0.4), tone(1040, 0.1, 'triangle', 0.4, 0, 0.16)),
  breach: () => (tone(110, 0.6, 'sawtooth', 0.55, -60), tone(82, 0.7, 'square', 0.35, -30, 0.05)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'sine', 0.4, 0, i * 0.11))
}

export const unlock = () => {
  ensure()
}

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { glowSprite, metal, plastic } from './materials'

export type DeviceState = { hit: boolean; sel: boolean; busy: number; alert: boolean }
export type Device = { group: THREE.Group; update: (t: number, s: DeviceState) => void; pick: THREE.Object3D[] }

const glow = (color: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: i, toneMapped: false })

const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2))

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = true
  o.receiveShadow = true
  return o
}

const bolt = (parent: THREE.Object3D, x: number, y: number, z: number, axis: 'y' | 'z' = 'y') => {
  const b = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), metal(0xaab4cc, { roughness: 0.3 }), x, y, z)
  if (axis === 'z') b.rotation.x = Math.PI / 2
  b.castShadow = false
  parent.add(b)
}

const base = (color: number, r = 1.5) => {
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(r, r * 1.1, 0.14, 56), metal(0x1b2447, { metalness: 0.8, roughness: 0.3 }), 0, 0.07, 0))
  g.add(mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.98, 0.1, 56), metal(0x232f5c), 0, 0.17, 0))
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.04, 12, 72), glow(color, 2.4))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.23
  g.add(ring)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    bolt(g, Math.cos(a) * r * 0.82, 0.23, Math.sin(a) * r * 0.82)
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(120,160,255,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35, color }))
  halo.scale.set(r * 4.6, r * 4.6, 1)
  halo.position.y = 0.2
  g.add(halo)
  return { g, ring, halo }
}

const aura = (r: number) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  )
  m.position.y = 1.4
  return m
}

const finish = (group: THREE.Group, ring: THREE.Mesh, halo: THREE.Sprite, accent: number, hitAura: THREE.Mesh, extra: (t: number, s: DeviceState) => void, pick: THREE.Object3D[]): Device => {
  group.add(hitAura)
  const ringMat = ring.material as THREE.MeshStandardMaterial
  const haloMat = halo.material as THREE.SpriteMaterial
  const auraMat = hitAura.material as THREE.MeshBasicMaterial
  const col = new THREE.Color(accent)
  const red = new THREE.Color(0xff2d55)
  const amber = new THREE.Color(0xffb020)
  const white = new THREE.Color(0xffffff)
  return {
    group,
    pick,
    update: (t, s) => {
      const c = s.hit ? red : s.alert ? amber : s.sel ? white : col
      ringMat.emissive.copy(c)
      ringMat.emissiveIntensity = s.hit ? 2.2 + Math.sin(t * 8) * 1.1 : s.sel ? 3.2 : 2.2 + s.busy * 1.2
      haloMat.color.copy(c)
      haloMat.opacity = s.hit ? 0.5 + Math.sin(t * 8) * 0.15 : s.sel ? 0.55 : 0.3 + s.busy * 0.2
      auraMat.opacity = s.hit ? 0.1 + (Math.sin(t * 6) + 1) * 0.06 : 0
      hitAura.scale.setScalar(1 + (s.hit ? Math.sin(t * 4) * 0.06 : 0))
      group.position.y = s.sel ? 0.12 + Math.sin(t * 3) * 0.04 : 0
      extra(t, s)
    }
  }
}

const globeTexture = () => {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#0a2a66'
  g.fillRect(0, 0, 512, 256)
  let s = 7
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 70; i++) {
    const x = r() * 512
    const y = 40 + r() * 170
    const w = 14 + r() * 40
    g.fillStyle = `rgba(40,150,255,${0.35 + r() * 0.4})`
    for (let k = 0; k < 14; k++) {
      g.beginPath()
      g.arc(x + (r() - 0.5) * w, y + (r() - 0.5) * w * 0.6, 3 + r() * 9, 0, 7)
      g.fill()
    }
  }
  g.fillStyle = 'rgba(180,230,255,.9)'
  for (let i = 0; i < 90; i++) g.fillRect(r() * 512, r() * 256, 2, 2)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

