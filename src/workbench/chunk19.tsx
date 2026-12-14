  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const attack = ATTACKS.find((a) => a.id === aid)!
  const ev = useMemo(() => evaluate(attack, on), [attack, on])
  const spent = CONTROLS.filter((c) => on.includes(c.id)).reduce((s, c) => s + c.cost, 0)
  const best = useMemo(() => recommend(attack, budget), [attack, budget])
  const gates = useMemo(() => ev.stages.map((s) => ({ id: s.id, label: s.label, block: s.block })), [ev])
  const toggle = (id: string) => setOn((x) => (x.includes(id) ? x.filter((k) => k !== id) : [...x, id]))
  const o = OUT[ev.outcome]
  const gateKey = gates.map((g) => Math.round(g.block * 100)).join('-')

  return (
    <div className="bn">
      <Panel title="میز کار زنجیرهٔ حمله و بدافزار" hint="درسنامهٔ ۳: هر حمله چند مرحله دارد؛ دفاع در هر مرحله می‌تواند زنجیره را بشکند" actions={<Badge tone={o.tone}>{o.label}</Badge>}>
        <div className="bn-stats">
          <Stat label="احتمال موفقیت حمله" value={`${fa(Math.round(ev.success * 100))}٪`} tone={ev.success < 0.15 ? 'ok' : ev.success < 0.5 ? 'warn' : 'bad'} />
          <Stat label="احتمال کشف" value={`${fa(Math.round(ev.detect * 100))}٪`} tone={ev.detect > 0.5 ? 'ok' : 'mute'} />
          <Stat label="متوقف‌شده در" value={ev.stoppedAt ? ev.stages.find((s) => s.id === ev.stoppedAt)?.label : 'هیچ مرحله‌ای'} tone={ev.stoppedAt ? 'ok' : 'bad'} />
          <Stat label="هزینهٔ دفاع" value={`${fa(spent)} واحد`} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <Btn small onClick={() => setReplay((n) => n + 1)}>پخش دوباره</Btn>
          <small className="mute">گیت‌ها مراحل حمله‌اند؛ رنگ سبز یعنی بیشتر مسدود می‌کند و بستهٔ قرمز در گیت قوی متلاشی می‌شود</small>
        </div>
        <Chain3D key={aid + replay} gates={gates} attackId={aid + gateKey} dark={dark} view={view} replay={replay} />
      </Panel>

      <div className="bp-grid">
        <Panel title="سناریوی حمله">
          <Seg value={aid} onChange={(v) => setAid(v)} options={ATTACKS.map((a) => ({ v: a.id, label: a.label }))} />
          <Callout kind="tip" title={attack.family}>
            {attack.blurb} <b>خسارت:</b> {attack.damage}.
          </Callout>
          <Table
            head={['مرحله', 'نشانه‌های حمله', 'مسدود', 'عبور تجمعی']}
            rows={ev.stages.map((s) => [
              s.label,
              s.tags.length ? s.tags.map((t) => TAG_FA[t] ?? t).join('، ') : 'ندارد',
              <Badge key="b" tone={s.block >= 0.5 ? 'ok' : s.block > 0 ? 'warn' : 'mute'}>{fa(Math.round(s.block * 100))}٪</Badge>,
              `${fa(Math.round(s.reach * 100))}٪`
            ])}
          />
        </Panel>

        <Panel title="کنترل‌های دفاعی" hint="هر کنترل فقط نشانه‌های هدفش را می‌بندد">
          <div className="bn-flows">
            {CONTROLS.map((c) => (
              <Toggle key={c.id} label={`${c.label} — ${fa(c.cost)}`} hint={c.note} checked={on.includes(c.id)} onChange={() => toggle(c.id)} />
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="بهینه‌ساز دفاع" hint="با بودجهٔ داده‌شده بهترین ترکیب کنترل‌ها برای همین حمله پیدا می‌شود">
        <Slider label="بودجه" value={budget} min={0} max={300} step={5} onChange={setBudget} format={(v) => `${fa(v)} واحد`} />
        <Meter value={1 - best.success} tone="ok" label="کاهش احتمال موفقیت" right={`${fa(Math.round((1 - best.success) * 100))}٪`} />
        <div className="bn-flows">
          {best.ids.length === 0 ? <small className="mute">با این بودجه کنترل مفیدی خریده نمی‌شود.</small> : best.ids.map((id) => <Badge key={id} tone="ok">{CONTROLS.find((c) => c.id === id)?.label}</Badge>)}
        </div>
        <Row gap={8}>
          <Btn kind="primary" onClick={() => setOn(best.ids)}>اعمال پیشنهاد (هزینه {fa(best.cost)})</Btn>
          <Btn onClick={() => setOn([])}>پاک‌کردن</Btn>
        </Row>
      </Panel>

      <Panel title="انواع بدافزار در یک نگاه" hint="تفاوت‌ها در نحوهٔ پخش و نیاز به کمک کاربر است">
        <Table
          head={['نوع', 'نحوهٔ پخش', 'نیاز به کاربر', 'نیاز به میزبان', 'هدف']}
          rows={MALWARE.map((m) => [m.name, m.spread, m.needsUser ? 'بله' : 'خیر', m.needsHost ? 'بله' : 'خیر', m.goal])}
        />
        <Callout kind="tip">یک دفاع تکی کم‌تر کافی است. وقتی چند لایه در مراحل مختلف زنجیره قرار می‌گیرند، شکستن حتی یک حلقه کل حمله را متوقف می‌کند.</Callout>
      </Panel>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Stage } from '../three/stage'
import { makeLabel, type Label } from '../three/labels'
import { attackerDevice, clientDevice, serverDevice, type Device } from '../three/devices'
import { PATCH_KEYS, isOn, type Config, type PatchKey } from '@/core/portal'
import { POS, gx, SPEED } from './journey'

export type Shot = { id: number; pts: string[]; color: number; die?: string; delay?: number; text?: string }

type Props = { cfg: Config; shots: Shot[]; breached: boolean; dark: boolean; view: 'iso' | 'top' | 'side' }

const SHORT: Record<PatchKey, string> = {
  parameterized: 'پرس‌وجوی پارامتری',
  genericErrors: 'خطای عمومی',
  ownerCheck: 'بررسی مالکیت',
  encodeOutput: 'کدگذاری خروجی',
  csp: 'CSP',
  httpOnly: 'HttpOnly',
  sameSite: 'SameSite',
  csrfToken: 'توکن CSRF'
}

const POINTS: Record<string, THREE.Vector3> = Object.fromEntries(Object.entries(POS).map(([k, v]) => [k, new THREE.Vector3(...v)]))

type Gate = { key: PatchKey; group: THREE.Group; field: THREE.Mesh; pil: THREE.Mesh[]; label: Label; flash: number }

type Pk = { m: THREE.Mesh; trail: THREE.Mesh[]; pts: THREE.Vector3[]; seg: number; dist: number; die: number; color: number; start: number; done: boolean; text?: string }

export default function Journey3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const devs: Device[] = []
    const place = (d: Device, name: string, x: number, z: number, rot = 0, c = '#e8eefc') => {
      d.group.position.set(x, 0, z)
      d.group.rotation.y = rot
      const l = makeLabel(name, c)
      l.position.set(0, 4.3, 0)
      d.group.add(l)
      scene.add(d.group)
      devs.push(d)
      return l
    }
    place(attackerDevice(), 'مهاجم (رضا)', -14.5, 0, Math.PI / 2, '#ff8aa0')
    const srv = serverDevice(0x3d8bff, 5, 'web')
    place(srv, 'سرور پرتال', 10, 0, -Math.PI / 2)
    place(serverDevice(0xb06bff, 6, 'db'), 'پایگاه داده', 15, 0, -Math.PI / 2)
    place(clientDevice(), 'سارا (قربانی)', 3, -8)
    place(serverDevice(0xff3358, 4, 'web'), 'سایت مهاجم', -4, 8)
    place(serverDevice(0xff8a2b, 3, 'db'), 'سرور جمع‌آوری مهاجم', -14.5, 8)

    const road = new THREE.Mesh(new THREE.BoxGeometry(31, 0.04, 1.2), new THREE.MeshStandardMaterial({ color: 0x1d2a55, emissive: 0x2c4bd1, emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.4 }))
    road.position.set(0.5, 0.05, 0)
    scene.add(road)
    const roadGlow = new THREE.Mesh(new THREE.BoxGeometry(31, 0.02, 2.6), new THREE.MeshBasicMaterial({ color: 0x3d6bff, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    roadGlow.position.set(0.5, 0.07, 0)
    scene.add(roadGlow)

    const gates: Gate[] = PATCH_KEYS.map((key, i) => {
      const group = new THREE.Group()
      group.position.set(gx(i), 0, 0)
      const mat = new THREE.MeshStandardMaterial({ color: 0x2a3a70, metalness: 0.7, roughness: 0.3, emissive: 0x35d49a, emissiveIntensity: 0.6 })
      const pil: THREE.Mesh[] = []
      for (const z of [-1.6, 1.6]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.8, 0.34), mat.clone())
        p.position.set(0, 1.4, z)
        p.castShadow = true
        group.add(p)
        pil.push(p)
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 3.5), mat.clone())
      beam.position.set(0, 2.85, 0)
      group.add(beam)
      pil.push(beam)
      const field = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 2.6),
        new THREE.MeshBasicMaterial({ color: 0x35d49a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      )
      field.rotation.y = Math.PI / 2
      field.position.y = 1.4
      group.add(field)
      const label = makeLabel(SHORT[key], '#35d49a', 0.62)
      label.position.set(0, 3.6, 0)
      group.add(label)
      scene.add(group)
      return { key, group, field, pil, label, flash: 0 }
    })

    const bmat = new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const breach = new THREE.Mesh(new THREE.SphereGeometry(3, 28, 20), bmat)
    breach.position.set(10, 1.4, 0)
    scene.add(breach)

    const sphere = new THREE.SphereGeometry(0.22, 14, 12)
    const pool: Pk[] = []
    const mkPk = (): Pk => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
      const m = new THREE.Mesh(sphere, mat)
      m.visible = false
      scene.add(m)
      const trail = [0, 1, 2, 3].map((i) => {
        const t = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 - i * 0.1, toneMapped: false }))
        t.scale.setScalar(0.8 - i * 0.16)
        t.visible = false
        scene.add(t)
        return t
      })
      return { m, trail, pts: [], seg: 0, dist: 0, die: -1, color: 0, start: 0, done: true }
    }
    for (let i = 0; i < 28; i++) pool.push(mkPk())

    const bursts: { m: THREE.Mesh; t0: number; color: number }[] = []
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
