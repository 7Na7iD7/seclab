              <span>✕ بستهٔ ردشده</span>
            </div>
            <div className="bn-play">
              <Btn kind="primary" onClick={run}>
                ▶ اجرای سناریو
              </Btn>
              <Btn small disabled={!res} onClick={() => (cursor >= TICKS + 2 ? (setCursor(0), setPlaying(true)) : setPlaying(!playing))}>
                {playing ? '⏸ مکث' : '⏯ ادامه'}
              </Btn>
              <input type="range" min={0} max={TICKS + 2} step={0.1} value={Math.min(cursor, TICKS + 2)} disabled={!res} onChange={(e) => (setPlaying(false), setCursor(parseFloat(e.target.value)))} aria-label="زمان" />
              <span className="mono bn-t">گام {fa(Math.min(TICKS, Math.floor(cursor)))} / {fa(TICKS)}</span>
              <Seg value={speed} onChange={setSpeed} options={[{ v: 0.5, label: '½×' }, { v: 1, label: '۱×' }, { v: 2, label: '۲×' }, { v: 4, label: '۴×' }]} />
            </div>
          </div>
          <div className="bn-side">
            <Panel title={selected ? `تنظیمات: ${selected.name}` : 'تنظیمات دستگاه'}>
              <Inspector node={selected} topo={topo} onChange={change} onRemove={remove} />
            </Panel>
            <Panel title="جریان‌های سناریو" hint="هر مورد را می‌توان خاموش کرد">
              <div className="bn-flows">
                {flows.map((f) => (
                  <Toggle key={f.id} label={f.label} hint={`${FLOW_LABEL[f.kind]} · ${fa(f.rate)} بسته در گام`} checked={f.enabled} onChange={(v) => setFlows(flows.map((x) => (x.id === f.id ? { ...x, enabled: v } : x)))} />
                ))}
                {flows.length === 0 && <Callout kind="warn">جریانی نیست. دستگاه‌های لازم (کاربر، مهاجم، وب‌سرور، پایگاه داده) را اضافه و «بازسازی سناریو» را بزنید.</Callout>}
              </div>
            </Panel>
          </div>
        </div>
      </Panel>
      {res && tips.length > 0 && (
        <Panel title="تحلیل خودکار" hint="برداشت موتور از نتیجهٔ همین اجرا">
          <div className="bn-flows">
            {tips.map((t, i) => (
              <Callout key={i} kind={t.tone === 'ok' ? 'tip' : 'warn'}>
                {t.text}
              </Callout>
            ))}
          </div>
        </Panel>
      )}
      <Panel title="گزارش">
        <Report topo={topo} flows={flows} res={res} cursor={cursor} stale={stale} />
      </Panel>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel } from '../three/labels'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RESOURCES, USERS, type Cell } from '@/core/access'

export type Attempt = { key: number; res: string; allow: boolean }

type Props = { sel: string; cells: Record<string, Cell>; attempt: Attempt; onSelect: (id: string) => void; onTry: (id: string) => void; dark: boolean; view: 'iso' | 'top' | 'side' }

const ROLE_COL: Record<string, number> = { student: 0x4aa8ff, teacher: 0x35d49a, registrar: 0xffb020, admin: 0xb06bff, intern: 0xff7a95 }
const LABEL_COL = [0, 0x35d49a, 0xffb020, 0xff4d6d]

const roomPos = (i: number) => new THREE.Vector3(-9 + (i % 4) * 6, 0, -4 + Math.floor(i / 4) * -6.5 + 3)
const lobby = (i: number) => new THREE.Vector3(-9 + i * 3, 0, 8)

export default function Campus3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const rooms = RESOURCES.map((r, i) => {
      const g = new THREE.Group()
      g.position.copy(roomPos(i))
      const col = LABEL_COL[r.label]
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 4.6), new THREE.MeshStandardMaterial({ color: 0x1a2550, metalness: 0.6, roughness: 0.4 }))
      floor.position.y = 0.1
      floor.receiveShadow = true
      g.add(floor)
      const rim = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.06, 4.7), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 1.2, toneMapped: false }))
      rim.position.y = 0.03
      g.add(rim)
      const wm = new THREE.MeshStandardMaterial({ color: 0x34437e, metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.88 })
      const mkWall = (w: number, d: number, x: number, z: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), wm)
        m.position.set(x, 1.6, z)
        m.castShadow = true
        g.add(m)
      }
      mkWall(4.6, 0.2, 0, -2.3)
      mkWall(0.2, 4.6, -2.3, 0)
      mkWall(0.2, 4.6, 2.3, 0)
      mkWall(1.4, 0.2, -1.6, 2.3)
      mkWall(1.4, 0.2, 1.6, 2.3)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.2), wm)
      lintel.position.set(0, 2.65, 2.3)
      g.add(lintel)
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
      door.position.set(0, 1.2, 2.3)
      g.add(door)
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2, toneMapped: false }))
      core.position.y = 1.4
      g.add(core)
      const warn = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 8, 40), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb020, emissiveIntensity: 3, toneMapped: false }))
      warn.rotation.x = Math.PI / 2
      warn.position.set(0, 0.35, 3.3)
      g.add(warn)
      const prop = new THREE.Group()
      const pm = new THREE.MeshPhysicalMaterial({ color: 0x8794c8, metalness: 0.7, roughness: 0.3 })
      if (r.kind === 'transcript' || r.kind === 'grades') {
        for (let k = 0; k < 4; k++) {
          const sh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.9), pm)
          sh.position.set(-0.9 + (k % 2) * 1.8, 0.7 + Math.floor(k / 2) * 0.7, -1.5)
          prop.add(sh)
        }
        for (let k = 0; k < 9; k++) {
          const folder = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: [0x4aa8ff, 0x35d49a, 0xffb020][k % 3], roughness: 0.6 }))
          folder.position.set(-1.4 + (k % 3) * 0.3, 1.0 + Math.floor(k / 3) * 0.7 - 0.05, -1.5)
          prop.add(folder)
        }
      } else if (r.kind === 'exam' || r.kind === 'payroll') {
        const safe = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 1.2, 3, 0.08), pm)
        safe.position.set(0, 0.95, -1.3)
        prop.add(safe)
        const dial = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2, toneMapped: false }))
        dial.position.set(0, 1.0, -0.68)
        prop.add(dial)
      } else {
        for (let k = 0; k < 3; k++) {
          const rack = new THREE.Mesh(new RoundedBoxGeometry(0.7, 2.0, 0.8, 3, 0.05), pm)
          rack.position.set(-1.2 + k * 1.2, 1.2, -1.5)
          prop.add(rack)
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 2.4, toneMapped: false }))
          led.position.set(-1.2 + k * 1.2, 1.5, -1.08)
          prop.add(led)
        }
      }
      g.add(prop)
      const label = makeLabel(r.title, '#e8eefc', 0.8)
      label.position.set(0, 4.2, 0)
      g.add(label)
      g.traverse((o) => (o.userData.room = r.id))
      scene.add(g)
      return { id: r.id, g, door, core, warn, label }
    })

    const people = USERS.map((u, i) => {
      const g = new THREE.Group()
      g.position.copy(lobby(i))
      const c = ROLE_COL[u.role]
      const skin = new THREE.MeshStandardMaterial({ color: 0xf0cfb8, roughness: 0.6 })
      const cloth = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, metalness: 0.1, clearcoat: 0.3, emissive: c, emissiveIntensity: 0.18 })
      const dark = new THREE.MeshStandardMaterial({ color: 0x1b2040, roughness: 0.7 })
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.7, 6, 16), cloth)
      body.position.y = 1.45
      body.castShadow = true
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), skin)
      head.position.y = 2.28
      head.castShadow = true
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.38), dark)
      hair.position.y = 2.31
      const mkLimb = (x: number, y: number, len: number, m: THREE.Material) => {
        const pivot = new THREE.Group()
        pivot.position.set(x, y, 0)
        const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, len, 4, 10), m)
        l.position.y = -len / 2 - 0.1
        l.castShadow = true
        pivot.add(l)
        return pivot
      }
      const armL = mkLimb(-0.46, 1.78, 0.55, cloth)
      const armR = mkLimb(0.46, 1.78, 0.55, cloth)
      const legL = mkLimb(-0.17, 1.05, 0.7, dark)
      const legR = mkLimb(0.17, 1.05, 0.7, dark)
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 2, toneMapped: false }))
      badge.position.set(0.15, 1.7, 0.33)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 32), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 2, toneMapped: false }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.12
      g.add(body, head, hair, armL, armR, legL, legR, badge, ring)
      const label = makeLabel(u.name, '#ffffff', 0.7)
      label.position.set(0, 3.2, 0)
      g.add(label)
      g.traverse((o) => (o.userData.user = u.id))
      scene.add(g)
      return { id: u.id, g, body, ring, limbs: [armL, armR, legL, legR], label, home: lobby(i), walk: null as null | { t0: number; to: THREE.Vector3; allow: boolean } }
    })

    const flash = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff3d6b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    flash.rotation.x = -Math.PI / 2
    scene.add(flash)
    const cap = makeLabel('', '#ffffff', 1)
    cap.position.set(0, 7.5, 6)
    scene.add(cap)

