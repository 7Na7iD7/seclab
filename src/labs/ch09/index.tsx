import { useMemo, useState, type ComponentType } from 'react'
import { CAPS, CAP_LABEL, EVENTS, TOOLS, TOOL_LABEL, coverage, totalCoverage, type Tool } from '@/core/c09-defense'
import { SAMPLE_PACKETS, ZONE_LABEL, defaultRules, describe, evaluate, findShadowed, type Rule } from '@/core/c09-firewall'
import { NODES, ZONE_LABEL as SEG_ZONE, crownReached, edges, reachable } from '@/core/c09-segment'
import { PROPS, WIFI, wifiRisk, wifiTone, type WifiKind } from '@/core/c09-wifi'
import { decide, perimeter, type Network, type Posture, type Privilege, type Sensitivity } from '@/core/c09-zerotrust'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Row, Seg, Stack, Table, Toggle, Verdict } from '@/ui'

const Firewall = () => {
  const [rules, setRules] = useState<Rule[]>(defaultRules())
  const shadows = useMemo(() => findShadowed(rules), [rules])
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= rules.length) return
    const n = [...rules]
    ;[n[i], n[j]] = [n[j], n[i]]
    setRules(n)
  }
  const flip = (i: number) => setRules(rules.map((r, k) => (k === i ? { ...r, action: r.action === 'allow' ? 'deny' : 'allow' } : r)))
  return (
    <Stack>
      <div className="kit-rows">
        {rules.map((r, i) => {
          const sh = shadows.find((s) => s.index === i)
          return (
            <div key={r.id} className={'kit-row ' + (r.action === 'allow' ? 'detect' : 'block')}>
              <div>
                <b>
                  {fa(i + 1)}. {r.action === 'allow' ? 'مجاز' : 'ممنوع'}
                </b>
                <small>{describe(r)}</small>
                {sh && <small className="why">این قاعده هرگز اجرا نمی‌شود؛ قاعدهٔ {fa(sh.by + 1)} پیش از آن همهٔ بسته‌هایش را می‌گیرد{sh.redundant ? ' (زائد)' : ' (با نتیجهٔ متفاوت؛ خطرناک)'}</small>}
              </div>
              <Row>
                <Btn small onClick={() => move(i, -1)}>▲</Btn>
                <Btn small onClick={() => move(i, 1)}>▼</Btn>
                <Btn small onClick={() => flip(i)}>تغییر عمل</Btn>
              </Row>
            </div>
          )
        })}
        <div className="kit-row block">
          <div>
            <b>قاعدهٔ پایانی ضمنی: ممنوع</b>
            <small>هر چیزی که با قاعده‌ای نخواند، رد می‌شود (deny by default).</small>
          </div>
        </div>
      </div>
      <Table
        head={['بسته', 'نتیجه', 'قاعده']}
        rows={SAMPLE_PACKETS.map((p) => {
          const v = evaluate(rules, p)
          return [
            `${p.proto.toUpperCase()}/${fa(p.port)} ${ZONE_LABEL[p.src]} ← ${ZONE_LABEL[p.dst]}`,
            <Badge key="b" tone={v.action === 'allow' ? 'warn' : 'ok'}>{v.action === 'allow' ? 'عبور' : 'رد'}</Badge>,
            v.index < 0 ? 'پیش‌فرض' : fa(v.index + 1)
          ]
        })}
      />
      <Btn onClick={() => setRules(defaultRules())}>بازنشانی</Btn>
      <Callout kind="tip">اولین قاعدهٔ منطبق تصمیم می‌گیرد؛ ترتیب مهم است و باید دسترسی‌های لازم را صریحاً باز کرد.</Callout>
    </Stack>
  )
}

const DefenseTools = () => {
  const [on, setOn] = useState<Tool[]>(['ids'])
  const toggle = (t: Tool) => setOn(on.includes(t) ? on.filter((x) => x !== t) : [...on, t])
  const total = totalCoverage(on)
  return (
    <Stack>
      <Row>
        {TOOLS.map((t) => (
          <Toggle key={t} label={TOOL_LABEL[t]} checked={on.includes(t)} onChange={() => toggle(t)} />
        ))}
      </Row>
      <Meter value={total} tone={total > 0.75 ? 'ok' : total > 0.4 ? 'warn' : 'bad'} label="پوشش کل" right={fa(Math.round(total * 100)) + '٪'} />
      <Table
        head={['رویداد', ...CAPS.map((c) => CAP_LABEL[c])]}
        rows={EVENTS.map((e) => {
          const c = coverage(e.id, on)
          return [<span key="e">{e.label}<br /><small>{e.note}</small></span>, ...CAPS.map((k) => (c.caps[k].length ? <Badge key={k} tone="ok">{c.caps[k].map((t) => TOOL_LABEL[t]).join('، ')}</Badge> : <Badge key={k} tone="mute">-</Badge>))]
        })}
      />
      <Callout kind="note">IDS فقط هشدار می‌دهد، IPS مسدود هم می‌کند، EDR روی میزبان است، SIEM لاگ‌ها را همبسته می‌کند. هیچ ابزاری همه‌چیز را پوشش نمی‌دهد.</Callout>
    </Stack>
  )
}

const Segmentation = () => {
  const [seg, setSeg] = useState(false)
  const [start, setStart] = useState('g1')
  const reach = reachable(start, seg)
  const crown = crownReached(start, seg)
  const es = edges(seg)
  const by = Object.fromEntries(NODES.map((n) => [n.id, n]))
  return (
    <Stack>
      <Row>
        <Btn active={!seg} onClick={() => setSeg(false)}>شبکهٔ تخت</Btn>
        <Btn active={seg} onClick={() => setSeg(true)}>شبکهٔ بخش‌بندی‌شده</Btn>
      </Row>
      <svg viewBox="0 0 520 190" style={{ width: '100%', maxHeight: 260 }}>
        {es.map(([a, b], i) => (
          <line key={i} x1={by[a].x} y1={by[a].y} x2={by[b].x} y2={by[b].y} stroke="currentColor" opacity={seg ? 0.5 : 0.08} />
        ))}
        {NODES.map((n) => {
          const hit = reach.includes(n.id)
          const col = n.id === start ? 'var(--warn)' : hit ? 'var(--bad)' : 'var(--ok)'
          return (
            <g key={n.id} onClick={() => setStart(n.id)} style={{ cursor: 'pointer' }}>
              <circle cx={n.x} cy={n.y} r={n.crown ? 18 : 14} fill={col} opacity={0.85} stroke={n.crown ? 'var(--acc)' : 'none'} strokeWidth={3} />
              <text x={n.x} y={n.y + 32} textAnchor="middle" fontSize="10" fill="currentColor">{n.label}</text>
            </g>
          )
        })}
      </svg>
      <Callout kind="note">روی یک گره بزنید تا مهاجم از آنجا شروع کند. حلقهٔ درشت‌تر دارایی کلیدی است.</Callout>
      <Table head={['شروع نفوذ', 'گره‌های در دسترس', 'دارایی کلیدی در خطر']} rows={[[by[start].label + ' (' + SEG_ZONE[by[start].zone] + ')', fa(reach.length), crown.length ? crown.map((c) => by[c].label).join('، ') : 'هیچ']]} />
      <Verdict ok={crown.length === 0}>{crown.length === 0 ? 'حرکت جانبی به دارایی کلیدی نمی‌رسد' : 'مهاجم به دارایی کلیدی می‌رسد'}</Verdict>
    </Stack>
  )
}

const VpnWifi = () => {
  const [kind, setKind] = useState<WifiKind>('wpa2')
  const [strong, setStrong] = useState(true)
  const [sep, setSep] = useState(true)
  const risk = wifiRisk(kind, strong, sep)
  return (
    <Stack>
      <Seg value={kind} onChange={setKind} options={(Object.keys(WIFI) as WifiKind[]).map((k) => ({ v: k, label: WIFI[k].label }))} />
      <Toggle label="رمز عبور قوی" checked={strong} onChange={setStrong} />
      <Toggle label="شبکهٔ مهمان جدا از شبکهٔ داخلی" checked={sep} onChange={setSep} />
      <Meter value={risk / 100} tone={wifiTone(risk)} label="ریسک شبکه" right={fa(risk) + '٪'} />
      <Callout kind="note">{WIFI[kind].note}</Callout>
      <Table
        head={['ویژگی', 'VPN', 'TLS']}
        rows={PROPS.map((p) => [p.label, <Badge key="v" tone={p.vpn ? 'ok' : 'bad'}>{p.vpn ? 'بله' : 'خیر'}</Badge>, <Badge key="t" tone={p.tls ? 'ok' : 'bad'}>{p.tls ? 'بله' : 'خیر'}</Badge>])}
      />
      <Callout kind="warn">VPN امنیت دستگاه یا سایت مقصد را تضمین نمی‌کند؛ فقط مسیر را رمز می‌کند.</Callout>
    </Stack>
  )
}

const dec = { allow: ['ok', 'مجاز'], stepup: ['warn', 'نیازمند تأیید بیشتر'], deny: ['bad', 'رد'] } as const

const ZeroTrust = () => {
  const [mfa, setMfa] = useState(true)
  const [posture, setPosture] = useState<Posture>('healthy')
  const [privilege, setPrivilege] = useState<Privilege>('user')
  const [sensitivity, setSensitivity] = useState<Sensitivity>('mid')
  const [network, setNetwork] = useState<Network>('home')
  const [vpn, setVpn] = useState(false)
  const input = { mfa, posture, privilege, sensitivity, network }
  const r = decide(input)
  const p = perimeter(input, vpn)
  return (
    <Stack>
      <Toggle label="تأیید هویت چندعاملی" checked={mfa} onChange={setMfa} />
      <Seg value={posture} onChange={setPosture} label="وضعیت دستگاه" options={[{ v: 'healthy', label: 'سالم' }, { v: 'outdated', label: 'قدیمی' }, { v: 'unmanaged', label: 'مدیریت‌نشده' }]} />
      <Seg value={privilege} onChange={setPrivilege} label="سطح کاربر" options={[{ v: 'user', label: 'کاربر عادی' }, { v: 'admin', label: 'مدیر' }]} />
      <Seg value={sensitivity} onChange={setSensitivity} label="حساسیت منبع" options={[{ v: 'low', label: 'کم' }, { v: 'mid', label: 'متوسط' }, { v: 'high', label: 'زیاد' }]} />
      <Seg value={network} onChange={setNetwork} label="شبکه" options={[{ v: 'office', label: 'اداره' }, { v: 'home', label: 'خانه' }, { v: 'public', label: 'عمومی' }]} />
      <Toggle label="VPN وصل است" checked={vpn} onChange={setVpn} />
      <Verdict ok={r.decision === 'allow'}>
        اعتماد صفر: <Badge tone={dec[r.decision][0]}>{dec[r.decision][1]}</Badge>
      </Verdict>
      {[...r.deny, ...r.step].map((t) => <div key={t} className="kit-row fail"><span>{t}</span></div>)}
      {r.ok.map((t) => <div key={t} className="kit-row block"><span>{t}</span></div>)}
      <Callout kind="warn" title="مدل محیطی قدیمی">
        تصمیم مبتنی بر پیرامون: {p === 'allow' ? 'مجاز' : 'رد'}؛ این مدل فقط به محل شبکه یا VPN نگاه می‌کند و وضعیت دستگاه و حساسیت منبع را نمی‌بیند.
      </Callout>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { firewall: Firewall, 'defense-tools': DefenseTools, segmentation: Segmentation, 'vpn-wifi': VpnWifi, zerotrust: ZeroTrust }
