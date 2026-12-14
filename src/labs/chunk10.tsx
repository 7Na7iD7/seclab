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

import { useEffect, useState, type ComponentType } from 'react'
import { buf, fromUtf8, toHex, utf8 } from '@/core/bytes'
import { sha256 } from '@/core/hash'
import { Callout, Field, KV, Mono, Stack, Verdict } from '@/ui'
import { ClassifyLab, FlowLab, ScenarioLab } from '../kit'

const AssetMap = () => (
  <ClassifyLab
    intro="هر عبارت را در دستهٔ درست قرار دهید."
    cats={['دارایی', 'تهدید', 'آسیب‌پذیری', 'پیامد']}
    items={[
      { t: 'پایگاه دادهٔ نمرات دانشگاه', a: 0, why: 'چیزی با ارزش برای سازمان است.' },
      { t: 'مهاجمی که می‌خواهد نمره‌ها را تغییر دهد', a: 1, why: 'عامل بالقوهٔ زیان‌بار، تهدید است.' },
      { t: 'نسخهٔ قدیمی نرم‌افزار که وصله نشده', a: 2, why: 'ضعفی که قابل سوءاستفاده است.' },
      { t: 'نمرهٔ دانشجویان بدون مجوز تغییر کرده است', a: 3, why: 'اثر وقوع حمله، پیامد است.' },
      { t: 'گذرواژهٔ ساده و رایج مدیر', a: 2, why: 'ضعف در کنترل هویت است.' },
      { t: 'کلید رمزنگاری سرور', a: 0, why: 'کلید هم دارایی با ارزش است.' }
    ]}
  />
)

const CiaSorter = () => (
  <ClassifyLab
    intro="کدام ضلع مثلث CIA نقض شده است؟"
    cats={['محرمانگی', 'یکپارچگی', 'دسترس‌پذیری']}
    items={[
      { t: 'فهرست نمرات روی یک وب‌سایت عمومی منتشر شد.', a: 0, why: 'افشای اطلاعات به افراد غیرمجاز.' },
      { t: 'مبلغ یک تراکنش در مسیر تغییر کرد.', a: 1, why: 'تغییر بدون مجوز داده.' },
      { t: 'سامانهٔ ثبت‌نام زیر حملهٔ DDoS از دسترس خارج شد.', a: 2, why: 'سرویس برای کاربر مجاز در دسترس نیست.' },
      { t: 'دیسک سرور خراب شد و پشتیبان نداشت.', a: 2, why: 'داده در زمان نیاز در دسترس نیست.' },
      { t: 'گذرواژه‌ها در یک لاگ عمومی دیده شد.', a: 0, why: 'افشای اطلاعات محرمانه.' },
      { t: 'کسی نمرهٔ دانشجو را در پایگاه داده ویرایش کرد.', a: 1, why: 'یکپارچگی داده نقض شده.' }
    ]}
  />
)

const AaaaFlow = () => (
  <FlowLab
    intro="مسیر ورود یک دانشجو به پرتال."
    steps={[
      { title: 'شناسایی', body: 'دانشجو شمارهٔ دانشجویی را وارد می‌کند و خودش را معرفی می‌کند.' },
      { title: 'احراز هویت', body: 'با گذرواژه و عامل دوم ثابت می‌کند همان است که ادعا کرده است.' },
      { title: 'مجوزدهی', body: 'سامانه تصمیم می‌گیرد او فقط نمرات خودش را ببیند.' },
      { title: 'حسابرسی', body: 'مشاهدهٔ مهم و تغییرات در لاگ ثبت می‌شود تا بعداً قابل بررسی باشد.' }
    ]}
  />
)

const Principles = () => (
  <ClassifyLab
    intro="کدام اصل طراحی امن زیر پا گذاشته شده است؟"
    cats={['حداقل اختیار', 'پیش‌فرض امن', 'دفاع در عمق', 'تفکیک وظایف']}
    items={[
      { t: 'حساب روزمرهٔ کارمند دسترسی مدیر دارد.', a: 0, why: 'دسترسی بیش از نیاز وظیفه است.' },
      { t: 'سرویس جدید با درگاه‌های باز برای همه راه‌اندازی شد.', a: 1, why: 'دسترسی پیش‌فرض باید بسته باشد.' },
      { t: 'کل امنیت به یک فایروال وابسته است.', a: 2, why: 'یک کنترل واحد کافی نیست.' },
      { t: 'یک نفر هم پرداخت را ثبت و هم تأیید می‌کند.', a: 3, why: 'عملیات حساس باید بین چند نقش تقسیم شود.' },
      { t: 'پیش از هر دسترسی به پروندهٔ نمره مجوز بررسی نمی‌شود.', a: 2, why: 'میانجی‌گری کامل هم لایهٔ کنترل را کامل می‌کند.' }
    ]}
  />
)

const Csf = () => (
  <FlowLab
    intro="رخداد: کارمندی روی پیوند فیشینگ کلیک می‌کند."
    steps={[
      { title: 'حاکمیت', body: 'مسئولیت‌ها و سیاست پاسخ به رخداد از قبل مشخص شده است.' },
      { title: 'شناسایی', body: 'می‌دانیم کدام دارایی‌ها و حساب‌ها حساس‌اند.' },
      { title: 'حفاظت', body: 'MFA، حداقل اختیار و پشتیبان، اثر حساب سرقت‌شده را محدود می‌کنند.' },
      { title: 'کشف', body: 'ورود غیرعادی در پایش دیده می‌شود و هشدار می‌دهد.' },
      { title: 'پاسخ', body: 'نشست‌ها قطع، گذرواژه عوض و دامنهٔ رخداد بررسی می‌شود.' },
      { title: 'بازیابی', body: 'سرویس با اطمینان برمی‌گردد و درس‌آموخته اعمال می‌شود.' }
    ]}
  />
)

const Cast = () => (
  <ScenarioLab
    intro="کانال آلیس به باب را با کنترل‌ها امن کنید."
    initial={[]}
    toggles={[
      { id: 'enc', label: 'رمزنگاری پیام', hint: 'محتوا برای ایو خوانا نیست' },
      { id: 'mac', label: 'بررسی یکپارچگی (MAC/امضا)', hint: 'تغییر پیام کشف می‌شود' },
