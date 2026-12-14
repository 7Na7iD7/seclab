import { useState, type ComponentType } from 'react'
import { abac, dac, docs, fetchDoc, mac, rbac, type Req, type Role } from '@/core/c08-models'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Row, Select, Seg, Slider, Stack, Table, Toggle, Verdict } from '@/ui'
import { FlowLab, KeepLab } from '../kit'

const AuthnAuthz = () => (
  <Stack>
    <FlowLab
      intro="ورود موفق به معنای مجاز بودن برای هر کاری نیست."
      steps={[
        { title: 'هویت‌سنجی', body: 'سیستم می‌پرسد: تو کیستی؟ رمز و عامل دوم بررسی می‌شود.' },
        { title: 'نشست', body: 'هویت تأییدشده به یک نشست یا توکن گره می‌خورد.' },
        { title: 'درخواست', body: 'کاربر منبعی مثل «نمرات درس ۱۰۱» را می‌خواهد.' },
        { title: 'مجوزدهی', body: 'سرور می‌پرسد: آیا این هویت این عمل را روی همین منبع مجاز است؟' },
        { title: 'حسابرسی', body: 'نتیجه ثبت می‌شود تا بعداً بتوان پاسخگویی کرد.' }
      ]}
    />
    <Callout kind="warn">هر بررسی مجوز باید در سرور انجام شود، حتی اگر رابط دکمه را پنهان کرده باشد.</Callout>
  </Stack>
)

const Models = () => {
  const [role, setRole] = useState<Role>('teacher')
  const [action, setAction] = useState<'read' | 'write'>('write')
  const [own, setOwn] = useState(false)
  const [assigned, setAssigned] = useState(true)
  const [device, setDevice] = useState<'org' | 'personal'>('org')
  const [hour, setHour] = useState(10)
  const [clearance, setClearance] = useState(2)
  const [label, setLabel] = useState(2)
  const [granted, setGranted] = useState(false)
  const req: Req = { role, userId: own ? 'sara' : 'u1', action, owner: 'sara', course: 'sec', assigned: assigned ? ['sec'] : ['other'], label, clearance, device, hour }
  const aclOk = (role === 'admin' || role === 'registrar') || (role === 'teacher' && action !== 'write' ? true : role === 'teacher')
  const res: [string, boolean, string][] = [
    ['ACL', aclOk, 'فهرست مجوز روی خود منبع'],
    ['DAC', dac(req, granted ? ['u1'] : []), 'مالک یا کسی که مالک مجوز داده'],
    ['MAC', mac(req), 'برچسب و سطح دسترسی طبق سیاست مرکزی'],
    ['RBAC', rbac(req), 'مجوز از نقش می‌آید'],
    ['ABAC', abac(req), 'نقش و ویژگی‌های درس، دستگاه و زمان']
  ]
  return (
    <Stack>
      <Row>
        <Select label="نقش" value={role} onChange={setRole} options={[{ v: 'student', label: 'دانشجو' }, { v: 'teacher', label: 'استاد' }, { v: 'registrar', label: 'کارشناس آموزش' }, { v: 'admin', label: 'مدیر' }]} />
        <Seg value={action} onChange={setAction} options={[{ v: 'read', label: 'خواندن نمره' }, { v: 'write', label: 'ثبت نمره' }]} />
      </Row>
      <Row>
        <Seg value={device} onChange={setDevice} options={[{ v: 'org', label: 'دستگاه سازمانی' }, { v: 'personal', label: 'دستگاه شخصی' }]} />
      </Row>
      <Slider label="ساعت درخواست" value={hour} min={0} max={23} onChange={setHour} format={(v) => fa(v) + ':۰۰'} />
      <Slider label="سطح دسترسی کاربر" value={clearance} min={0} max={3} onChange={setClearance} />
      <Slider label="برچسب منبع" value={label} min={0} max={3} onChange={setLabel} />
      <Toggle label="کاربر مالک رکورد است" checked={own} onChange={setOwn} />
      <Toggle label="درس به این استاد تخصیص داده شده" checked={assigned} onChange={setAssigned} />
      <Toggle label="مالک مجوز را به کاربر واگذار کرده (DAC)" checked={granted} onChange={setGranted} />
      <Table head={['مدل', 'تصمیم', 'مبنا']} rows={res.map(([m, ok, why]) => [m, <Badge key={m} tone={ok ? 'ok' : 'bad'}>{ok ? 'مجاز' : 'ممنوع'}</Badge>, why])} />
      <Callout kind="note">مدل‌ها پاسخ‌های متفاوتی به یک درخواست می‌دهند؛ ABAC ظریف‌ترین ولی پیچیده‌ترین است.</Callout>
    </Stack>
  )
}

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
