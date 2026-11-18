import { useEffect, useMemo, useState } from 'react'
import { CONTROLS, RISKS, cvss, optimize, residual, severity, totalAle, vecString, type Vec } from '@/core/risk'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Select, Slider, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Risk3D, { type Item } from './Risk3D'

const SEV: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'mute' }> = {
  none: { label: 'بدون', tone: 'mute' },
  low: { label: 'کم', tone: 'ok' },
  medium: { label: 'متوسط', tone: 'warn' },
  high: { label: 'زیاد', tone: 'bad' },
  critical: { label: 'بحرانی', tone: 'bad' }
}
const LAYER = { prevent: 'پیشگیرانه', detect: 'کشف', recover: 'بازیابی' }

const OPT: Record<keyof Vec, { label: string; opts: { v: string; label: string }[] }> = {
  AV: { label: 'بردار حمله', opts: [{ v: 'N', label: 'شبکه' }, { v: 'A', label: 'مجاور' }, { v: 'L', label: 'محلی' }, { v: 'P', label: 'فیزیکی' }] },
  AC: { label: 'پیچیدگی', opts: [{ v: 'L', label: 'کم' }, { v: 'H', label: 'زیاد' }] },
  PR: { label: 'سطح دسترسی لازم', opts: [{ v: 'N', label: 'هیچ' }, { v: 'L', label: 'کم' }, { v: 'H', label: 'زیاد' }] },
  UI: { label: 'تعامل کاربر', opts: [{ v: 'N', label: 'ندارد' }, { v: 'R', label: 'لازم' }] },
  S: { label: 'دامنه', opts: [{ v: 'U', label: 'بدون تغییر' }, { v: 'C', label: 'تغییر‌یافته' }] },
  C: { label: 'محرمانگی', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] },
  I: { label: 'یکپارچگی', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] },
  A: { label: 'دسترس‌پذیری', opts: [{ v: 'H', label: 'زیاد' }, { v: 'L', label: 'کم' }, { v: 'N', label: 'هیچ' }] }
}

export default function RiskBench() {
  const [on, setOn] = useState<string[]>([])
  const [budget, setBudget] = useState(300)
  const [vec, setVec] = useState<Vec>(RISKS[0].vec)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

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
