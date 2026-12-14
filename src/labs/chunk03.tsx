export function FlipLab({ cards, intro }: { cards: Card[]; intro?: ReactNode }) {
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [know, setKnow] = useState<Record<number, boolean>>({})
  const c = cards[i]
  const go = (k: number) => {
    setI((k + cards.length) % cards.length)
    setFlip(false)
  }
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      <Meter value={Object.values(know).filter(Boolean).length / cards.length} tone="ok" label={`کارت ${fa(i + 1)} از ${fa(cards.length)}`} right={`${fa(Object.values(know).filter(Boolean).length)} می‌دانم`} />
      <button type="button" className={'kit-flip' + (flip ? ' back' : '')} onClick={() => setFlip(!flip)}>
        {c.tag && <Badge tone="acc">{c.tag}</Badge>}
        <span>{flip ? c.back : c.front}</span>
        <small className="mute">{flip ? 'برای برگشت بزنید' : 'برای دیدن پاسخ بزنید'}</small>
      </button>
      <Row>
        <Btn onClick={() => go(i - 1)}>قبلی</Btn>
        <Btn
          kind={know[i] ? 'primary' : 'default'}
          onClick={() => {
            setKnow({ ...know, [i]: true })
            go(i + 1)
          }}
        >
          می‌دانم
        </Btn>
        <Btn
          onClick={() => {
            setKnow({ ...know, [i]: false })
            go(i + 1)
          }}
        >
          مرور کنم
        </Btn>
        <Btn onClick={() => go(i + 1)}>بعدی</Btn>
      </Row>
    </Stack>
  )
}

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

