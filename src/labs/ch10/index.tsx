import { useState, type ComponentType } from 'react'
import { simulate, type SameSite } from '@/core/c10-csrf'
import { CHECKS, score as hardScore, verdict as hardVerdict, type HardId } from '@/core/c10-hardening'
import { FIELD_RULES, buildBound, buildNaive as inputNaive, encodeHtml, exposures, validateInput, type FieldKind } from '@/core/c10-input'
import { BUFFER_SIZE, simulateWrite } from '@/core/c10-overflow'
import { AUTHZ_WEIGHT, ITEMS, exposure, fixes, levelOf, type MisId } from '@/core/c10-owasp'
import { PREPARED, buildNaive, classify, runPrepared, runQuery } from '@/core/c10-sqli'
import { apply, childrenOf, initialPkgs, riskOf, totalRisk, type Action, type Pkg } from '@/core/c10-supply'
import { CONTEXTS, ENCODERS, POLICIES, SNIPPETS, cspBlocks, findTagLike, type Ctx, type Policy } from '@/core/c10-xss'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Meter, Mono, Row, Select, Seg, Stack, Table, Toggle, Verdict } from '@/ui'

const InputTrust = () => {
  const [kind, setKind] = useState<FieldKind>('name')
  const [value, setValue] = useState(FIELD_RULES.name.sample)
  const [layers, setLayers] = useState({ validation: false, encoding: false, params: false })
  const rule = FIELD_RULES[kind]
  const v = validateInput(kind, value)
  const ex = exposures(kind, value, layers)
  const bound = buildBound(value)
  return (
    <Stack>
      <Seg
        value={kind}
        onChange={(k) => {
          setKind(k)
          setValue(FIELD_RULES[k].sample)
        }}
        options={(Object.keys(FIELD_RULES) as FieldKind[]).map((k) => ({ v: k, label: FIELD_RULES[k].label }))}
      />
      <Field label={`${rule.label} (${rule.hint})`} value={value} onChange={setValue} ltr mono />
      <Toggle label="اعتبارسنجی ورودی" checked={layers.validation} onChange={(x) => setLayers({ ...layers, validation: x })} />
      <Toggle label="کدگذاری خروجی" checked={layers.encoding} onChange={(x) => setLayers({ ...layers, encoding: x })} />
      <Toggle label="پرس‌وجوی پارامتری" checked={layers.params} onChange={(x) => setLayers({ ...layers, params: x })} />
      <Verdict ok={v.ok}>{v.ok ? 'ورودی با قاعدهٔ فیلد سازگار است' : v.reasons.join('؛ ')}</Verdict>
      <KV k="خروجی در HTML" v={<Mono wrap>{layers.encoding ? encodeHtml(value) : value}</Mono>} />
      <KV k="پرس‌وجو" v={<Mono wrap>{layers.params ? `${bound.text}  [${bound.params.join(', ')}]` : inputNaive(value)}</Mono>} />
      {ex.length === 0 ? <Verdict ok>در این پیکربندی خطری از این ورودی نمی‌آید</Verdict> : ex.map((e) => <div key={e.id} className="kit-row fail"><span>{e.label}</span></div>)}
      <Callout kind="tip">هیچ لایه‌ای به‌تنهایی کافی نیست؛ هر ورودی را غیرقابل اعتماد بدانید و در سه لایه بررسی کنید.</Callout>
    </Stack>
  )
}

const Sqli = () => {
  const [input, setInput] = useState("books")
  const [prepared, setPrepared] = useState(false)
  const sql = buildNaive(input)
  const res = prepared ? runPrepared(input) : runQuery(sql)
  const parts = classify(input)
  return (
    <Stack>
      <Field label="دستهٔ کالا" value={input} onChange={setInput} ltr mono />
      <Row>
        {['books', "books' OR '1'='1", "x' OR visible = 0 --"].map((p) => (
          <Btn key={p} small onClick={() => setInput(p)}>
            {p}
          </Btn>
        ))}
      </Row>
      <Toggle label="پرس‌وجوی آماده (prepared statement)" checked={prepared} onChange={setPrepared} />
      <KV k="دستور ساخته‌شده" v={<Mono wrap>{prepared ? PREPARED : sql}</Mono>} />
      {!prepared && (
        <KV
          k="نقش نویسه‌ها در ورودی"
          v={<span>{parts.map((p, i) => <span key={i} style={{ color: p.kind === 'structure' ? 'var(--bad)' : 'var(--ok)', fontFamily: 'monospace' }}>{p.ch}</span>)}</span>}
        />
      )}
      {res.ok ? (
        <>
          <Table head={['نام', 'قیمت']} rows={res.rows.map((r) => [r.name, fa(r.price)])} />
          <Verdict ok={res.rows.every((r) => r.visible === 1)}>{res.rows.every((r) => r.visible === 1) ? 'فقط ردیف‌های مجاز برگشت' : 'ردیف پنهان هم برگشت؛ نشت داده'}</Verdict>
        </>
      ) : (
        <Verdict ok={false}>خطا: {res.error}</Verdict>
      )}
      <Callout kind="note">در حالت پارامتری ورودی همیشه «داده» است و ساختار دستور را تغییر نمی‌دهد.</Callout>
    </Stack>
  )
}

const Xss = () => {
  const [ctx, setCtx] = useState<Ctx>('html')
  const [input, setInput] = useState('<img src=x onerror=alert(1)>')
  const [policy, setPolicy] = useState<Policy>('none')
  const c = CONTEXTS.find((x) => x.id === ctx)!
  const enc = ENCODERS[ctx](input)
  return (
    <Stack>
      <Field label="ورودی کاربر" value={input} onChange={setInput} ltr mono />
      <Select label="جایی که مقدار قرار می‌گیرد" value={ctx} onChange={setCtx} options={CONTEXTS.map((x) => ({ v: x.id, label: x.label }))} />
      <KV k="الگوی صفحه" v={<Mono>{c.place}</Mono>} />
      <KV k="قاعدهٔ کدگذاری" v={c.rule} />
      <KV k="بدون کدگذاری: برچسب‌هایی که مرورگر می‌بیند" v={findTagLike(input).length ? <Mono tone="bad">{findTagLike(input).join(' ')}</Mono> : 'هیچ'} />
      <KV k="با کدگذاری" v={<Mono wrap>{enc}</Mono>} />
      <Verdict ok={findTagLike(enc).length === 0}>{findTagLike(enc).length === 0 ? 'پس از کدگذاری برچسب فعالی نمی‌ماند' : 'برچسب هنوز فعال است'}</Verdict>
      <Seg value={policy} onChange={setPolicy} label="سیاست CSP" options={(Object.keys(POLICIES) as Policy[]).map((k) => ({ v: k, label: POLICIES[k].label }))} />
      <KV k="سربرگ" v={<Mono>{POLICIES[policy].header}</Mono>} />
      <Table head={['قطعهٔ اسکریپت', 'نتیجه']} rows={SNIPPETS.map((s) => [s.label, <Badge key={s.id} tone={cspBlocks(policy, s.kind) ? 'ok' : 'warn'}>{cspBlocks(policy, s.kind) ? 'مسدود' : 'اجرا می‌شود'}</Badge>])} />
      <Callout kind="tip">CSP لایهٔ دوم است؛ دفاع اصلی کدگذاری درست خروجی بر اساس بافت است.</Callout>
    </Stack>
  )
}

const Csrf = () => {
  const [token, setToken] = useState(false)
  const [origin, setOrigin] = useState(false)
  const [sameSite, setSameSite] = useState<SameSite>('None')
  const [attack, setAttack] = useState(true)
  const r = simulate({ token, origin, sameSite, attack })
  return (
    <Stack>
      <Toggle label="شبیه‌سازی حملهٔ CSRF" checked={attack} onChange={setAttack} />
      <Seg value={sameSite} onChange={setSameSite} label="SameSite کوکی" options={[{ v: 'None', label: 'None' }, { v: 'Lax', label: 'Lax' }, { v: 'Strict', label: 'Strict' }]} />
      <Toggle label="توکن ضدجعل (CSRF token)" checked={token} onChange={setToken} />
      <Toggle label="بررسی Origin/Referer" checked={origin} onChange={setOrigin} />
      <div className="kit-rows">
        {r.steps.map((s, i) => (
          <div key={i} className={'kit-row ' + (s.tone === 'bad' ? 'fail' : s.tone === 'ok' ? 'block' : 'detect')}>
            <span>
              {fa(i + 1)}. {s.label}
            </span>
          </div>
        ))}
      </div>
      <Verdict ok={!r.accepted || !attack}>{r.reason}</Verdict>
    </Stack>
  )
}

const Owasp = () => {
  const [on, setOn] = useState<Record<MisId, boolean>>({ creds: true, debug: true, errors: true, admin: true, testpages: true, secrets: true })
  const [serverAuthz, setServerAuthz] = useState(false)
  const s = { on, serverAuthz }
  const e = exposure(s)
  const lvl = levelOf(e)
  const fx = fixes(s)
  return (
    <Stack>
      {ITEMS.map((it) => (
        <Toggle key={it.id} label={it.label} hint={`وزن ${fa(it.weight)}`} checked={on[it.id]} onChange={(v) => setOn({ ...on, [it.id]: v })} />
      ))}
      <Toggle label="مجوزدهی در سمت سرور برای هر درخواست" hint={`نبودنش ${fa(AUTHZ_WEIGHT)} امتیاز خطر دارد`} checked={serverAuthz} onChange={setServerAuthz} />
      <Meter value={e / 100} tone={lvl === 'low' ? 'ok' : lvl === 'mid' ? 'warn' : 'bad'} label="میزان در معرض خطر" right={fa(e)} />
      {fx.length === 0 ? <Verdict ok>همهٔ موارد اصلاح شده‌اند</Verdict> : fx.map((f) => <div key={f} className="kit-row fail"><span>{f}</span></div>)}
      <Callout kind="note">کنترل دسترسی شکسته و پیکربندی نادرست در صدر ریسک‌های رایج وب‌اند.</Callout>
    </Stack>
  )
}

const Overflow = () => {
  const [input, setInput] = useState('ABCDEFGHIJKL')
  const [bounds, setBounds] = useState(false)
  const [memorySafe, setMemorySafe] = useState(false)
  const r = simulateWrite(input.slice(0, 20), { bounds, memorySafe })
  const msg = { ok: 'داخل بافر ماند', truncated: 'ورودی بریده شد', corrupted: 'حافظهٔ مجاور خراب شد', exception: 'برنامه خطا داد و نوشتن انجام نشد' }[r.status]
  return (
    <Stack>
      <Field label={`ورودی (بافر ${fa(BUFFER_SIZE)} خانه‌ای)`} value={input} onChange={setInput} ltr mono />
      <Toggle label="بررسی مرز (bounds check)" checked={bounds} onChange={setBounds} />
      <Toggle label="زبان امن از نظر حافظه" checked={memorySafe} onChange={setMemorySafe} />
      <div style={{ display: 'flex', gap: 4, direction: 'ltr', flexWrap: 'wrap' }}>
        {r.cells.map((c, i) => (
          <div
            key={i}
            style={{
              width: 34,
              height: 34,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 8,
              fontFamily: 'monospace',
              border: '1px solid var(--line, #8884)',
              background: c.corrupted ? 'var(--bad-s)' : c.owner === 'buffer' ? 'var(--acc-s, #5ee1ff22)' : c.owner === 'flag' ? 'var(--warn-s)' : 'var(--info-s)'
            }}
          >
            {c.value ?? ''}
          </div>
        ))}
      </div>
      <small className="mute">خانه‌های اول بافر، سپس پرچم مجوز و آدرس بازگشت (نمایش آموزشی)</small>
      <Verdict ok={r.status === 'ok' || r.status === 'truncated' || r.status === 'exception'}>{msg}</Verdict>
      {r.overflow > 0 && <Callout kind="warn">{fa(r.overflow)} خانه خارج از بافر نوشته شد؛ ممکن است مقدار پرچم یا کنترل اجرا عوض شود.</Callout>}
    </Stack>
  )
}

const SupplyChain = () => {
  const [pkgs, setPkgs] = useState<Pkg[]>(initialPkgs())
  const act = (id: string, a: Action) => setPkgs(apply(pkgs, id, a))
  const total = totalRisk(pkgs)
  const row = (p: Pkg, depth: number) => (
    <div key={p.id} className={'kit-row ' + (riskOf(p) > 20 ? 'fail' : riskOf(p) > 6 ? 'detect' : 'block')} style={{ marginInlineStart: depth * 18 }}>
      <div>
        <b>{p.name}</b> <Mono>{p.version}</Mono>
        <small>
          {p.vuln ? `آسیب‌پذیری ${p.vuln.sev}؛ ` : ''}
          {p.abandoned ? 'رهاشده؛ ' : ''}
          امضا: {p.sig === 'valid' ? 'معتبر' : p.sig === 'invalid' ? 'نامعتبر' : 'ندارد'} {p.verified ? '(بررسی شد)' : ''}
        </small>
      </div>
      {!p.removed ? (
        <Row>
          {p.vuln && <Btn small onClick={() => act(p.id, 'update')}>به‌روزرسانی</Btn>}
          <Btn small onClick={() => act(p.id, 'verify')}>بررسی امضا</Btn>
          <Btn small onClick={() => act(p.id, 'pin')}>قفل نسخه</Btn>
          <Btn small onClick={() => act(p.id, 'remove')}>حذف</Btn>
        </Row>
      ) : (
        <Badge tone="mute">حذف شد</Badge>
      )}
    </div>
  )
  const tree = (parent: string | null, depth: number): React.ReactNode[] => childrenOf(pkgs, parent).flatMap((p) => [row(p, depth), ...tree(p.id, depth + 1)])
  return (
    <Stack>
      <Meter value={Math.min(1, total / 120)} tone={total < 20 ? 'ok' : total < 60 ? 'warn' : 'bad'} label="ریسک زنجیرهٔ تأمین" right={fa(total)} />
      <div className="kit-rows">{tree(null, 0)}</div>
      <Callout kind="note">وابستگی‌های غیرمستقیم هم بخشی از سطح حمله‌اند؛ فهرست اجزا، به‌روزرسانی و بررسی اصالت لازم است.</Callout>
      <Btn onClick={() => setPkgs(initialPkgs())}>بازنشانی</Btn>
    </Stack>
  )
}

const OsHardening = () => {
  const [on, setOn] = useState<Record<HardId, boolean>>({ daily: false, updates: false, services: false, perms: false, nocrack: false, av: true })
  const s = hardScore(on)
  const v = hardVerdict(on)
  const text = { avOnly: 'فقط آنتی‌ویروس کافی نیست؛ لایه‌های دیگر را اضافه کنید.', weak: 'سخت‌سازی ضعیف است.', fair: 'وضعیت متوسط؛ چند مورد باقی مانده.', strong: 'سخت‌سازی خوب و چندلایه است.' }[v]
  return (
    <Stack>
      {CHECKS.map((c) => (
        <Toggle key={c.id} label={c.label} hint={c.hint} checked={on[c.id]} onChange={(x) => setOn({ ...on, [c.id]: x })} />
      ))}
      <Meter value={s / 100} tone={s >= 85 ? 'ok' : s >= 50 ? 'warn' : 'bad'} label="امتیاز سخت‌سازی" right={fa(s)} />
      <Verdict ok={v === 'strong' || v === 'fair'}>{text}</Verdict>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = {
  'input-trust': InputTrust,
  sqli: Sqli,
  xss: Xss,
  csrf: Csrf,
  owasp: Owasp,
  overflow: Overflow,
  'supply-chain': SupplyChain,
  'os-hardening': OsHardening
}
