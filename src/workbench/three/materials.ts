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
