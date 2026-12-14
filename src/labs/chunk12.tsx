  }, [])
  const alg = { name: 'ECDSA', hash: 'SHA-256' }
  useEffect(() => {
    if (!pair) return
    crypto.subtle.sign(alg, pair.privateKey, buf(utf8(signed))).then((s) => setSig(toHex(s)))
  }, [pair, signed])
  useEffect(() => {
    if (!pair || !other || !sig) return
    let live = true
    ;(async () => {
      const s = new Uint8Array(sig.match(/../g)!.map((h) => parseInt(h, 16)))
      const good = await crypto.subtle.verify(alg, pair.publicKey, buf(s), buf(utf8(msg)))
      const wrongKey = await crypto.subtle.verify(alg, other.publicKey, buf(s), buf(utf8(signed)))
      const digest = toHex(await sha256(msg))
      if (live) setRes({ good, wrongKey, digest })
    })()
    return () => {
      live = false
    }
  }, [pair, other, sig, msg, signed])
  if (!pair) return <div className="lab-load">در حال تولید کلید…</div>
  return (
    <Stack>
      <Field label="سند امضاشده توسط دانشگاه" value={signed} onChange={setSigned} />
      <KV k="امضا" v={<Mono wrap>{sig.slice(0, 64)}…</Mono>} />
      <Field label="سندی که گیرنده دریافت کرده (قابل دست‌کاری)" value={msg} onChange={setMsg} />
      <KV k="SHA-256 دریافتی" v={<Mono wrap>{res.digest}</Mono>} />
      <Verdict ok={res.good}>{res.good ? 'امضا معتبر است' : 'امضا معتبر نیست؛ سند تغییر کرده'}</Verdict>
      <Verdict ok={!res.wrongKey}>بررسی با کلید عمومی دیگران: {res.wrongKey ? 'معتبر' : 'رد می‌شود'}</Verdict>
    </Stack>
  )
}

const CERT = [
  { id: 'chain', label: 'زنجیرهٔ اعتماد به یک CA معتبر', bad: 'CA ناشناخته' },
  { id: 'domain', label: 'نام دامنه با گواهی می‌خواند', bad: 'نام دامنه نمی‌خواند' },
  { id: 'time', label: 'گواهی منقضی نشده', bad: 'گواهی منقضی است' }
]

const Tls = () => {
  const [on, setOn] = useState({ chain: true, domain: true, time: true })
  const bad = CERT.filter((c) => !on[c.id as keyof typeof on])
  return (
    <Stack>
      <FlowLab
        steps={[
          { title: 'ClientHello', body: 'مرورگر نسخه‌ها و الگوریتم‌های پشتیبانی‌شده و سهم کلید خود را می‌فرستد.' },
          { title: 'گواهی سرور', body: 'سرور گواهی امضاشدهٔ CA و سهم کلید خود را ارسال می‌کند.' },
          { title: 'توافق کلید', body: 'دو طرف با ECDHE کلیدهای جلسه را می‌سازند.' },
          { title: 'Finished', body: 'دو طرف با کلید مشترک درستی کل دست‌دهی را تأیید می‌کنند.' },
          { title: 'داده با AEAD', body: 'درخواست‌های HTTP با رمز متقارن و برچسب اصالت منتقل می‌شوند.' }
        ]}
      />
      <b>اعتبارسنجی گواهی توسط مرورگر</b>
      {CERT.map((c) => (
        <Toggle key={c.id} label={c.label} checked={on[c.id as keyof typeof on]} onChange={(v) => setOn({ ...on, [c.id]: v })} />
      ))}
      {bad.length === 0 ? <Verdict ok>قفل نمایش داده می‌شود؛ ولی به معنای قابل اعتماد بودن محتوا نیست.</Verdict> : <Verdict ok={false}>هشدار گواهی: {bad.map((b) => b.bad).join('، ')}</Verdict>}
    </Stack>
  )
}

const RULES: [RegExp, string][] = [
  [/AKIA[0-9A-Z]{16}/, 'کلید دسترسی ابری'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'کلید خصوصی'],
  [/(password|passwd|pwd|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"]{4,}['"]/i, 'راز ثابت داخل کد']
]

const KeyMgmt = () => {
  const [code, setCode] = useState('const apiKey = "sk_live_abcd1234efgh";\nconst db = connect(process.env.DB_URL);\npassword = "admin123"')
  const hits = code.split('\n').flatMap((l, i) => RULES.filter(([re]) => re.test(l)).map(([, t]) => ({ i: i + 1, t })))
  return (
    <Stack>
      <Field label="قطعه کد" value={code} onChange={setCode} rows={5} ltr mono />
      {hits.length === 0 ? <Verdict ok>موردی یافت نشد.</Verdict> : hits.map((h, k) => <div className="kit-row fail" key={k}><span>خط {fa(h.i)}: {h.t}</span><Badge tone="bad">راز</Badge></div>)}
      <Callout kind="tip" title="راه‌حل">راز را در Secret Manager یا Key Store نگه دارید، با متغیر محیطی/سرویس بخوانید، و پس از افشا کلید را بچرخانید و باطل کنید.</Callout>
      <Btn onClick={() => setCode('const apiKey = process.env.API_KEY;')}>نسخهٔ اصلاح‌شده</Btn>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { keypair: KeyPair, 'rsa-toy': RsaToy, dh: Dh, signature: Signature, tls: Tls, keymgmt: KeyMgmt }

import { useState, type ComponentType } from 'react'
import { fa } from '@/lib/format'
import { Badge, Callout, KV, Meter, Row, Seg, Slider, Stack, Toggle } from '@/ui'
import { ClassifyLab, OrderLab } from '../kit'

const Terms = () => (
  <ClassifyLab
    intro="هر مورد کدام اصطلاح است؟"
    cats={['تهدید', 'آسیب‌پذیری', 'حمله', 'اکسپلویت', 'کنترل', 'ریسک']}
    items={[
      { t: 'کارمند ناراضی با دسترسی داخلی', a: 0, why: 'عاملی که می‌تواند آسیب بزند.' },
      { t: 'نسخهٔ قدیمی نرم‌افزار با ضعف شناخته‌شده', a: 1, why: 'ضعفی قابل سوءاستفاده.' },
      { t: 'ارسال ایمیل فیشینگ به دانشجویان', a: 2, why: 'تلاش عملی برای نقض امنیت.' },
      { t: 'کدی که از یک نقص سرویس بهره می‌گیرد', a: 3, why: 'روش بهره‌برداری از آسیب‌پذیری.' },
      { t: 'فعال‌سازی MFA روی حساب مدیر', a: 4, why: 'اقدامی برای کاهش ریسک.' },
      { t: 'احتمال و پیامد افشای پروندهٔ دانشجویان', a: 5, why: 'ترکیب احتمال و پیامد برای یک دارایی.' }
    ]}
  />
)

const Ids = () => (
  <ClassifyLab
    intro="این پرسش را کدام نام پاسخ می‌دهد؟"
    cats={['CWE', 'CVE', 'NVD', 'CVSS', 'CAPEC']}
    items={[
      { t: 'اشتباه از چه نوعی است؟ (مثلاً تزریق SQL)', a: 0, why: 'CWE طبقه‌بندی ضعف‌هاست.' },
      { t: 'کدام آسیب‌پذیری مشخص گزارش شده؟ (CVE-2021-44228)', a: 1, why: 'CVE شناسهٔ یکتا برای آسیب‌پذیری مشخص است.' },
      { t: 'داده‌ها و اطلاعات فنی تکمیلی آن کجاست؟', a: 2, why: 'NVD پایگاه ملی آسیب‌پذیری NIST است.' },
      { t: 'شدت فنی آن از ۰ تا ۱۰ چقدر است؟', a: 3, why: 'CVSS امتیاز شدت است.' },
      { t: 'مهاجم معمولاً از چه الگوی رفتاری استفاده می‌کند؟', a: 4, why: 'CAPEC الگوهای حمله را فهرست می‌کند.' }
    ]}
  />
)

const Lifecycle = () => {
  const [day, setDay] = useState(20)
  const events = [
    { d: 0, t: 'کشف ضعف (روز صفر آغاز می‌شود)' },
    { d: 10, t: 'گزارش به سازنده (افشای مسئولانه)' },
    { d: 30, t: 'انتشار وصله یا راه‌حل کاهشی' },
    { d: 40, t: 'آزمون و نصب در سازمان' },
    { d: 50, t: 'راستی‌آزمایی رفع ضعف' }
  ]
  const window = day < 30 ? 'بدون وصلهٔ عمومی؛ از کنترل‌های جبرانی استفاده کنید.' : day < 40 ? 'وصله هست اما نصب نشده؛ پنجرهٔ خطر باز است.' : 'پنجرهٔ خطر بسته می‌شود.'
  return (
    <Stack>
      <Slider label="روز" value={day} min={0} max={50} onChange={setDay} />
      <div className="kit-rows">
        {events.map((e) => (
          <div key={e.d} className={'kit-row ' + (day >= e.d ? 'block' : '')}>
            <span>
              {fa(e.d)} روز: {e.t}
            </span>
            {day >= e.d && <Badge tone="ok">رخ داده</Badge>}
          </div>
        ))}
      </div>
      <Callout kind={day < 40 ? 'warn' : 'tip'}>{window}</Callout>
    </Stack>
  )
}

const bandOf = (s: number) => (s === 0 ? 'هیچ' : s < 4 ? 'کم' : s < 7 ? 'متوسط' : s < 9 ? 'بالا' : 'بحرانی')

const VmCycle = () => {
  const [cvss, setCvss] = useState(9.8)
  const [net, setNet] = useState(false)
  const [asset, setAsset] = useState(2)
  const [kev, setKev] = useState(false)
  const [epss, setEpss] = useState(5)
  const prio = Math.min(10, (cvss / 10) * 3 + (net ? 2.5 : 0) + asset * 1.1 + (kev ? 2.5 : 0) + (epss / 100) * 2)
  const tier = prio >= 7.5 ? 'فوری' : prio >= 5 ? 'برنامه‌ریزی‌شده' : 'پایش'
  return (
    <Stack>
      <Slider label="امتیاز CVSS" value={cvss} min={0} max={10} step={0.1} onChange={setCvss} format={(v) => fa(v.toFixed(1))} />
      <Slider label="اهمیت دارایی (۰ تا ۳)" value={asset} min={0} max={3} onChange={setAsset} />
      <Slider label="EPSS (٪)" value={epss} min={0} max={100} onChange={setEpss} />
      <Row>
        <Toggle label="در دسترس از اینترنت" checked={net} onChange={setNet} />
        <Toggle label="در فهرست KEV" checked={kev} onChange={setKev} />
      </Row>
      <KV k="باند شدت CVSS" v={bandOf(cvss)} />
      <Meter value={prio / 10} tone={tier === 'فوری' ? 'bad' : tier === 'پایش' ? 'ok' : 'warn'} label="اولویت واقعی" right={tier} />
      <Callout kind="note">CVSS شدت فنی است؛ اولویت به مواجهه، اهمیت دارایی و شواهد بهره‌برداری هم بستگی دارد.</Callout>
    </Stack>
  )
}

const Ssvc = () => {
  const [ex, setEx] = useState(0)
  const [net, setNet] = useState(0)
  const [imp, setImp] = useState(0)
  const score = ex * 2 + net + imp
  const d = score >= 6 ? 'Act' : score >= 4 ? 'Attend' : score >= 2 ? 'Track*' : 'Track'
  return (
    <Stack>
      <Seg value={ex} onChange={setEx} options={[{ v: 0, label: 'بهره‌برداری: ندارد' }, { v: 1, label: 'PoC' }, { v: 2, label: 'فعال / KEV' }]} />
      <Seg value={net} onChange={setNet} options={[{ v: 0, label: 'داخلی' }, { v: 1, label: 'اینترنتی' }]} />
      <Seg value={imp} onChange={setImp} options={[{ v: 0, label: 'اهمیت کم' }, { v: 1, label: 'متوسط' }, { v: 2, label: 'حیاتی' }]} />
      <Callout kind={d === 'Act' ? 'warn' : 'tip'} title={'تصمیم: ' + d}>
        {d === 'Act' ? 'اکنون اقدام کنید: وصله یا کاهش خطر فوری.' : d === 'Attend' ? 'با توجه ویژه و برنامهٔ نزدیک اصلاح شود.' : d === 'Track*' ? 'پایش دقیق‌تر؛ تغییر شرایط را دنبال کنید.' : 'در چرخهٔ عادی پایش شود.'}
      </Callout>
    </Stack>
  )
}

const Order = () => (
  <OrderLab
    intro="شش مرحلهٔ چرخهٔ مدیریت آسیب‌پذیری را به ترتیب انتخاب کنید."
    steps={['شناخت دارایی‌ها', 'کشف و راستی‌آزمایی', 'اولویت‌بندی', 'اصلاح یا کاهش خطر', 'اطمینان از اثربخشی', 'ثبت استثناها و ریسک پذیرفته‌شده']}
  />
)

export const labs: Record<string, ComponentType> = { terms: Terms, ids: Ids, lifecycle: Lifecycle, 'vm-cycle': () => (<Stack><VmCycle /><Order /></Stack>), ssvc: Ssvc }
