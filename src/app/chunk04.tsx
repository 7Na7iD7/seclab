            ))}
          </div>
          <span className="sp" />
          <span className="mute">
            {fa(idx + 1)} از {fa(items.length)}
          </span>
          <Btn kind="primary" onClick={() => to(idx + 1)} disabled={idx === last}>
            بعدی ←
          </Btn>
        </div>
      </div>
      <NotesPanel id={noteKey(n, cur)} suggested={suggestedNotes(ch, cur)} title={itemTitle(ch, cur)} />
      {focus && <PresentBar idx={idx} total={items.length} onPrev={() => to(idx - 1)} onNext={() => to(idx + 1)} onExit={toggleFocus} onPresenter={openPresenter} />}
      <Laser />
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { CATS, GLOSSARY } from '@/content/glossary'
import { norm } from '@/lib/search'
import { fa } from '@/lib/format'
import { Badge, Field, Seg } from '@/ui'

export default function GlossaryPage({ q0 }: { q0: string }) {
  const [q, setQ] = useState(q0)
  const [cat, setCat] = useState('همه')
  useEffect(() => setQ(q0), [q0])
  const list = useMemo(() => {
    const k = norm(q.trim())
    return GLOSSARY.filter((g) => (cat === 'همه' || g.c === cat) && (!k || norm(g.t + ' ' + g.full + ' ' + g.d).includes(k)))
  }, [q, cat])
  return (
    <>
      <div className="sec-h" style={{ marginTop: 6 }}>
        <h2>واژه‌نامه و مخفف‌ها</h2>
        <span>{fa(list.length)} مورد</span>
      </div>
      <div className="gl-bar">
        <Field value={q} onChange={setQ} placeholder="جستجوی واژه، مخفف یا تعریف…" />
        <Seg value={cat} onChange={setCat} options={[{ v: 'همه', label: 'همه' }, ...CATS.map((c) => ({ v: c, label: c }))]} />
      </div>
      <div className="gl-grid">
        {list.map((g) => (
          <article className="gl-card" key={g.t}>
            <h4>
              <span>{g.t}</span>
              <Badge>{g.c}</Badge>
            </h4>
            <em>{g.full}</em>
            <p>{g.d}</p>
          </article>
        ))}
      </div>
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { glowSprite } from '@/workbench/three/materials'

type Role = { id: string; name: string; role: string; color: string }

const ROLES: Role[] = [
  { id: 'alice', name: 'Alice', role: 'فرستنده', color: '#5ee1ff' },
  { id: 'bob', name: 'Bob', role: 'گیرنده', color: '#3ddc97' },
  { id: 'eve', name: 'Eve', role: 'شنودگر', color: '#ffb84d' },
  { id: 'mallory', name: 'Mallory', role: 'مهاجم فعال', color: '#ff5d73' },
  { id: 'trudy', name: 'Trudy', role: 'نفوذی', color: '#8b7cff' }
]

const canvasTex = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { c, g: c.getContext('2d')!, t }
}

const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase()

const keyboardTex = () => {
  const { c, g, t } = canvasTex(512, 256)
  g.fillStyle = '#16181e'
  g.fillRect(0, 0, 512, 256)
  const rows = [14, 14, 13, 12, 8]
  rows.forEach((n, r) => {
    const kw = 512 / 15.2
    const x0 = (512 - n * kw) / 2
    for (let i = 0; i < n; i++) {
      const w = r === 4 && i === 3 ? kw * 3.4 : kw - 5
      g.fillStyle = '#2a2d36'
      g.beginPath()
      g.roundRect(x0 + i * kw + 2, 12 + r * 46, w, 38, 6)
      g.fill()
      g.fillStyle = 'rgba(255,255,255,.07)'
      g.fillRect(x0 + i * kw + 6, 14 + r * 46, w - 8, 3)
    }
  })
  void c
  return t
}

const metalMat = (color: number, rough = 0.35, met = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: met, envMapIntensity: 1 })

const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r)

const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = shadow
  m.receiveShadow = true
  parent.add(m)
  return m
}

const desk = (dark: boolean) => {
  const g = new THREE.Group()
  const top = new THREE.MeshStandardMaterial({ color: dark ? 0x23262e : 0xc9ced8, roughness: 0.55, metalness: 0.15 })
  add(g, rbox(4.2, 0.12, 2.4, 0.05), top, 0, 1.3, 0)
  const leg = metalMat(0x8a90a0, 0.4, 0.9)
  for (const x of [-1.9, 1.9])
    for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.28, 12), leg, x, 0.64, z)
  add(g, rbox(3.9, 0.05, 0.06, 0.02), leg, 0, 0.45, -1)
  return g
}

const laptop = (draw: (g: CanvasRenderingContext2D, t: number, w: number, h: number) => void, kb: THREE.Texture) => {
  const g = new THREE.Group()
  const alu = metalMat(0xb7bcc7, 0.32, 0.95)
  add(g, rbox(2.3, 0.09, 1.55, 0.04), alu, 0, 0.045, 0)
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.98), new THREE.MeshStandardMaterial({ map: kb, roughness: 0.6, metalness: 0.2 }))
  keys.rotation.x = -Math.PI / 2
  keys.position.set(0, 0.092, -0.17)
  g.add(keys)
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.46), new THREE.MeshStandardMaterial({ color: 0xa4a9b5, roughness: 0.25, metalness: 0.9 }))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, 0.092, 0.5)
  g.add(pad)
  const hinge = new THREE.Group()
  hinge.position.set(0, 0.09, -0.74)
  hinge.rotation.x = -0.28
  g.add(hinge)
  add(hinge, rbox(2.3, 1.5, 0.06, 0.04), alu, 0, 0.75, 0)
  const { c, g: ctx, t } = canvasTex(640, 400)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.34), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
  scr.position.set(0, 0.75, 0.034)
  hinge.add(scr)
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ color: 0x07080b }))
  bezel.position.set(0, 0.75, 0.032)
  hinge.add(bezel)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('rgba(255,255,255,1)'), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }))
  glow.scale.set(5, 3.6, 1)
  glow.position.set(0, 0.8, 0.5)
  hinge.add(glow)
  let last = -1
  const tick = (time: number) => {
    const k = Math.floor(time * 4)
    if (k === last) return
    last = k
    draw(ctx, time, c.width, c.height)
    t.needsUpdate = true
  }
  return { g, tick, glow }
}

