export type Outcome = 'block' | 'detect' | 'fail'
export type ScenToggle = { id: string; label: string; hint?: string }
export type ScenRow = { label: string; note?: string; eval: (on: Set<string>) => { r: Outcome; why: string } }

const LABEL: Record<Outcome, [string, 'ok' | 'warn' | 'bad']> = {
  block: ['مسدود شد', 'ok'],
  detect: ['کشف و مهار', 'warn'],
  fail: ['موفق شد', 'bad']
}

export function ScenarioLab({
  toggles,
  rows,
  presets,
  initial = [],
  intro,
  meterLabel = 'پوشش دفاع'
}: {
  toggles: ScenToggle[]
  rows: ScenRow[]
  presets?: { label: string; on: string[] }[]
  initial?: string[]
  intro?: ReactNode
  meterLabel?: string
}) {
  const [on, setOn] = useState<Set<string>>(new Set(initial))
  const res = useMemo(() => rows.map((r) => r.eval(on)), [rows, on])
  const score = res.reduce((a, x) => a + (x.r === 'block' ? 1 : x.r === 'detect' ? 0.6 : 0), 0) / rows.length
  const set = (id: string, v: boolean) =>
    setOn((s) => {
      const n = new Set(s)
      if (v) n.add(id)
      else n.delete(id)
      return n
    })
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      {presets && (
        <Seg
          value={presets.findIndex((p) => p.on.length === on.size && p.on.every((x) => on.has(x)))}
          onChange={(k) => setOn(new Set(presets[k].on))}
          options={presets.map((p, k) => ({ v: k, label: p.label }))}
        />
      )}
      <div className="kit-toggles">
        {toggles.map((t) => (
          <Toggle key={t.id} label={t.label} hint={t.hint} checked={on.has(t.id)} onChange={(v) => set(t.id, v)} />
        ))}
      </div>
      <Meter value={score} tone={score > 0.75 ? 'ok' : score > 0.4 ? 'warn' : 'bad'} label={meterLabel} right={fa(Math.round(score * 100)) + '٪'} />
      <div className="kit-rows">
        {rows.map((r, k) => (
          <div key={r.label} className={'kit-row ' + res[k].r}>
            <div>
              <b>{r.label}</b>
              {r.note && <small>{r.note}</small>}
              <small className="why">{res[k].why}</small>
            </div>
            <Badge tone={LABEL[res[k].r][1]}>{LABEL[res[k].r][0]}</Badge>
          </div>
        ))}
      </div>
    </Stack>
  )
}

export type FlowStep = { title: string; body: string }

export function FlowLab({ steps, intro }: { steps: FlowStep[]; intro?: ReactNode }) {
  const [i, setI] = useState(0)
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      <Steps steps={steps} index={i} onIndex={setI} />
      <Row>
        <Btn disabled={i === 0} onClick={() => setI(i - 1)}>
          قبلی
        </Btn>
        <Btn kind="primary" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>
          مرحلهٔ بعد
        </Btn>
      </Row>
    </Stack>
  )
}

export function OrderLab({ steps, intro }: { steps: string[]; intro?: ReactNode }) {
  const order = useMemo(() => {
    const r = rnd(7)
    return steps.map((s, i) => ({ s, i, k: r() })).sort((a, b) => a.k - b.k)
  }, [steps])
  const [done, setDone] = useState<number[]>([])
  const [err, setErr] = useState(0)
  const next = done.length
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      <div className="kit-rows">
        {done.map((d) => (
          <div key={d} className="kit-row block">
            <b>
              {fa(d + 1)}) {steps[d]}
            </b>
            <Badge tone="ok">✓</Badge>
          </div>
        ))}
      </div>
      {next < steps.length ? (
        <Row>
          {order
            .filter((o) => !done.includes(o.i))
            .map((o) => (
              <Btn
                key={o.i}
                onClick={() => {
                  if (o.i === next) setDone([...done, o.i])
                  else setErr((e) => e + 1)
                }}
              >
                {o.s}
              </Btn>
            ))}
        </Row>
      ) : (
        <Verdict ok>ترتیب درست است؛ با {fa(err)} خطا</Verdict>
      )}
      {err > 0 && next < steps.length && <span className="bad">خطا: {fa(err)}؛ اول کدام مرحله باید انجام شود؟</span>}
      <Btn
        small
        kind="ghost"
        onClick={() => {
          setDone([])
          setErr(0)
        }}
      >
        شروع دوباره
      </Btn>
    </Stack>
  )
}

export type KeepItem = { label: string; need: boolean; why: string }

export function KeepLab({ items, intro, yes = 'نگه‌دار', no = 'حذف' }: { items: KeepItem[]; intro?: ReactNode; yes?: string; no?: string }) {
  const [keep, setKeep] = useState<Record<number, boolean>>(() => Object.fromEntries(items.map((_, i) => [i, true])))
  const right = items.filter((it, i) => !!keep[i] === it.need).length
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      <Meter value={right / items.length} tone={right === items.length ? 'ok' : 'warn'} label="تصمیم‌های درست" right={`${fa(right)} از ${fa(items.length)}`} />
      <div className="kit-rows">
        {items.map((it, i) => (
          <div key={it.label} className={'kit-row ' + (!!keep[i] === it.need ? 'block' : 'fail')}>
            <div>
              <b>{it.label}</b>
              <small className="why">{it.why}</small>
            </div>
            <Seg
              value={keep[i] ? 1 : 0}
              onChange={(v) => setKeep({ ...keep, [i]: v === 1 })}
              options={[
                { v: 1, label: yes },
                { v: 0, label: no }
              ]}
            />
          </div>
        ))}
      </div>
    </Stack>
  )
}

export type Card = { front: string; back: string; tag?: string }

