import { useEffect, useMemo, useRef, useState } from 'react'
import { EVIL_ORIGIN, GOALS, PATCH_KEYS, REZA_COOKIE, SARA_COOKIE, SECURE, VULNERABLE, XSS_PAYLOAD, attribute, createState, necessity, runSuite, sufficiency, victimEvil, victimView, type Config, type Effect, type PatchKey, type Res, type State } from '@/core/portal'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Meter, Mono, Panel, Row, Seg, Stack, Table, Toggle, Verdict } from '@/ui'
import '../bench.css'
import '../../labs/kit/kit.css'
import { PATCHES } from './patches'
import Journey3D, { type Shot } from './Journey3D'
import { csrfShots, requestShots, viewShots } from './journey'

type LogRow = { n: number; method: string; path: string; status: number; ms: number; blockedBy: PatchKey[]; gained: string[] }

type Sample = { label: string; method: 'GET' | 'POST'; path: string; params: [string, string][]; cookie?: string }

const SAMPLES: Sample[] = [
  { label: 'ورود عادی (رضا)', method: 'POST', path: '/login', params: [['user', 'reza'], ['pass', 'reza123']] },
  { label: 'جست‌وجوی عادی', method: 'GET', path: '/search', params: [['q', 'شبکه']] },
  { label: 'جست‌وجو با آپستروف', method: 'GET', path: '/search', params: [['q', "'"]] },
  { label: "ورود با admin'--", method: 'POST', path: '/login', params: [['user', "admin'--"], ['pass', 'x']] },
  { label: 'ورود با OR 1=1', method: 'POST', path: '/login', params: [['user', "x' OR '1'='1' --"], ['pass', 'x']] },
  { label: 'UNION: خواندن جدول users', method: 'GET', path: '/search', params: [['q', "zzz' UNION SELECT id,name,pass FROM users --"]] },
  { label: 'نمرهٔ شمارهٔ ۱ (با کوکی من)', method: 'GET', path: '/grades', params: [['id', '1']], cookie: REZA_COOKIE },
  { label: 'ثبت نظر با کد مخرب', method: 'POST', path: '/comments', params: [['text', XSS_PAYLOAD]], cookie: REZA_COOKIE },
  { label: 'پروفایل (کوکی سارا)', method: 'GET', path: '/profile', params: [], cookie: SARA_COOKIE }
]


export default function PortalBench() {
  const [cfg, setCfg] = useState<Config>(VULNERABLE)
  const st = useRef<State>(createState())
  const [, bump] = useState(0)
  const [method, setMethod] = useState<'GET' | 'POST'>('GET')
  const [path, setPath] = useState('/search')
  const [params, setParams] = useState<[string, string][]>([['q', 'شبکه']])
  const [cookie, setCookie] = useState('')
  const [res, setRes] = useState<(Res & { sent: string }) | null>(null)
  const [victim, setVictim] = useState<{ title: string; effects: Effect[]; note?: string } | null>(null)
  const [email, setEmail] = useState('evil@attacker.example')
  const [suite, setSuite] = useState<ReturnType<typeof runSuite> | null>(null)
  const [shots, setShots] = useState<Shot[]>([])
  const [log, setLog] = useState<LogRow[]>([])
  const [view, setView] = useState<'iso' | 'top' | 'side'>('iso')
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
  const [lastBlock, setLastBlock] = useState<PatchKey[]>([])
  const suff = useMemo(() => sufficiency(), [])
  const need = useMemo(() => necessity(cfg), [cfg])

  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.dataset.theme !== 'light'))
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => ob.disconnect()
  }, [])

  const refresh = () => bump((n) => n + 1)
  const send = (m = method, p = path, pr = params, ck = cookie) => {
    const record: Record<string, string> = {}
    for (const [k, v] of pr) if (k) record[k] = v
    const t0 = performance.now()
    const a = attribute(st.current, cfg, { method: m, path: p, params: record, cookie: ck || undefined })
    const r = a.res
    setShots((x) => [...x.slice(-12), ...requestShots(p, a.blockers, a.gained, r.status)])
    setLastBlock(a.blockers)
    setLog((l) => [{ n: l.length + 1, method: m, path: p, status: r.status, ms: Math.max(1, Math.round(performance.now() - t0 + 12 + (p === '/login' ? 18 : 6))), blockedBy: a.blockers, gained: a.gained }, ...l].slice(0, 30))
    if (r.setCookie) setCookie(r.setCookie.split(';')[0])
    setRes({ ...r, sent: `${m} ${p}${pr.length ? '\n' + pr.map(([k, v]) => `${k}=${v}`).join('&') : ''}${ck ? '\nCookie: ' + ck : ''}` })
    refresh()
  }
  const load = (s: Sample) => {
    setMethod(s.method)
    setPath(s.path)
    setParams(s.params)
    setCookie(s.cookie ?? '')
  }
  const reset = () => {
    st.current = createState()
    setRes(null)
    setVictim(null)
    setCookie('')
    setSuite(null)
    setLog([])
    setLastBlock([])
    refresh()
  }
  const set = (id: string, v: Config[keyof Config]) => {
    setCfg({ ...cfg, [id]: v })
    setSuite(null)
  }

  const goals = st.current.goals
  const done = GOALS.filter((g) => goals[g.id]).length
  const active = PATCHES.filter((p) => cfg[p.id] === p.on).length

  return (
    <div className="bn">
      <Panel
        title="پرتال آسیب‌پذیر"
        hint="درسنامهٔ ۱۰: امنیت نرم‌افزار و وب. نقش مهاجم را بازی کنید، بعد خودتان وصله بزنید"
        actions={
          <Row gap={8}>
            <Badge tone={done === GOALS.length ? 'bad' : done ? 'warn' : 'mute'}>{fa(done)} از {fa(GOALS.length)} هدف حمله</Badge>
            <Btn small onClick={reset}>بازنشانی پرتال</Btn>
          </Row>
        }
      >
        <Callout kind="note">همه‌چیز درون یک سرور و پایگاه دادهٔ ساختگی در مرورگر شما اجرا می‌شود؛ هیچ درخواستی به بیرون نمی‌رود و به هیچ سامانهٔ واقعی دست نمی‌زند.</Callout>
        <div className="bp-goals">
          {GOALS.map((g) => (
            <div key={g.id} className={'kit-row ' + (goals[g.id] ? 'fail' : 'block')}>
              <div>
                <b>{g.label}</b>
                <small>{g.hint}</small>
              </div>
              <Badge tone={goals[g.id] ? 'bad' : 'mute'}>{goals[g.id] ? 'موفق شدید' : 'هنوز نه'}</Badge>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="مسیر درخواست (سه‌بعدی)" hint="هر وصلهٔ فعال یک دروازه است؛ درخواست مهاجم یا از آن می‌گذرد یا در همان‌جا متوقف می‌شود">
        <div className="bn-viewbar">
          <Seg value={view} onChange={setView} options={[{ v: 'iso', label: 'مورب' }, { v: 'top', label: 'از بالا' }, { v: 'side', label: 'روبه‌رو' }]} />
          <small className="mute">{lastBlock.length ? `آخرین درخواست توسط «${lastBlock.map((k) => PATCHES.find((p) => p.id === k)?.title).join('، ')}» خنثی شد` : 'یک درخواست بفرستید تا مسیرش را ببینید'}</small>
        </div>
        <Journey3D cfg={cfg} shots={shots} breached={done > 0} dark={dark} view={view} />
      </Panel>

      <div className="bp-grid">
        <Panel title="کنسول مهاجم" hint="شما دانشجویی به نام رضا هستید">
          <Stack gap={12}>
            <div className="bp-chips">
              {SAMPLES.map((s) => (
                <Btn key={s.label} small onClick={() => load(s)}>
                  {s.label}
                </Btn>
              ))}
            </div>
            <Row gap={8}>
              <Seg value={method} onChange={setMethod} options={[{ v: 'GET', label: 'GET' }, { v: 'POST', label: 'POST' }]} />
              <Field label="مسیر" value={path} onChange={setPath} ltr mono />
            </Row>
            <div className="bp-params">
              {params.map(([k, v], i) => (
                <div key={i} className="bp-param">
                  <input className="mono" dir="ltr" value={k} placeholder="نام" onChange={(e) => setParams(params.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} />
                  <input className="mono" dir="ltr" value={v} placeholder="مقدار" onChange={(e) => setParams(params.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} />
                  <Btn small kind="danger" onClick={() => setParams(params.filter((_, j) => j !== i))}>✕</Btn>
                </div>
              ))}
              <Btn small onClick={() => setParams([...params, ['', '']])}>+ پارامتر</Btn>
            </div>
            <Field label="کوکی ارسالی" value={cookie} onChange={setCookie} ltr mono />
            <Row gap={8}>
              <Btn kind="primary" onClick={() => send()}>ارسال درخواست</Btn>
              <Btn small onClick={() => setCookie(REZA_COOKIE)}>کوکی من</Btn>
              <Btn small onClick={() => setCookie('')}>بدون کوکی</Btn>
            </Row>
            {res && (
              <div className="bp-res">
                <KV k="درخواست" v={<Mono wrap>{res.sent}</Mono>} />
                <Verdict ok={res.status < 400}>
                  {res.status} {res.status < 300 ? 'موفق' : res.status === 401 ? 'احراز هویت لازم است' : res.status === 403 ? 'ممنوع' : res.status === 404 ? 'یافت نشد' : 'خطا'}
                </Verdict>
                {res.setCookie && <KV k="Set-Cookie" v={<Mono wrap>{res.setCookie}</Mono>} />}
                {Object.entries(res.headers)
                  .filter(([k]) => k !== 'Content-Type')
                  .map(([k, v]) => (
                    <KV key={k} k={k} v={<Mono wrap>{v}</Mono>} />
                  ))}
                <pre className="bp-pre mono">{res.body}</pre>
              </div>
            )}
          </Stack>
        </Panel>

        <Panel title="کد سرور و وصله‌ها" hint={`${fa(active)} از ${fa(PATCHES.length)} وصله فعال است`}>
          <Stack gap={10}>
            <Row gap={8}>
              <Btn small onClick={() => (setCfg(SECURE), setSuite(null))}>همه را وصله کن</Btn>
              <Btn small onClick={() => (setCfg(VULNERABLE), setSuite(null))}>همه را باز کن</Btn>
            </Row>
            {PATCHES.map((p) => (
              <details key={p.id} className="bp-patch">
                <summary>
                  <Toggle label={p.title} hint={p.ref} checked={cfg[p.id] === p.on} onChange={(v) => set(p.id, v ? p.on : p.off)} />
                </summary>
                <div className="bp-code">
                  <b className="bad">قبل</b>
                  <pre className="mono">{p.bad}</pre>
                  <b className="ok">بعد</b>
                  <pre className="mono">{p.good}</pre>
                  <small>{p.why}</small>
                </div>
              </details>
            ))}
          </Stack>
        </Panel>
      </div>

      <Panel title="ثبت درخواست‌ها" hint="مانند زبانهٔ Network در ابزار توسعه‌دهنده">
        {log.length === 0 ? (
          <small className="mute">هنوز درخواستی نفرستاده‌اید.</small>
        ) : (
          <Table
            head={['#', 'روش', 'مسیر', 'وضعیت', 'زمان', 'نتیجه']}
            rows={log.map((r) => [
              fa(r.n),
              <Mono key="m">{r.method}</Mono>,
              <Mono key="p">{r.path}</Mono>,
              <Badge key="s" tone={r.status < 300 ? 'ok' : r.status < 500 ? 'warn' : 'bad'}>{r.status}</Badge>,
              `${fa(r.ms)} ms`,
              r.gained.length ? <Badge key="g" tone="bad">حمله موفق: {r.gained.map((g) => GOALS.find((x) => x.id === g)?.label).join('، ')}</Badge> : r.blockedBy.length ? <Badge key="b" tone="ok">خنثی توسط {r.blockedBy.map((k) => PATCHES.find((p) => p.id === k)?.title).join('، ')}</Badge> : <Badge key="n" tone="mute">عادی</Badge>
            ])}
          />
        )}
      </Panel>

      <Panel title="ماتریس دفاع" hint="هر ستون یک وصله: ✓ یعنی همان وصله تنها برای خنثی‌کردن حمله کافی است؛ ● یعنی در پیکربندی فعلی بدون آن حمله موفق می‌شود">
        <div className="bp-matrix">
          <table>
            <thead>
              <tr>
                <th>هدف مهاجم</th>
                {PATCH_KEYS.map((k) => (
                  <th key={k}>{PATCHES.find((p) => p.id === k)?.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {GOALS.map((g) => (
                <tr key={g.id}>
                  <td>{g.label}</td>
                  {PATCH_KEYS.map((k) => (
                    <td key={k} className={need[g.id].includes(k) ? 'need' : suff[g.id].includes(k) ? 'suf' : ''}>
                      {need[g.id].includes(k) ? '●' : suff[g.id].includes(k) ? '✓' : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="bp-grid">
        <Panel title="قربانی: سارا" hint="سارا با کوکی خودش وارد شده است">
          <Stack gap={12}>
            <Row gap={8}>
              <Btn
                onClick={() => {
                  const v = victimView(st.current, cfg, '/comments')
                  setShots((x) => [...x.slice(-12), ...viewShots(v.effects.some((e) => e.kind === 'cookie'), v.effects.some((e) => e.kind === 'blocked') ? 'encodeOutput' : null)])
                  setVictim({ title: 'سارا صفحهٔ نظرات را باز کرد', effects: v.effects, note: v.res.body })
                  refresh()
                }}
              >
                سارا صفحهٔ نظرات را باز می‌کند
              </Btn>
            </Row>
            <Field label="ایمیل مهاجم در صفحهٔ جعلی" value={email} onChange={setEmail} ltr mono />
            <Btn
              onClick={() => {
                const v = victimEvil(st.current, cfg, email)
                setShots((x) => [...x.slice(-12), ...csrfShots(st.current.emails.sara !== 'sara@uni.example', v.res.status >= 400 || !v.cookieSent ? 'csrfToken' : null)])
                setVictim({ title: `سارا صفحهٔ ${EVIL_ORIGIN} را باز کرد و فرم خودکار POST /email فرستاده شد`, effects: [], note: `کوکی همراه درخواست ${v.cookieSent ? 'فرستاده شد' : 'فرستاده نشد (SameSite)'}\n${v.res.status} ${v.res.body}` })
                refresh()
              }}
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
