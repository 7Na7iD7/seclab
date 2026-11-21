import { useEffect, useMemo, useState } from 'react'
import { ATTACKS, CONTROLS, MALWARE, TAG_FA, evaluate, recommend } from '@/core/killchain'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Slider, Stat, Table, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Chain3D from './Chain3D'

const OUT = {
  stopped: { label: 'حمله متوقف شد', tone: 'ok' as const },
  degraded: { label: 'حمله تضعیف شد', tone: 'warn' as const },
  breach: { label: 'نفوذ موفق', tone: 'bad' as const }
}

export default function AttackBench() {
  const [aid, setAid] = useState(ATTACKS[0].id)
  const [on, setOn] = useState<string[]>([])
  const [budget, setBudget] = useState(100)
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [replay, setReplay] = useState(0)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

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
