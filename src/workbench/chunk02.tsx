  const q = INCIDENTS[qi % INCIDENTS.length]
  const truth = violated(q)
  const correct = pick.length === truth.length && truth.every((p) => pick.includes(p))

  return (
    <div className="bn">
      <Panel title="میز کار مثلث CIA" hint="درسنامهٔ ۱: هر رخداد یک یا چند ضلع محرمانگی، یکپارچگی و دسترس‌پذیری را نقض می‌کند" actions={<Badge tone={g.tone}>حفاظت کلی {fa(res.overall)}٪ — {g.label}</Badge>}>
        <div className="bn-stats">
          {PROPS.map((p) => (
            <Stat key={p.id} label={`${p.label} (${p.en})`} value={`${fa(res.prot[p.id])}٪`} tone={res.prot[p.id] >= 80 ? 'ok' : res.prot[p.id] >= 50 ? 'warn' : 'bad'} sub={`پایه ${fa(none.prot[p.id])}٪`} />
          ))}
          <Stat label="هزینهٔ کنترل‌ها" value={`${fa(spent)} واحد`} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">ستون‌ها سطح حفاظت هر ضلع‌اند؛ کره‌های قرمز رخدادهای انتخاب‌شده‌اند و به ضعیف‌ترین ضلع هدف می‌زنند</small>
        </div>
        <Triad3D orbs={orbs} prot={res.prot} dark={dark} view={view} />
      </Panel>

      <div className="bp-grid">
        <Panel title="دارایی و رخدادها" hint="دارایی را انتخاب کنید؛ وزن هر ضلع برای آن دارایی فرق دارد">
          <Select label="دارایی" value={aid} options={ASSETS.map((a) => ({ v: a.id, label: a.label }))} onChange={setAid} />
          <Callout kind="tip">
            {asset.blurb} وزن اهمیت: محرمانگی {fa(asset.weight.c)}، یکپارچگی {fa(asset.weight.i)}، دسترس‌پذیری {fa(asset.weight.a)}.
          </Callout>
          <div className="bn-flows">
            {INCIDENTS.map((x) => (
              <Toggle
                key={x.id}
                label={x.label}
                hint={`${x.story} نقض: ${violated(x).map((p) => PROPS.find((q) => q.id === p)?.label).join(' و ')}`}
                checked={inc.includes(x.id)}
                onChange={() => setInc((l) => flip(l, x.id))}
              />
            ))}
          </div>
        </Panel>

        <Panel title="کنترل‌های امنیتی" hint="هر کنترل به یک اصل طراحی برمی‌گردد و فقط رخدادهای هدفش را ضعیف می‌کند">
          <div className="bn-flows">
            {CONTROLS.map((c) => (
              <Toggle key={c.id} label={`${c.label} — ${fa(c.cost)}`} hint={`اصل: ${c.principle}`} checked={on.includes(c.id)} onChange={() => setOn((l) => flip(l, c.id))} />
            ))}
          </div>
          <Row gap={8}>
            <Btn onClick={() => setOn(CONTROLS.map((c) => c.id))}>همه</Btn>
            <Btn onClick={() => setOn([])}>پاک‌کردن</Btn>
          </Row>
          <Meter value={res.overall / 100} tone={g.tone} label="حفاظت کلی دارایی" right={`${fa(res.overall)}٪`} />
          <small className="mute">ضعیف‌ترین ضلع: {PROPS.find((p) => p.id === res.weakest)?.label}</small>
        </Panel>
      </div>

      <Panel title="کدام ضلع نقض شد؟" hint="رخداد را بخوانید و ضلع‌های نقض‌شده را انتخاب کنید">
        <Callout kind="tip" title={`${fa((qi % INCIDENTS.length) + 1)} از ${fa(INCIDENTS.length)} — ${q.label}`}>{q.story}</Callout>
        <Row gap={8}>
          {PROPS.map((p) => (
            <Btn key={p.id} active={pick.includes(p.id)} onClick={() => !shown && setPick((l) => flip(l, p.id))}>
              {p.label}
            </Btn>
          ))}
        </Row>
        <Row gap={8}>
          {!shown ? (
            <Btn
              kind="primary"
              disabled={!pick.length}
              onClick={() => {
                setShown(true)
                if (correct) setScore((s) => s + 1)
              }}
            >
              بررسی
            </Btn>
          ) : (
            <Btn
              kind="primary"
              onClick={() => {
                setQi((i) => i + 1)
                setPick([])
                setShown(false)
              }}
            >
              رخداد بعدی
            </Btn>
          )}
          <Badge tone="info">امتیاز {fa(score)}</Badge>
        </Row>
        {shown && (
          <Callout kind={correct ? 'tip' : 'warn'} title={correct ? 'درست' : 'نادرست'}>
            ضلع‌های نقض‌شده: {truth.map((p) => PROPS.find((x) => x.id === p)?.label).join(' و ')}. {PROPS.filter((p) => truth.includes(p.id)).map((p) => p.hint).join('؛ ')}.
          </Callout>
        )}
      </Panel>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { metal, glowSprite } from '../three/materials'

export type Item = { id: string; label: string; l0: number; i0: number; l: number; i: number; ale: number; ale0: number }

type Props = { items: Item[]; dark: boolean; view: 'iso' | 'top' | 'side' }

const heat = (score: number, light = 0.2, sat = 0.7) => {
  const c = new THREE.Color()
  c.setHSL(0.36 - 0.36 * Math.min(1, (score - 1) / 24), sat, light)
  return c
}

const cell = 2.3
const ARC = 24

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })

export default function Risk3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.items.map((x) => x.id).join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const hi = stage.quality === 'high'
    const world = (l: number, i: number) => new THREE.Vector3((l - 3) * cell, 0, (3 - i) * cell)
    const half = 2.5 * cell + 0.2

    const slab = new THREE.Mesh(new RoundedBoxGeometry(half * 2 + 1.2, 0.22, half * 2 + 1.2, 4, 0.1), metal(0x1b2547, { roughness: 0.5 }))
    slab.position.y = -0.04
    slab.receiveShadow = true
    scene.add(slab)

    const tileGeo = new RoundedBoxGeometry(cell - 0.14, 0.3, cell - 0.14, 3, 0.07)
    for (let l = 1; l <= 5; l++)
      for (let i = 1; i <= 5; i++) {
        const s = l * i
        const m = new THREE.MeshPhysicalMaterial({ color: heat(s, 0.17, 0.6), metalness: 0.25, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.45, emissive: heat(s, 0.14, 0.7), emissiveIntensity: 0.05 })
        const t = new THREE.Mesh(tileGeo, m)
        t.position.copy(world(l, i)).setY(0.2)
        t.receiveShadow = true
        scene.add(t)
        const n = makeLabel(String(s), '#ffffff', 0.34)
        n.position.copy(world(l, i)).add(new THREE.Vector3(0.62, 0.45, 0.62))
        ;(n.material as THREE.SpriteMaterial).opacity = 0.5
        scene.add(n)
      }

    const railMat = metal(0x8aa0e6, { roughness: 0.3 })
    const rail = (len: number, x: number, z: number, rot: number) => {
      const r = new THREE.Mesh(new RoundedBoxGeometry(len, 0.14, 0.14, 2, 0.05), railMat)
      r.position.set(x, 0.42, z)
      r.rotation.y = rot
      scene.add(r)
    }
    rail(half * 2, 0, half, 0)
    rail(half * 2, 0, -half, 0)
    rail(half * 2, half, 0, Math.PI / 2)
    rail(half * 2, -half, 0, Math.PI / 2)
    ;[
      [half, half],
      [half, -half],
      [-half, half],
      [-half, -half]
    ].forEach(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 16), railMat)
      post.position.set(x, 0.55, z)
      post.castShadow = true
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7fc1ff, toneMapped: false }))
      cap.position.set(x, 1.2, z)
      scene.add(post, cap)
    })

    for (let k = 1; k <= 5; k++) {
      const a = makeLabel(String(k), '#9fb3ff', 0.55)
      a.position.set((k - 3) * cell, 0.55, half + 0.9)
      const b = makeLabel(String(k), '#9fb3ff', 0.55)
      b.position.set(-half - 0.9, 0.55, (3 - k) * cell)
      scene.add(a, b)
    }
    const axL = makeLabel('احتمال ←', '#9fb3ff', 0.95)
    axL.position.set(0, 0.6, half + 2.2)
    scene.add(axL)
    const axI = makeLabel('پیامد ↑', '#9fb3ff', 0.95)
    axI.position.set(-half - 2.2, 0.6, 0)
    scene.add(axI)

    const glassMat = () =>
      hi
        ? new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, metalness: 0, roughness: 0.04, transmission: 0.95, thickness: 1.4, ior: 1.4, transparent: true, opacity: 1, clearcoat: 1, envMapIntensity: 1.4, attenuationColor: new THREE.Color(0x7fb0ff), attenuationDistance: 3 })
        : new THREE.MeshPhysicalMaterial({ color: 0x5f7fc0, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.2, clearcoat: 0.6, envMapIntensity: 0.7, depthWrite: false })

