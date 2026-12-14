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
