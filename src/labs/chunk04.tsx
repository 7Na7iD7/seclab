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

import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { BitRow, Btn, Callout, Field, KV, Mono, Row, Slider, Stack, Table, Verdict } from '@/ui'
import { buf, concat, flipBit, fromUtf8, randomBytes, toBin, toHex, utf8, xor } from '@/core/bytes'
import { bestShift, caesar, keyspaceSeconds, lcg } from '@/core/c04-classic'
import { fa, humanTime } from '@/lib/format'

const Caesar = () => {
  const [text, setText] = useState('HELLO')
  const [k, setK] = useState(3)
  const c = caesar(text, k)
  const guess = bestShift(c)
  return (
    <Stack>
      <Field label="متن آشکار (لاتین)" value={text} onChange={setText} ltr mono />
      <Slider label="کلید k" value={k} min={0} max={25} onChange={setK} />
      <KV k="C = (P + k) mod 26" v={c} mono />
      <KV k="حدس خودکار مهاجم" v={`k = ${guess} → ${caesar(c, -guess)}`} mono />
      <div className="kit-rows">
        {Array.from({ length: 26 }, (_, i) => (
          <div key={i} className={'kit-row' + (i === k ? ' block' : '')} style={{ padding: '3px 12px' }}>
            <Mono>
              k={i} {caesar(c, -i)}
            </Mono>
          </div>
        ))}
      </div>
      <Callout kind="warn">فقط ۲۶ کلید ممکن است؛ همه را می‌توان آزمود.</Callout>
    </Stack>
  )
}

const XorOtp = () => {
  const [p, setP] = useState('A')
  const [key, setKey] = useState(() => randomBytes(1))
  const [reuse, setReuse] = useState(false)
  const pb = utf8(p.slice(0, 1) || 'A')
  const k = key.slice(0, 1)
  const c = xor(pb, k)
  const p2 = utf8('B')
  const c2 = xor(p2, k)
  return (
    <Stack>
      <Field label="یک نویسه" value={p} onChange={setP} maxLength={1} ltr mono />
      <KV k="P" v={<BitRow bits={toBin(pb)} />} />
      <KV k="K" v={<BitRow bits={toBin(k)} />} />
      <KV k="C = P ⊕ K" v={<BitRow bits={toBin(c)} />} />
      <KV k="C ⊕ K" v={<BitRow bits={toBin(xor(c, k))} />} />
      <Row>
        <Btn onClick={() => setKey(randomBytes(1))}>کلید تصادفی تازه</Btn>
        <Btn active={reuse} onClick={() => setReuse(!reuse)}>
          استفادهٔ مجدد از کلید
        </Btn>
      </Row>
      {reuse && (
        <Callout kind="warn" title="کلید تکراری">
          <KV k="C1 ⊕ C2" v={<BitRow bits={toBin(xor(c, c2))} />} />
          <KV k="P1 ⊕ P2" v={<BitRow bits={toBin(xor(pb, p2))} />} />
          دو مقدار یکسان‌اند؛ کلید حذف شد و مهاجم الگوی متن‌ها را می‌گیرد.
        </Callout>
      )}
    </Stack>
  )
}

const aesKey = (usage: KeyUsage[], name: string) => crypto.subtle.generateKey({ name, length: 256 }, true, usage)

