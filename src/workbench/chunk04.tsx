  const chosen = useMemo(() => CONTROLS.filter((c) => on.includes(c.id)), [on])
  const base = useMemo(() => totalAle(RISKS, []), [])
  const now = useMemo(() => totalAle(RISKS, chosen), [chosen])
  const spent = chosen.reduce((s, c) => s + c.cost, 0)
  const best = useMemo(() => optimize(RISKS, CONTROLS, budget), [budget])

  const items: Item[] = useMemo(
    () =>
      RISKS.map((r) => {
        const rr = residual(r, chosen)
        const r0 = residual(r, [])
        return { id: r.id, label: r.threat, l0: r.likelihood, i0: r.impact, l: rr.likelihood, i: rr.impact, ale: rr.ale, ale0: r0.ale }
      }),
    [chosen]
  )

  const rows = useMemo(
    () =>
      RISKS.map((r) => ({ r, score: cvss(r.vec), res: residual(r, chosen), inh: residual(r, []) })).sort((a, b) => b.inh.ale - a.inh.ale),
    [chosen]
  )

  const toggle = (id: string) => setOn((x) => (x.includes(id) ? x.filter((k) => k !== id) : [...x, id]))
  const sc = cvss(vec)

  return (
    <div className="bn">
      <Panel title="میز کار ریسک و آسیب‌پذیری" hint="درسنامهٔ ۲: ریسک = احتمال × پیامد؛ کنترل‌ها را بخرید و ببینید کدام ریسک پایین می‌آید" actions={<Badge tone={now < base * 0.4 ? 'ok' : 'warn'}>{fa(Math.round((1 - now / base) * 100))}٪ کاهش زیان سالانه</Badge>}>
        <div className="bn-stats">
          <Stat label="زیان سالانهٔ مورد انتظار (پایه)" value={`${fa(Math.round(base))} م.ت`} tone="bad" />
          <Stat label="پس از کنترل‌ها" value={`${fa(Math.round(now))} م.ت`} tone={now < base * 0.5 ? 'ok' : 'warn'} />
          <Stat label="هزینهٔ کنترل‌ها" value={`${fa(spent)} م.ت`} sub={spent ? `بازگشت ${fa(((base - now) / spent).toFixed(1))} برابر` : undefined} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">کره‌ها جای ریسک را روی ماتریس احتمال×پیامد نشان می‌دهند و ارتفاع ستون زیان سالانه است</small>
        </div>
        <Risk3D items={items} dark={dark} view={view} />
      </Panel>

      <div className="bp-grid">
        <Panel title="کنترل‌های امنیتی" hint="هر کنترل فقط ریسک‌های هدفش را تغییر می‌دهد">
          <div className="bn-flows">
            {CONTROLS.map((c) => (
              <Toggle key={c.id} label={`${c.label} — ${fa(c.cost)} م.ت`} hint={`${LAYER[c.layer]} • ${c.targets.map((t) => RISKS.find((r) => r.id === t)?.threat).join('، ')}`} checked={on.includes(c.id)} onChange={() => toggle(c.id)} />
            ))}
          </div>
        </Panel>

        <Panel title="بهینه‌ساز بودجه" hint="همهٔ ترکیب‌های ممکن بررسی می‌شود تا بیشترین کاهش زیان با بودجهٔ شما به‌دست آید">
          <Slider label="بودجه" value={budget} min={0} max={900} step={10} onChange={setBudget} format={(v) => `${fa(v)} م.ت`} />
          <Meter value={1 - best.ale / base} tone="ok" label="کاهش زیان با بهترین ترکیب" right={`${fa(Math.round((1 - best.ale / base) * 100))}٪`} />
          <div className="bn-flows">
            {best.ids.length === 0 ? <small className="mute">با این بودجه کنترلی خریده نمی‌شود.</small> : best.ids.map((id) => <Badge key={id} tone="ok">{CONTROLS.find((c) => c.id === id)?.label}</Badge>)}
          </div>
          <Row gap={8}>
            <Btn kind="primary" onClick={() => setOn(best.ids)}>
              اعمال پیشنهاد (هزینه {fa(best.cost)})
            </Btn>
            <Btn onClick={() => setOn([])}>پاک‌کردن</Btn>
          </Row>
        </Panel>
      </div>

      <Panel title="ثبت ریسک" hint="مرتب‌شده بر پایهٔ زیان ذاتی؛ امتیاز CVSS برای شدت فنی آسیب‌پذیری است نه ریسک کسب‌وکار">
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>دارایی و تهدید</th>
                <th>CVSS</th>
                <th>احتمال × پیامد</th>
                <th>زیان ذاتی</th>
                <th>زیان باقی‌مانده</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, score, res, inh }) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.asset}</b>
                    <br />
                    <small className="mute">{r.threat} — {r.vuln}</small>
                  </td>
                  <td>
                    <Badge tone={SEV[severity(score)].tone}>{fa(score.toFixed(1))} {SEV[severity(score)].label}</Badge>
                  </td>
                  <td>{fa(r.likelihood)}×{fa(r.impact)} ← {fa(res.likelihood.toFixed(1))}×{fa(res.impact.toFixed(1))}</td>
                  <td>{fa(Math.round(inh.ale))}</td>
                  <td className={res.ale < inh.ale * 0.5 ? 'suf' : res.ale < inh.ale ? '' : 'bad'}>{fa(Math.round(res.ale))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="ماشین‌حساب CVSS 3.1" hint="فرمول رسمی؛ بردار را بسازید یا یکی از ریسک‌ها را بارگذاری کنید">
        <div className="cx-controls">
          {(Object.keys(OPT) as (keyof Vec)[]).map((k) => (
            <Select key={k} label={OPT[k].label} value={vec[k] as string} options={OPT[k].opts.map((o) => ({ v: o.v, label: o.label }))} onChange={(v) => setVec({ ...vec, [k]: v } as Vec)} />
          ))}
        </div>
        <Row gap={12}>
          <Badge tone={SEV[severity(sc)].tone}>{fa(sc.toFixed(1))} — {SEV[severity(sc)].label}</Badge>
          <code className="mono" dir="ltr">{vecString(vec)}</code>
        </Row>
        <Row gap={6}>
          {RISKS.map((r) => (
            <Btn key={r.id} small onClick={() => setVec(r.vec)}>
              {r.threat}
            </Btn>
          ))}
        </Row>
        <Callout kind="tip">CVSS شدت فنی یک آسیب‌پذیری را می‌سنجد؛ ارزش دارایی و احتمال واقعی در سازمان شما را نه. بنابراین اولویت‌بندی وصله باید CVSS را با زیان سالانه ترکیب کند.</Callout>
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
import { RULES, type LogEv, type Outcome } from '@/core/ir'

type Props = { log: LogEv[]; out: Outcome; cursor: number; dark: boolean; view: 'iso' | 'top' | 'side' }

const X = (t: number) => (t / 1440) * 32 - 16
const lane = (e: LogEv) => (e.kind === 'login_ok' || e.kind === 'login_fail' ? -2.6 : e.kind === 'page' ? 0 : 2.6)
const RC: Record<string, number> = { brute: 0xff8a2b, offhours: 0xb06bff, newadmin: 0xffc247, bulk: 0xff3d6b, logtamper: 0x4aa8ff }
const clock = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`

const additive = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })

const hexTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(120,255,200,0.9)'
  g.lineWidth = 3
  const r = 32
  const h = r * Math.sqrt(3)
  for (let row = -1; row < 6; row++)
    for (let col = -1; col < 6; col++) {
      const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0)
      const cy = row * h * 0.5
      g.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k
        const px = cx + Math.cos(a) * r
        const py = cy + Math.sin(a) * r
        if (k === 0) g.moveTo(px, py)
        else g.lineTo(px, py)
      }
      g.closePath()
      g.stroke()
    }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 1.5)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function Timeline3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef(props)
  ref.current = props
  const sig = props.log.length + '|' + props.out.alerts.map((a) => a.rule + a.t).join(',') + '|' + props.out.containedAt

  useEffect(() => {
    const stage = new Stage(host.current!, ref.current.dark)
    const scene = stage.scene
    const { log, out } = ref.current
    const spark = glowSprite('rgba(255,255,255,1)')

    const lanes = [
      { z: -2.6, name: 'احراز هویت', c: 0x4aa8ff },
      { z: 0, name: 'فعالیت عادی', c: 0x6f86c9 },
      { z: 2.6, name: 'عملیات حساس', c: 0xffb020 }
    ]
    lanes.forEach((l) => {
      const bed = new THREE.Mesh(new RoundedBoxGeometry(33, 0.16, 1.9, 3, 0.06), metal(0x1a2550, { roughness: 0.45 }))
      bed.position.set(0, 0.06, l.z)
      bed.receiveShadow = true
      scene.add(bed)
      for (const s of [-1, 1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(33, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: l.c, toneMapped: false }))
        edge.position.set(0, 0.17, l.z + s * 0.92)
        scene.add(edge)
      }
      const lb = makeLabel(l.name, '#9fb3ff', 0.7)
      lb.position.set(-18.6, 0.9, l.z)
      scene.add(lb)
    })

