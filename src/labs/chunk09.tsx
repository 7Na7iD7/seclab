const Policy = () => {
  const [pw, setPw] = useState('blue-horse-staple-battery')
  const [user, setUser] = useState('ali')
  const checks = policyChecks(pw, user)
  const bits = entropyBits(pw)
  const passed = checks.filter((c) => c.ok).length
  return (
    <Stack>
      <Row>
        <Field label="نام کاربری" value={user} onChange={setUser} ltr mono />
        <Field label="رمز عبور پیشنهادی" value={pw} onChange={setPw} ltr mono />
      </Row>
      <Meter value={passed / checks.length} tone={passed === checks.length ? 'ok' : passed > 3 ? 'warn' : 'bad'} label="معیارهای سیاست" right={`${fa(passed)} از ${fa(checks.length)}`} />
      <div className="kit-rows">
        {checks.map((c) => (
          <div key={c.id} className={'kit-row ' + (c.ok ? 'block' : 'fail')}>
            <div>
              <b>{c.label}</b>
              <small>{c.note}</small>
            </div>
            <Badge tone={c.ok ? 'ok' : 'bad'}>{c.ok ? 'برقرار' : 'ناموفق'}</Badge>
          </div>
        ))}
      </div>
      <KV k="برآورد ساده از آنتروپی (بیت)" v={fa(bits.toFixed(0))} />
      <Callout kind="tip" title="توصیهٔ رویکرد مدرن">
        طول را تشویق کنید، رمزهای لو رفته را رد کنید، اجازهٔ جای‌گذاری (paste) و مدیر رمز بدهید و تغییر دوره‌ای اجباری را حذف کنید؛ قواعد ترکیبی سخت‌گیرانه کمکی نمی‌کند. آنتروپی بالای نمایش‌داده‌شده فقط برآورد است و رمز رایج را امن نمی‌کند.
      </Callout>
    </Stack>
  )
}

const Totp = () => {
  const [secret, setSecret] = useState(() => randomBytes(20))
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [code, setCode] = useState('')
  const [guess, setGuess] = useState('')
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    let live = true
    totp(secret, now).then((c) => live && setCode(c))
    return () => {
      live = false
    }
  }, [secret, now])
  const left = 30 - (now % 30)
  const ok = guess.length === 6 && guess === code
  const fixedKey = utf8('12345678901234567890')
  const [rfc, setRfc] = useState('')
  useEffect(() => {
    totp(fixedKey, 59, 8).then(setRfc)
  }, [])
  return (
    <Stack>
      <KV k="کد فعلی (هر ۳۰ ثانیه عوض می‌شود)" v={<Mono>{code.slice(0, 3)} {code.slice(3)}</Mono>} />
      <Meter value={left / 30} tone={left < 6 ? 'bad' : 'acc'} label="زمان باقی‌مانده" right={`${fa(left)} ثانیه`} />
      <Field label="کدی که کاربر وارد می‌کند" value={guess} onChange={(v) => setGuess(v.replace(/\D/g, '').slice(0, 6))} ltr mono />
      {guess.length === 6 && <Verdict ok={ok}>{ok ? 'کد پذیرفته شد' : 'کد نادرست یا منقضی است'}</Verdict>}
      <Row>
        <Btn onClick={() => setSecret(randomBytes(20))}>راز جدید (ثبت دوباره)</Btn>
      </Row>
      <KV k="آزمون بردار RFC 6238 (راز ASCII، t=59، ۸ رقم)" v={<Mono>{rfc} · مرجع: 94287082</Mono>} />
      <Callout kind="note">کد از HMAC-SHA1 روی شمارندهٔ زمانی ساخته می‌شود؛ سرور و برنامه رازی مشترک دارند و کد از راز قابل استخراج نیست. به همین دلیل راز نباید لو برود، و کد در برابر فیشینگ لحظه‌ای کامل ایمن نیست.</Callout>
    </Stack>
  )
}

const Recovery = () => (
  <ScenarioLab
    intro="بازیابی حساب نباید ضعیف‌ترین حلقه باشد. کنترل‌های بازیابی را فعال کنید."
    meterLabel="استحکام بازیابی"
    presets={[
      { label: 'ضعیف', on: [] },
      { label: 'قوی', on: ['token', 'expire', 'notify', 'mfa', 'generic', 'rate'] }
    ]}
    toggles={[
      { id: 'token', label: 'توکن تصادفی یک‌بارمصرف' },
      { id: 'expire', label: 'انقضای کوتاه لینک' },
      { id: 'notify', label: 'اعلان به ایمیل/دستگاه قبلی' },
      { id: 'mfa', label: 'عامل دوم برای بازیابی' },
      { id: 'generic', label: 'پیام یکسان برای حساب موجود و ناموجود' },
      { id: 'rate', label: 'محدودسازی تعداد درخواست' }
    ]}
    rows={[
      { label: 'حدس سؤال امنیتی', eval: (o) => (o.has('mfa') ? { r: 'block', why: 'پاسخ سؤال بدون عامل دوم کافی نیست.' } : { r: 'fail', why: 'پاسخ‌ها از شبکه‌های اجتماعی یافت می‌شود.' }) },
      { label: 'حدس لینک بازیابی', eval: (o) => (o.has('token') ? { r: 'block', why: 'توکن تصادفی حدس‌ناپذیر است.' } : { r: 'fail', why: 'لینک قابل پیش‌بینی است.' }) },
      { label: 'استفادهٔ مجدد از لینک قدیمی', eval: (o) => (o.has('expire') && o.has('token') ? { r: 'block', why: 'لینک منقضی یا مصرف‌شده است.' } : { r: 'fail', why: 'لینک بی‌پایان معتبر مانده.' }) },
      { label: 'تصاحب بی‌صدا', eval: (o) => (o.has('notify') ? { r: 'detect', why: 'مالک واقعی از رویداد باخبر می‌شود.' } : { r: 'fail', why: 'مالک هیچ اعلانی نمی‌گیرد.' }) },
      { label: 'شناسایی نام‌های کاربری موجود', eval: (o) => (o.has('generic') ? { r: 'block', why: 'پاسخ هیچ اطلاعاتی نشت نمی‌کند.' } : { r: 'fail', why: 'پیام‌های متفاوت وجود حساب را لو می‌دهد.' }) },
      { label: 'ارسال انبوه درخواست بازیابی', eval: (o) => (o.has('rate') ? { r: 'block', why: 'نرخ درخواست محدود است.' } : { r: 'fail', why: 'سیل ایمیل و فرصت حدس باز است.' }) }
    ]}
  />
)

const Session = () => (
  <ScenarioLab
    intro="مدیریت نشست چه حملاتی را می‌بندد؟"
    meterLabel="امنیت نشست"
    presets={[
      { label: 'پیش‌فرض ناامن', on: [] },
      { label: 'پیکربندی امن', on: ['random', 'httponly', 'secure', 'regen', 'timeout', 'logout'] }
    ]}
    toggles={[
      { id: 'random', label: 'شناسهٔ نشست تصادفی طولانی' },
      { id: 'httponly', label: 'HttpOnly' },
      { id: 'secure', label: 'Secure و فقط HTTPS' },
      { id: 'regen', label: 'تولید شناسهٔ جدید پس از ورود' },
      { id: 'timeout', label: 'انقضای بیکاری و مطلق' },
      { id: 'logout', label: 'ابطال سمت سرور هنگام خروج' }
    ]}
    rows={[
      { label: 'پیش‌بینی شناسهٔ نشست', eval: (o) => (o.has('random') ? { r: 'block', why: 'شناسه حدس‌ناپذیر است.' } : { r: 'fail', why: 'شناسهٔ ترتیبی قابل حدس است.' }) },
      { label: 'سرقت کوکی با XSS', eval: (o) => (o.has('httponly') ? { r: 'block', why: 'اسکریپت به کوکی دسترسی ندارد.' } : { r: 'fail', why: 'document.cookie خوانده می‌شود.' }) },
      { label: 'شنود روی شبکهٔ باز', eval: (o) => (o.has('secure') ? { r: 'block', why: 'کوکی فقط روی TLS می‌رود.' } : { r: 'fail', why: 'کوکی در متن آشکار عبور می‌کند.' }) },
      { label: 'تثبیت نشست (session fixation)', eval: (o) => (o.has('regen') ? { r: 'block', why: 'شناسهٔ قبل از ورود بی‌اعتبار می‌شود.' } : { r: 'fail', why: 'شناسهٔ تحمیلی مهاجم معتبر می‌شود.' }) },
      { label: 'رایانهٔ مشترک بدون خروج', eval: (o) => (o.has('timeout') ? { r: 'detect', why: 'نشست بعد از بیکاری منقضی می‌شود.' } : { r: 'fail', why: 'نشست باز می‌ماند.' }) },
      { label: 'استفاده از کوکی کپی‌شده پس از خروج', eval: (o) => (o.has('logout') ? { r: 'block', why: 'نشست در سرور باطل شده است.' } : { r: 'fail', why: 'توکن هنوز معتبر است.' }) }
    ]}
  />
)

export const labs: Record<string, ComponentType> = { factors: Factors, policy: Policy, totp: Totp, recovery: Recovery, session: Session }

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

