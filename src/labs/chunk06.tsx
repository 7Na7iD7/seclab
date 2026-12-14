const Kdf = () => {
  const [iters, setIters] = useState(10000)
  const [ms, setMs] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    const t = performance.now()
    await pbkdf2('Passw0rd!', randomBytes(16), iters)
    setMs(performance.now() - t)
    setBusy(false)
  }
  const perSec = ms ? 1000 / ms : 0
  const space = 36 ** 6
  return (
    <Stack>
      <Slider label="تعداد تکرار" value={iters} min={1000} max={600000} step={1000} onChange={setIters} />
      <Btn kind="primary" onClick={run} disabled={busy}>
        {busy ? 'در حال محاسبه…' : 'اندازه‌گیری PBKDF2'}
      </Btn>
      {ms !== null && (
        <>
          <KV k="زمان یک هش" v={`${fa(ms.toFixed(1))} میلی‌ثانیه`} />
          <KV k="حدس‌ها در ثانیه روی همین دستگاه" v={fa(Math.round(perSec))} />
          <KV k="زمان آزمودن همهٔ رمزهای ۶ نویسه‌ای (a-z، 0-9)" v={humanTime(space / perSec)} />
        </>
      )}
      <Callout kind="note">کندی عمدی KDF هزینهٔ هر حدس مهاجم را بالا می‌برد، اما برای ورود کاربر مجاز تحمل‌پذیر می‌ماند. هش سریع مثل SHA-256 ساده برای رمز مناسب نیست.</Callout>
    </Stack>
  )
}

type User = { name: string; salt: string; hash: string }

const PasswordFlow = () => {
  const [pw1, setPw1] = useState('Winter2024')
  const [pw2, setPw2] = useState('Winter2024')
  const [salted, setSalted] = useState(true)
  const [rows, setRows] = useState<User[]>([])
  useEffect(() => {
    let live = true
    ;(async () => {
      const mk = async (name: string, pw: string): Promise<User> => {
        const s = salted ? randomBytes(8) : new Uint8Array(0)
        const h = await pbkdf2(pw, s, 1000, 128)
        return { name, salt: salted ? toHex(s) : '-', hash: toHex(h) }
      }
      const out = await Promise.all([mk('sara', pw1), mk('reza', pw2)])
      if (live) setRows(out)
    })()
    return () => {
      live = false
    }
  }, [pw1, pw2, salted])
  const same = rows.length === 2 && rows[0].hash === rows[1].hash
  return (
    <Stack>
      <Row>
        <Field label="رمز سارا" value={pw1} onChange={setPw1} ltr mono />
        <Field label="رمز رضا" value={pw2} onChange={setPw2} ltr mono />
      </Row>
      <Row>
        <Btn active={salted} onClick={() => setSalted(!salted)}>
          نمک: {salted ? 'روشن' : 'خاموش'}
        </Btn>
      </Row>
      <Table head={['کاربر', 'نمک', 'هش ذخیره‌شده']} rows={rows.map((u) => [u.name, <Mono key="s">{u.salt}</Mono>, <Mono key="h">{u.hash}</Mono>])} />
      {pw1 === pw2 && (same ? <Verdict ok={false}>رمزهای یکسان، هش یکسان؛ مهاجم با یک حدس هر دو حساب را می‌شناسد</Verdict> : <Verdict ok>رمز یکسان ولی هش‌ها متفاوت‌اند؛ جدول هش از پیش‌ساخته بی‌اثر است</Verdict>)}
      <Callout kind="tip">پایگاه داده فقط نمک، تعداد تکرار و هش را نگه می‌دارد؛ هرگز رمز را.</Callout>
    </Stack>
  )
}

const LoginFlow = () => {
  const [db, setDb] = useState<{ salt: Uint8Array; hash: Uint8Array } | null>(null)
  const [attempt, setAttempt] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [fails, setFails] = useState(0)
  const register = async () => {
    const salt = randomBytes(16)
    setDb({ salt, hash: await pbkdf2('Correct-Horse-9', salt, 20000) })
    setFails(0)
    setMsg(null)
  }
  const login = async () => {
    if (!db) return
    if (fails >= 5) {
      setMsg({ ok: false, text: 'حساب موقتاً قفل شده است؛ تلاش‌های ناموفق بیش از حد' })
      return
    }
    const h = await pbkdf2(attempt, db.salt, 20000)
    if (constantTimeEqual(h, db.hash)) {
      setMsg({ ok: true, text: 'ورود موفق' })
      setFails(0)
    } else {
      setFails(fails + 1)
      setMsg({ ok: false, text: 'نام کاربری یا رمز عبور نادرست است' })
    }
  }
  return (
    <Stack>
      <FlowLab
        steps={[
          { title: 'ثبت‌نام', body: 'سرور نمک تصادفی می‌سازد و KDF(رمز، نمک) را ذخیره می‌کند.' },
          { title: 'ورود', body: 'رمز ورودی با همان نمک هش می‌شود.' },
          { title: 'مقایسه', body: 'مقایسه در زمان ثابت انجام می‌شود تا نشت زمانی نداشته باشیم.' },
          { title: 'پاسخ', body: 'پیام خطا یکسان است و نمی‌گوید کدام بخش اشتباه بوده.' },
          { title: 'محدودسازی', body: 'تعداد تلاش ناموفق محدود می‌شود تا حدس زدن آنلاین کند شود.' }
        ]}
      />
      {!db ? (
        <Btn kind="primary" onClick={register}>
          ثبت‌نام با رمز آزمایشی (Correct-Horse-9)
        </Btn>
      ) : (
        <>
          <KV k="نمک" v={<Mono>{toHex(db.salt)}</Mono>} />
          <KV k="هش" v={<Mono wrap>{toHex(db.hash)}</Mono>} />
          <Field label="رمز ورودی" value={attempt} onChange={setAttempt} ltr mono />
          <Row>
            <Btn kind="primary" onClick={login}>
              ورود
            </Btn>
            <Btn onClick={() => setAttempt('Correct-Horse-9')}>پر کردن رمز درست</Btn>
          </Row>
          <KV k="تلاش‌های ناموفق" v={`${fa(fails)} از ${fa(5)}`} />
          {msg && <Verdict ok={msg.ok}>{msg.text}</Verdict>}
        </>
      )}
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { 'hash-basics': HashBasics, integrity: Integrity, kdf: Kdf, 'password-flow': PasswordFlow, 'login-flow': LoginFlow }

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

