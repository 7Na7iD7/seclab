const LeastPrivilege = () => (
  <KeepLab
    intro="برای نقش «کارشناس ثبت نمره» هر مجوز لازم است یا باید حذف شود؟"
    yes="لازم است"
    no="حذف شود"
    items={[
      { label: 'ثبت نمره برای درس‌های دپارتمان خودش', need: true, why: 'هستهٔ وظیفه است.' },
      { label: 'خواندن لیست دانشجوهای همان درس', need: true, why: 'برای ثبت نمره ضروری است.' },
      { label: 'ساخت و حذف حساب کاربران', need: false, why: 'کار مدیر سیستم است.' },
      { label: 'تغییر تنظیمات فایروال', need: false, why: 'ربطی به نقش ندارد.' },
      { label: 'تأیید نهایی نمره‌ای که خودش ثبت کرده', need: false, why: 'تفکیک وظایف: تأیید با فرد دیگر.' },
      { label: 'دسترسی به پشتیبان کل پایگاه', need: false, why: 'دامنهٔ بسیار گسترده‌تر از نیاز است.' },
      { label: 'نقش Administrator موقت «تا مشکل حل شود»', need: false, why: 'خطای رایج؛ اغلب هرگز حذف نمی‌شود.' }
    ]}
  />
)

const Idor = () => {
  const [id, setId] = useState(101)
  const [check, setCheck] = useState(false)
  const r = fetchDoc(id, 'sara', check)
  return (
    <Stack>
      <Callout kind="note">شما «سارا» هستید و درخواست می‌زنید: GET /grades/{id}</Callout>
      <Row>
        {docs.map((d) => (
          <Btn key={d.id} active={id === d.id} onClick={() => setId(d.id)}>
            {fa(d.id)}
          </Btn>
        ))}
        <Btn onClick={() => setId(id + 1)}>شناسهٔ بعدی</Btn>
      </Row>
      <Toggle label="سرور مالکیت منبع را بررسی می‌کند" checked={check} onChange={setCheck} />
      {r === 'missing' ? (
        <Verdict ok>سندی وجود ندارد.</Verdict>
      ) : r === 'forbidden' ? (
        <Verdict ok>۴۰۳: دسترسی به سند دیگران رد شد.</Verdict>
      ) : (
        <Verdict ok={r.owner === 'sara'}>{r.owner === 'sara' ? `سند خودتان: ${r.title}` : `نشت اطلاعات: ${r.title} برای کاربر دیگری برگشت`}</Verdict>
      )}
      <Callout kind="tip">پنهان‌کردن شناسه‌ها یا دکمه‌ها کافی نیست؛ بررسی مالکیت باید در هر درخواست سمت سرور باشد.</Callout>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { 'authn-authz': AuthnAuthz, models: Models, 'least-privilege': LeastPrivilege, idor: Idor }

import { useMemo, useState, type ComponentType } from 'react'
import { fa } from '@/lib/format'
import { Callout, Meter, Slider, Stack, Toggle, KV } from '@/ui'
import { ClassifyLab, ScenarioLab } from '../kit'

const PassiveActive = () => (
  <ScenarioLab
    intro="آلیس برای باب پیام می‌فرستد. کنترل‌ها را روشن کنید."
    toggles={[
      { id: 'enc', label: 'رمزنگاری' },
      { id: 'mac', label: 'یکپارچگی (MAC/AEAD)' },
      { id: 'seq', label: 'نشانهٔ تازگی (Nonce/توالی)' }
    ]}
    rows={[
      { label: 'ایو (منفعل) محتوا را می‌بیند', eval: (o) => (o.has('enc') ? { r: 'block', why: 'محتوا برای او نامفهوم است؛ فقط حجم و زمان دیده می‌شود.' } : { r: 'fail', why: 'محتوا آشکار است.' }) },
      { label: 'ملوری (فعال) پیام را عوض می‌کند', eval: (o) => (o.has('mac') ? { r: 'detect', why: 'باب تغییر را می‌فهمد و پیام را رد می‌کند.' } : { r: 'fail', why: 'رمز بدون اصالت جلوی تغییر را نمی‌گیرد.' }) },
      { label: 'ملوری پیام قدیمی را دوباره می‌فرستد', eval: (o) => (o.has('seq') ? { r: 'block', why: 'پیام کهنه یا تکراری رد می‌شود.' } : { r: 'fail', why: 'پیام معتبر است اما تازه نیست.' }) }
    ]}
  />
)

const Malware = () => (
  <ClassifyLab
    intro="رفتار را به نوع بدافزار نسبت دهید."
    cats={['ویروس', 'کرم', 'تروجان', 'باج‌افزار', 'جاسوس‌افزار', 'روت‌کیت', 'بات']}
    items={[
      { t: 'به فایل میزبان می‌چسبد و با اجرای آن فعال می‌شود.', a: 0, why: 'ویژگی ویروس.' },
      { t: 'مستقل است و از طریق شبکه خود را تکثیر می‌کند.', a: 1, why: 'ویژگی کرم.' },
      { t: 'خود را ابزار مفید نشان می‌دهد ولی رفتار مخرب دارد.', a: 2, why: 'تروجان.' },
      { t: 'فایل‌ها را رمز می‌کند و باج می‌خواهد.', a: 3, why: 'باج‌افزار.' },
      { t: 'کلیدهای فشرده‌شده را بی‌اطلاع کاربر ثبت می‌کند.', a: 4, why: 'جاسوس‌افزار (Keylogger).' },
      { t: 'حضور مهاجم را پنهان می‌کند و دسترسی او را نگه می‌دارد.', a: 5, why: 'روت‌کیت.' },
      { t: 'دستگاه آلوده از راه دور فرمان می‌گیرد و بخشی از شبکه‌ای از دستگاه‌هاست.', a: 6, why: 'بات / باتنت.' }
    ]}
  />
)

const AccountAttacks = () => (
  <ScenarioLab
    intro="صفحهٔ ورود را در برابر چهار حمله مقاوم کنید."
    toggles={[
      { id: 'rate', label: 'محدودسازی نرخ' },
      { id: 'block', label: 'بلاک‌لیست گذرواژه' },
      { id: 'mfa', label: 'MFA' },
      { id: 'uniq', label: 'گذرواژهٔ یکتا برای هر سرویس' }
    ]}
    rows={[
      { label: 'Brute Force', eval: (o) => (o.has('rate') ? { r: 'block', why: 'تعداد تلاش در بازه محدود می‌شود.' } : o.has('mfa') ? { r: 'detect', why: 'حدس درست هم بدون عامل دوم کافی نیست.' } : { r: 'fail', why: 'حدس‌های بی‌شمار آزاد است.' }) },
      { label: 'Dictionary', eval: (o) => (o.has('block') ? { r: 'block', why: 'گذرواژهٔ رایج از ابتدا پذیرفته نمی‌شود.' } : o.has('mfa') ? { r: 'detect', why: 'عامل دوم مانع ورود است.' } : { r: 'fail', why: 'گذرواژه‌های رایج کار می‌کنند.' }) },
      { label: 'Password Spraying', eval: (o) => (o.has('rate') && o.has('block') ? { r: 'block', why: 'الگو و گذرواژهٔ رایج هر دو بسته‌اند.' } : o.has('mfa') ? { r: 'detect', why: 'MFA ورود را متوقف می‌کند.' } : { r: 'fail', why: 'یک گذرواژهٔ رایج روی حساب‌های متعدد امتحان می‌شود.' }) },
      { label: 'Credential Stuffing', eval: (o) => (o.has('uniq') ? { r: 'block', why: 'گذرواژهٔ نشت‌کرده سرویس دیگر اینجا کار نمی‌کند.' } : o.has('mfa') ? { r: 'detect', why: 'عامل دوم مانع می‌شود.' } : { r: 'fail', why: 'گذرواژهٔ نشت‌کرده معتبر است.' }) }
    ]}
  />
)

const MitmReplay = () => (
  <ScenarioLab
    intro="سناریوی فرمان «باز کردن در» و ارتباط وب."
    toggles={[
      { id: 'nonce', label: 'Nonce یا شمارهٔ توالی' },
      { id: 'time', label: 'بازهٔ اعتبار زمانی' },
      { id: 'tls', label: 'TLS' },
      { id: 'cert', label: 'بررسی گواهی و نام دامنه' }
    ]}
    rows={[
      { label: 'بازپخش فرمان ضبط‌شده', eval: (o) => (o.has('nonce') ? { r: 'block', why: 'Nonce تکراری رد می‌شود.' } : o.has('time') ? { r: 'detect', why: 'پیام منقضی رد می‌شود (مگر در بازهٔ کوتاه).' } : { r: 'fail', why: 'پیام معتبر دوباره پذیرفته می‌شود.' }) },
      { label: 'مرد میانی در وای‌فای عمومی', eval: (o) => (o.has('tls') && o.has('cert') ? { r: 'block', why: 'کانال رمزشده و هویت دامنه بررسی می‌شود.' } : o.has('tls') ? { r: 'fail', why: 'بدون بررسی گواهی، مهاجم می‌تواند گواهی جعلی بدهد.' } : { r: 'fail', why: 'ترافیک آشکار است.' }) }
    ]}
  />
)

const Ddos = () => {
  const [attack, setAttack] = useState(600)
  const [cap, setCap] = useState(300)
  const [rate, setRate] = useState(false)
  const [cdn, setCdn] = useState(false)
  const [scale, setScale] = useState(false)
  const r = useMemo(() => {
    const legit = 100
    const att = attack * (rate ? 0.5 : 1) * (cdn ? 0.35 : 1)
    const c = cap * (scale ? 2 : 1)
    const total = legit + att
    const served = Math.min(1, c / total)
    return { att, c, served }
  }, [attack, cap, rate, cdn, scale])
  return (
    <Stack>
      <Slider label="درخواست مخرب در ثانیه" value={attack} min={0} max={3000} step={50} onChange={setAttack} />
      <Slider label="ظرفیت سرور" value={cap} min={100} max={1000} step={50} onChange={setCap} />
      <Toggle label="محدودسازی نرخ" checked={rate} onChange={setRate} />
      <Toggle label="CDN / Reverse Proxy / کش" checked={cdn} onChange={setCdn} />
      <Toggle label="ظرفیت اضافه (مقیاس‌پذیری)" checked={scale} onChange={setScale} />
      <KV k="بار مؤثر مخرب" v={fa(Math.round(r.att)) + ' در ثانیه'} />
      <KV k="ظرفیت" v={fa(r.c)} />
      <Meter value={r.served} tone={r.served > 0.9 ? 'ok' : r.served > 0.5 ? 'warn' : 'bad'} label="درخواست‌های مشروع پاسخ‌داده‌شده" right={fa(Math.round(r.served * 100)) + '٪'} />
      <Callout kind="note">هیچ‌کدام از اینها به‌تنهایی کافی نیست؛ دفاع ترکیبی است.</Callout>
    </Stack>
  )
}

const Social = () => (
  <ClassifyLab
    intro="پیام را بررسی کنید: فریب است یا مشروع؟"
    cats={['فیشینگ / فریب', 'مشروع']}
    items={[
      { t: '«حساب شما تا یک ساعت دیگر مسدود می‌شود! همین حالا از این پیوند وارد شوید.»', a: 0, why: 'فوریت و ترس؛ پیوند ناشناخته.' },
      { t: 'اعلان رسمی آموزش در سامانهٔ دانشگاه که از قبل آدرسش را می‌شناسید.', a: 1, why: 'در کانال شناخته‌شده و بدون درخواست رمز.' },
      { t: '«مدیر هستم؛ فوراً گذرواژهٔ سرور را برایم پیام بده.»', a: 0, why: 'درخواست راز؛ باید از مسیر رسمی تأیید شود.' },
      { t: 'ایمیلی از دامنه‌ای شبیه دانشگاه با یک حرف اشتباه که فایل ضمیمه می‌خواهد.', a: 0, why: 'جعل دامنه و ضمیمهٔ ناشناخته.' }
    ]}
  />
)

export const labs: Record<string, ComponentType> = {
  'passive-active': PassiveActive,
  malware: Malware,
  'account-attacks': AccountAttacks,
  'mitm-replay': MitmReplay,
  ddos: Ddos,
  social: () => (
    <Stack>
      <Social />
    </Stack>
  )
}

import { useState, type ComponentType } from 'react'
import { useCopy } from '@/hooks'
import { ATTACKS, LAYERS, attacksCoveredBy, layerLabel, verdictFor, type LayerId } from '@/core/c12-case'
import { Badge, Btn, Callout, Field, Select, Seg, Stack, Table, Verdict } from '@/ui'
import { FlipLab, ScenarioLab } from '../kit'

