import { useEffect, useMemo, useState } from 'react'
import { ASSETS, CONTROLS, INCIDENTS, PROPS, grade, protection, residualHit, violated, type Prop } from '@/core/cia'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Panel, Row, Seg, Select, Stat, Toggle } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import Triad3D from './Triad3D'

const GRADE = { weak: { label: 'ضعیف', tone: 'bad' as const }, fair: { label: 'متوسط', tone: 'warn' as const }, good: { label: 'مطلوب', tone: 'ok' as const } }

export default function CiaBench() {
  const [aid, setAid] = useState(ASSETS[0].id)
  const [inc, setInc] = useState<string[]>(['eavesdrop', 'tamper', 'ddos'])
  const [on, setOn] = useState<string[]>([])
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [qi, setQi] = useState(0)
  const [pick, setPick] = useState<Prop[]>([])
  const [shown, setShown] = useState(false)
  const [score, setScore] = useState(0)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const asset = ASSETS.find((a) => a.id === aid)!
  const res = useMemo(() => protection(asset, inc, on), [asset, inc, on])
  const none = useMemo(() => protection(asset, inc, []), [asset, inc])
  const chosen = useMemo(() => CONTROLS.filter((c) => on.includes(c.id)), [on])
  const orbs = useMemo(() => INCIDENTS.filter((x) => inc.includes(x.id)).map((x) => ({ id: x.id, label: x.label, hit: residualHit(x, chosen) })), [inc, chosen])
  const g = GRADE[grade(res.overall)]
  const spent = chosen.reduce((s, c) => s + c.cost, 0)
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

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
