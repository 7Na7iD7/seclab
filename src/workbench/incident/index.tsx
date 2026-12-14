import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_PLAN, PHASES, RULES, makeLog, ransomRestore, respond, type Backup, type Containment, type Plan, type RuleId } from '@/core/ir'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Panel, Row, Seg, Slider, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Timeline3D from './Timeline3D'

const hm = (m: number) => `${fa(String(Math.floor(m / 60)).padStart(2, '0'))}:${fa(String(Math.floor(m % 60)).padStart(2, '0'))}`

const PLANS: { id: string; label: string; plan: Plan }[] = [
  { id: 'blind', label: 'بدون پایش', plan: DEFAULT_PLAN },
  { id: 'late', label: 'فقط هشدار خروج داده', plan: { rules: ['bulk'], containment: 'manual', analystDelay: 45, logsRemote: false } },
  { id: 'mid', label: 'پایش کامل، پاسخ دستی', plan: { rules: ['brute', 'offhours', 'newadmin', 'bulk', 'logtamper'], containment: 'manual', analystDelay: 30, logsRemote: true } },
  { id: 'soc', label: 'پایش کامل + مهار خودکار', plan: { rules: ['brute', 'offhours', 'newadmin', 'bulk', 'logtamper'], containment: 'auto', analystDelay: 30, logsRemote: true } }
]

export default function IncidentBench() {
  const [plan, setPlan] = useState<Plan>(DEFAULT_PLAN)
  const [cursor, setCursor] = useState(120)
  const [playing, setPlaying] = useState(false)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [bk, setBk] = useState<Backup>({ intervalH: 24, offline: false, tested: false, sizeGb: 500, speedGbH: 100 })
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const raf = useRef(0)

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setCursor((c) => {
        const n = c + dt * 90
        if (n >= 1440) {
          setPlaying(false)
          return 1440
        }
        return n
      })
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [playing])

  const log = useMemo(() => makeLog(7), [])
  const out = useMemo(() => respond(log, plan), [log, plan])
  const rs = useMemo(() => ransomRestore(bk), [bk])
  const toggle = (id: RuleId) => setPlan({ ...plan, rules: plan.rules.includes(id) ? plan.rules.filter((x) => x !== id) : [...plan.rules, id] })

  return (
    <div className="bn">
      <Panel title="میز کار پاسخ به رخداد" hint="درسنامهٔ ۱۱ و ۱۲: یک روز لاگ واقع‌نما با یک نفوذ پنهان؛ قواعد پایش و پاسخ را بچینید" actions={<Badge tone={out.exfilMb === 0 ? 'ok' : 'bad'}>{out.exfilMb ? `${fa(out.exfilMb)} مگابایت نشت کرد` : 'نشتی رخ نداد'}</Badge>}>
        <div className="bn-bar">
          <Seg value={PLANS.find((p) => JSON.stringify(p.plan) === JSON.stringify(plan))?.id ?? ''} onChange={(id) => setPlan(PLANS.find((p) => p.id === id)!.plan)} label="الگو" options={PLANS.map((p) => ({ v: p.id, label: p.label }))} />
        </div>
        <div className="bn-stats">
          <Stat label="کشف نفوذ" value={out.detectedAt === null ? 'هرگز' : hm(out.detectedAt)} tone={out.detectedAt === null ? 'bad' : out.dwell! < 15 ? 'ok' : 'warn'} sub={out.dwell === null ? 'مهاجم تا آخر ناشناس ماند' : `${fa(Math.round(out.dwell))} دقیقه پس از شروع حمله`} />
          <Stat label="مهار" value={out.containedAt === null ? 'انجام نشد' : hm(out.containedAt)} tone={out.containedAt === null ? 'bad' : 'ok'} />
          <Stat label="درِ پشتی ماندگار" value={out.persisted ? 'ساخته شد' : 'خیر'} tone={out.persisted ? 'bad' : 'ok'} />
          <Stat label="شواهد" value={out.evidenceLost ? 'از بین رفت' : 'سالم'} tone={out.evidenceLost ? 'bad' : 'ok'} sub={plan.logsRemote ? 'لاگ در محل جدا' : 'لاگ فقط روی سرور'} />
        </div>
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">هر مکعب یک رویداد لاگ است؛ مکعب‌های قرمز درخشان نفوذ واقعی‌اند و فانوس‌ها هشدار قواعد</small>
        </div>
        <Timeline3D log={log} out={out} cursor={cursor} dark={dark} view={view} />
        <div className="bn-play">
          <Btn kind="primary" onClick={() => (cursor >= 1440 ? (setCursor(0), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? '⏸ مکث' : '▶ پخش روز'}
          </Btn>
          <input type="range" min={0} max={1440} step={1} value={cursor} onChange={(e) => (setPlaying(false), setCursor(+e.target.value))} aria-label="زمان" />
          <span className="mono bn-t">{hm(cursor)}</span>
        </div>
      </Panel>

      <div className="bp-grid">
        <Panel title="قواعد پایش" hint="هر قاعده نشانهٔ متفاوتی از همین نفوذ را می‌بیند">
          <div className="bn-flows">
            {RULES.map((r) => (
              <Toggle key={r.id} label={r.label} hint={r.hint} checked={plan.rules.includes(r.id)} onChange={() => toggle(r.id)} />
            ))}
            <Toggle label="ارسال لاگ به سامانهٔ جدا (SIEM)" hint="مهاجم نمی‌تواند شواهد را پاک کند" checked={plan.logsRemote} onChange={(v) => setPlan({ ...plan, logsRemote: v })} />
          </div>
        </Panel>
        <Panel title="پاسخ" hint="پس از هشدار چه کسی و با چه سرعتی مهار می‌کند؟">
          <Seg value={plan.containment} onChange={(v: Containment) => setPlan({ ...plan, containment: v })} options={[{ v: 'none', label: 'بدون مهار' }, { v: 'manual', label: 'تحلیلگر انسانی' }, { v: 'auto', label: 'مهار خودکار' }]} />
          {plan.containment === 'manual' && <Slider label="تأخیر تحلیلگر" value={plan.analystDelay} min={1} max={180} onChange={(v) => setPlan({ ...plan, analystDelay: v })} format={(v) => `${fa(v)} دقیقه`} />}
          <Callout kind="tip">نشانهٔ زودتر (حدس رمز) یعنی فرصت مهار پیش از ورود موفق؛ نشانهٔ دیرتر (خروج داده) یعنی فقط می‌توان خسارت را محدود کرد.</Callout>
        </Panel>
      </div>

      <Panel title="هشدارها" hint="هر هشدار با لاگ تطبیق داده شده است">
        {out.alerts.length === 0 ? (
          <small className="mute">قاعده‌ای فعال نیست.</small>
        ) : (
          <div className="bp-matrix">
            <table>
              <thead>
                <tr>
                  <th>زمان</th>
                  <th>قاعده</th>
                  <th>رویداد</th>
                  <th>نوع</th>
                </tr>
              </thead>
              <tbody>
                {out.alerts.map((a, i) => (
                  <tr key={i}>
                    <td className="mono">{hm(a.t)}</td>
                    <td>{RULES.find((r) => r.id === a.rule)?.label}</td>
                    <td>{a.ev.note} ({a.ev.user}، <span dir="ltr">{a.ev.ip}</span>)</td>
                    <td className={a.ev.evil ? 'suf' : 'bad'}>{a.ev.evil ? 'نفوذ واقعی' : 'هشدار کاذب'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="باج‌افزار و بازیابی" hint="RPO حداکثر دادهٔ ازدست‌رفته و RTO زمان برگشت سرویس است">
        <div className="cx-controls">
          <Slider label="فاصلهٔ پشتیبان‌گیری" value={bk.intervalH} min={1} max={72} onChange={(v) => setBk({ ...bk, intervalH: v })} format={(v) => `${fa(v)} ساعت`} />
          <Slider label="حجم داده" value={bk.sizeGb} min={50} max={5000} step={50} onChange={(v) => setBk({ ...bk, sizeGb: v })} format={(v) => `${fa(v)} گیگابایت`} />
          <Slider label="سرعت بازیابی" value={bk.speedGbH} min={10} max={1000} step={10} onChange={(v) => setBk({ ...bk, speedGbH: v })} format={(v) => `${fa(v)} گیگابایت/ساعت`} />
          <Toggle label="یک نسخهٔ آفلاین یا غیرقابل‌تغییر" hint="قاعدهٔ ۳-۲-۱" checked={bk.offline} onChange={(v) => setBk({ ...bk, offline: v })} />
          <Toggle label="بازیابی به‌طور دوره‌ای آزموده می‌شود" hint="نسخه‌ای که آزمون نشده، نسخه نیست" checked={bk.tested} onChange={(v) => setBk({ ...bk, tested: v })} />
        </div>
        <div className="bn-stats">
          <Stat label="نتیجه" value={rs.ok ? 'بازیابی ممکن است' : 'بازیابی ناممکن'} tone={rs.ok ? 'ok' : 'bad'} sub={rs.reason} />
          <Stat label="RPO (دادهٔ ازدست‌رفته)" value={`${fa(rs.rpoH)} ساعت`} tone={rs.rpoH <= 4 ? 'ok' : 'warn'} />
          <Stat label="RTO (توقف سرویس)" value={isFinite(rs.rtoH) ? `${fa(rs.rtoH.toFixed(1))} ساعت` : 'بی‌نهایت'} tone={!isFinite(rs.rtoH) ? 'bad' : rs.rtoH <= 8 ? 'ok' : 'warn'} />
        </div>
      </Panel>

      <Panel title="چرخهٔ پاسخ به رخداد" hint="شش مرحله؛ این میز کار مراحل شناسایی و مهار را شبیه‌سازی می‌کند">
        <Row gap={10}>
          {PHASES.map((p, i) => (
            <div key={p.id} className="ir-phase">
              <b>{fa(i + 1)}. {p.label}</b>
              <small>{p.text}</small>
            </div>
          ))}
        </Row>
      </Panel>
    </div>
  )
}
