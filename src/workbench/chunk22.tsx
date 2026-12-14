            >
              سارا لینک مهاجم را باز می‌کند (CSRF)
            </Btn>
            {victim && (
              <div className="bp-res">
                <b>{victim.title}</b>
                {victim.effects.length === 0 && <small className="mute">اثر اسکریپتی دیده نشد.</small>}
                {victim.effects.map((e, i) => (
                  <div key={i} className={'kit-row ' + (e.kind === 'cookie' || e.kind === 'alert' || e.kind === 'exec' ? 'fail' : 'block')}>
                    <span>{e.text}</span>
                  </div>
                ))}
                {victim.note && <pre className="bp-pre mono">{victim.note}</pre>}
              </div>
            )}
            <KV k="ایمیل فعلی سارا" v={<Mono>{st.current.emails.sara}</Mono>} tone={st.current.emails.sara === 'sara@uni.example' ? undefined : 'bad'} />
            <KV k="سرور مهاجم (دریافتی‌ها)" v={st.current.leaked.length ? <Mono wrap>{st.current.leaked.join('\n')}</Mono> : 'چیزی نرسیده'} tone={st.current.leaked.length ? 'bad' : undefined} />
          </Stack>
        </Panel>

        <Panel title="آزمون نفوذ خودکار" hint="همهٔ حمله‌ها را روی پیکربندی فعلی اجرا می‌کند">
          <Stack gap={12}>
            <Btn kind="primary" onClick={() => setSuite(runSuite(cfg))}>اجرای آزمون</Btn>
            {suite && (
              <>
                <Table head={['هدف مهاجم', 'نتیجه']} rows={GOALS.map((g) => [g.label, <Badge key={g.id} tone={suite[g.id] ? 'bad' : 'ok'}>{suite[g.id] ? 'حمله موفق' : 'مسدود شد'}</Badge>])} />
                <Meter value={GOALS.filter((g) => !suite[g.id]).length / GOALS.length} tone={GOALS.every((g) => !suite[g.id]) ? 'ok' : 'warn'} label="حمله‌های مسدودشده" right={`${fa(GOALS.filter((g) => !suite[g.id]).length)} از ${fa(GOALS.length)}`} />
              </>
            )}
            <Callout kind="tip">هیچ وصله‌ای تنها کافی نیست؛ با روشن‌کردن یکی‌یکی ببینید هر حمله به کدام وصله وابسته است. XSS مثلاً با کدگذاری، CSP یا HttpOnly هر کدام به شکلی خنثی می‌شود.</Callout>
          </Stack>
        </Panel>
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { serverDevice } from '../three/devices'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { metal, plastic } from '../three/materials'

type Props = { names: string[]; times: number[]; elapsed: number; dark: boolean; view: 'iso' | 'top' | 'side' }

const emi = (c: number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false })

export default function Vault3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.names.join('|')

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const n = ref.current.names.length
    const cols = 6
    const pos = (i: number) => new THREE.Vector3(-4 + (i % cols) * 3.2 + 3, 0, -3.2 + Math.floor(i / cols) * 6.4)

    const rig = new THREE.Group()
    rig.position.set(-12.5, 0, 0)
    const rackDev = serverDevice(0xff3358, 6, 'web')
    rackDev.group.rotation.y = Math.PI / 2
    rackDev.group.scale.setScalar(1.15)
    rig.add(rackDev.group)
    const fans: THREE.Mesh[] = []
    const rl = makeLabel('دستگاه شکستن گذرواژه', '#ff8aa0')
    rl.position.set(0, 5, 0)
    rig.add(rl)
    scene.add(rig)

    type V = { g: THREE.Group; door: THREE.Group; ring: THREE.Mesh; wheel: THREE.Group; led: THREE.MeshStandardMaterial; label: ReturnType<typeof makeLabel>; sparks: THREE.Points; open: number; boom: number }
    const vs: V[] = ref.current.names.map((name, i) => {
      const g = new THREE.Group()
      g.position.copy(pos(i))
      const rb = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r)
      const plinth = new THREE.Mesh(rb(2.5, 0.22, 2.5, 0.05), metal(0x1b2447))
      plinth.position.y = 0.11
      plinth.receiveShadow = true
      g.add(plinth)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.04, 2.55), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x35d49a, emissiveIntensity: 1.4, toneMapped: false }))
      strip.position.y = 0.04
      g.add(strip)
      const body = new THREE.Mesh(rb(2.2, 2.4, 2.2, 0.12), metal(0x3a4a8c))
      body.position.y = 1.43
      body.castShadow = true
      g.add(body)
      for (const [x, y] of [[-0.95, 0.4], [-0.95, 2.4], [0.95, 0.4], [0.95, 2.4]]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), metal(0xc2cbe6, { roughness: 0.25 }))
        bolt.rotation.x = Math.PI / 2
        bolt.position.set(x, y + 0.1, 1.12)
        g.add(bolt)
      }
      const door = new THREE.Group()
      door.position.set(-1.0, 1.43, 1.12)
      const panel = new THREE.Mesh(rb(2.0, 2.15, 0.14, 0.07), metal(0x5566aa, { roughness: 0.3 }))
      panel.position.x = 1.0
      panel.castShadow = true
      door.add(panel)
      for (let h = 0; h < 2; h++) {
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12), metal(0xaab4d4))
        hinge.position.set(-0.02, h ? 0.7 : -0.7, 0.02)
        door.add(hinge)
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 12, 48), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x35d49a, emissiveIntensity: 2.4, toneMapped: false }))
      ring.position.set(1.0, 0.1, 0.12)
      door.add(ring)
      const wheel = new THREE.Group()
      wheel.position.set(1.0, 0.1, 0.16)
      for (let k = 0; k < 6; k++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), metal(0xd6dcf2, { roughness: 0.2 }))
        spoke.rotation.z = (k / 6) * Math.PI
        wheel.add(spoke)
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), metal(0xd6dcf2))
        knob.position.set(Math.cos((k / 6) * Math.PI * 2) * 0.45, Math.sin((k / 6) * Math.PI * 2) * 0.45, 0)
        wheel.add(knob)
      }
      wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), metal(0xaab4d4)).rotateX(Math.PI / 2))
      door.add(wheel)
      const pad = new THREE.Mesh(rb(0.5, 0.7, 0.05, 0.02), plastic(0x0b1020))
      pad.position.set(1.6, 0.1, 0.1)
      door.add(pad)
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x35d49a, emissiveIntensity: 2.5, toneMapped: false }))
      led.position.set(1.6, 0.32, 0.14)
      door.add(led)
      const ledMat = led.material as THREE.MeshStandardMaterial
      const wheelRef = wheel
      g.add(door)
      const label = makeLabel(name, '#e8eefc', 0.9)
      label.position.set(0, 3.7, 0)
      g.add(label)
      const sg = new THREE.BufferGeometry()
      const arr = new Float32Array(60 * 3)
      for (let k = 0; k < 60; k++) arr.set([(Math.random() - 0.5) * 1.6, Math.random() * 2, (Math.random() - 0.5) * 1.6], k * 3)
      sg.setAttribute('position', new THREE.BufferAttribute(arr, 3))
      const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xff5a7a, size: 0.12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      sparks.position.y = 2.4
      g.add(sparks)
      scene.add(g)
      return { g, door, ring, wheel: wheelRef, led: ledMat, label, sparks, open: 0, boom: 0 }
    })

    const bead = new THREE.SphereGeometry(0.09, 8, 8)
    const beads = Array.from({ length: 40 }, () => {
      const m = new THREE.Mesh(bead, new THREE.MeshBasicMaterial({ color: 0xff7a95, toneMapped: false }))
      scene.add(m)
      return m
    })
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), beamMat)
    scene.add(beam)

    let lastView = ''
    const up = new THREE.Vector3(0, 1, 0)
    const off = stage.onFrame((t, dt) => {
      const p = ref.current
      if (p.view !== lastView) {
        lastView = p.view
        stage.view(p.view)
        stage.camera.position.multiplyScalar(1.05)
        stage.controls.update()
      }
      let target = -1
      let best = Infinity
      vs.forEach((v, i) => {
        const T = p.times[i]
        const cracked = T <= p.elapsed
        if (!cracked && T < best) {
          best = T
          target = i
        }
        const goal = cracked ? 1 : 0
        v.open += (goal - v.open) * Math.min(1, dt * 3)
        if (cracked && v.boom === 0) v.boom = 0.001
        if (!cracked) v.boom = 0
        if (v.boom > 0) v.boom += dt
        v.door.rotation.y = -v.open * 1.9
        v.wheel.rotation.z = i === target ? t * 6 : v.open * 3
        v.led.emissive.set(cracked ? 0xff3d6b : i === target ? 0xffc247 : 0x35d49a)
        const rm = v.ring.material as THREE.MeshStandardMaterial
        rm.emissive.set(cracked ? 0xff3d6b : 0x35d49a)
        rm.emissiveIntensity = cracked ? 2.5 + Math.sin(t * 8) : 2.4
        v.label.setText(p.names[i], cracked ? '#ff6a86' : '#e8eefc')
        const sm = v.sparks.material as THREE.PointsMaterial
        sm.opacity = cracked ? Math.max(0, 0.9 - v.boom * 0.25) : 0
        v.sparks.position.y = 2.4 + Math.min(3, v.boom * 1.5)
      })
      const hasTarget = target >= 0 && p.elapsed > 0
      beam.visible = hasTarget
      beads.forEach((b) => (b.visible = hasTarget))
      if (hasTarget) {
        const a = new THREE.Vector3(rig.position.x + 1.2, 2.3, 0)
        const b = pos(target).setY(1.5)
        beam.position.copy(a).lerp(b, 0.5)
        beam.scale.set(1, a.distanceTo(b), 1)
        beam.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
        beads.forEach((m, k) => {
