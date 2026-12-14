import { useEffect, useState, type ComponentType } from 'react'
import { toHex } from '@/core/bytes'
import { sha256 } from '@/core/hash'
import { Badge, Btn, Callout, Field, KV, Mono, Row, Stack, Table, Verdict } from '@/ui'
import { ClassifyLab, OrderLab, ScenarioLab } from '../kit'

const Logging = () => (
  <ClassifyLab
    cats={['ثبت شود', 'ثبت نشود']}
    intro="کدام مورد باید در لاگ امنیتی بیاید؟"
    items={[
      { t: 'ورود ناموفق با نام کاربری و زمان و نشانی IP', a: 0, why: 'برای کشف حدس رمز لازم است.' },
      { t: 'متن کامل گذرواژه‌ای که کاربر وارد کرد', a: 1, why: 'راز محرمانه هرگز در لاگ ذخیره نشود.' },
      { t: 'تغییر نقش یک کاربر به مدیر', a: 0, why: 'عملیات حساس و قابل حسابرسی.' },
      { t: 'کلید خصوصی یا توکن دسترسی در پارامترهای درخواست', a: 1, why: 'لاگ افشا می‌شود و راز با آن لو می‌رود.' },
      { t: 'تغییر تنظیمات فایروال', a: 0, why: 'تغییر پیکربندی امنیتی.' },
      { t: 'خطای رد مجوز هنگام دسترسی به نمرهٔ دیگران', a: 0, why: 'نشانهٔ تلاش برای دسترسی غیرمجاز.' },
      { t: 'شمارهٔ کامل کارت بانکی کاربر', a: 1, why: 'داده بسیار حساس است و نباید ذخیره شود.' },
      { t: 'حذف یا خاموش‌شدن خود سرویس ثبت رویداد', a: 0, why: 'مهاجمان اغلب ردپا را پاک می‌کنند.' }
    ]}
  />
)

const Backup = () => (
  <ScenarioLab
    intro="الگوی ۳-۲-۱ را با آزمون بازیابی و جداسازی ترکیب کنید."
    meterLabel="تاب‌آوری داده"
    presets={[
      { label: 'یک نسخه روی همان سرور', on: [] },
      { label: '۳-۲-۱ و بازیابی آزموده', on: ['three', 'two', 'off', 'immutable', 'tested', 'separate'] }
    ]}
    toggles={[
      { id: 'three', label: 'سه نسخه از داده' },
      { id: 'two', label: 'دو نوع رسانه یا محل' },
      { id: 'off', label: 'یک نسخه خارج از محیط اصلی' },
      { id: 'immutable', label: 'نسخهٔ آفلاین یا تغییرناپذیر' },
      { id: 'separate', label: 'دسترسی پشتیبان جدا از حساب روزمره' },
      { id: 'tested', label: 'بازیابی دوره‌ای آزموده می‌شود' }
    ]}
    rows={[
      { label: 'خرابی دیسک', eval: (o) => (o.has('three') || o.has('two') ? { r: 'block', why: 'نسخهٔ دیگری سالم است.' } : { r: 'fail', why: 'تنها نسخه از بین رفت.' }) },
      { label: 'باج‌افزار روی سرور و پوشهٔ شبکه', eval: (o) => (o.has('immutable') ? { r: 'block', why: 'نسخهٔ تغییرناپذیر رمز نمی‌شود.' } : o.has('off') ? { r: 'detect', why: 'نسخهٔ بیرونی هست ولی ممکن است قدیمی باشد.' } : { r: 'fail', why: 'پشتیبان هم رمز شد.' }) },
      { label: 'آتش‌سوزی یا سرقت محل', eval: (o) => (o.has('off') ? { r: 'block', why: 'یک نسخه بیرون از محل است.' } : { r: 'fail', why: 'همهٔ نسخه‌ها در یک محل بودند.' }) },
      { label: 'حساب مدیر لو می‌رود و پشتیبان‌ها پاک می‌شوند', eval: (o) => (o.has('separate') ? { r: 'block', why: 'اعتبارنامهٔ جداگانه لازم است.' } : { r: 'fail', why: 'همان حساب به پشتیبان‌ها هم دسترسی دارد.' }) },
      { label: 'روز بحران؛ بازیابی کار نمی‌کند', eval: (o) => (o.has('tested') ? { r: 'block', why: 'پیش‌تر آزموده شده و زمان آن معلوم است.' } : { r: 'fail', why: 'هیچ‌کس مطمئن نبود پشتیبان قابل بازیابی است.' }) },
      { label: 'پاک‌شدن اشتباهی فایل توسط کاربر', eval: (o) => (o.has('three') ? { r: 'block', why: 'نسخه‌های متعدد در دسترس است.' } : { r: 'detect', why: 'اگر نسخه‌ای باشد بازیابی می‌شود.' }) }
    ]}
  />
)

const Ir = () => (
  <OrderLab
    intro="مراحل پاسخ به رخداد را به ترتیب درست بچینید."
    steps={['تشخیص و گزارش رخداد', 'مهار اولیه برای جلوگیری از گسترش', 'بررسی علت و دامنهٔ آسیب', 'حذف عامل یا دسترسی مخرب', 'بازیابی امن سرویس و داده', 'درس‌آموخته و اصلاح کنترل‌ها']}
  />
)

const Patching = () => (
  <ClassifyLab
    cats={['فوری', 'برنامه‌ریزی‌شده', 'پایش و ثبت']}
    intro="وصله‌ها بر اساس ریسک اولویت می‌گیرند، نه فقط بر اساس عدد CVSS."
    items={[
      { t: 'آسیب‌پذیری بحرانی در سرور وب رو به اینترنت که سوءاستفاده فعال دارد', a: 0, why: 'قابل دسترس و در حال سوءاستفاده؛ اولویت بالا.' },
      { t: 'ضعف متوسط روی ابزاری داخلی که فقط یک نفر استفاده می‌کند', a: 1, why: 'ریسک کم؛ در چرخهٔ عادی وصله می‌شود.' },
      { t: 'ضعف بسیار شدید روی سامانهٔ جداشده از شبکه و بدون داده حساس', a: 2, why: 'شدت فنی بالاست ولی ریسک واقعی کمتر؛ پایش و برنامه‌ریزی.' },
      { t: 'وصلهٔ امنیتی برای سرویس حیاتی پرتال', a: 1, why: 'ابتدا در محیط آزمایشی آزموده و سپس نصب می‌شود.' },
      { t: 'دارایی ناشناخته که در فهرست نیست', a: 2, why: 'ابتدا باید شناسایی و ثبت شود.' },
      { t: 'ضعف در دروازهٔ VPN که مهاجمان در حال پویش آن هستند', a: 0, why: 'مسیر ورود به شبکه؛ فوری.' }
    ]}
  />
)

const Ethics = () => (
  <ClassifyLab
    cats={['مجاز است', 'مجاز نیست']}
    intro="آزمون امنیتی فقط با اجازهٔ روشن مالک و در محدودهٔ مشخص."
    items={[
      { t: 'پویش پورت‌های ماشین مجازی خودتان در آزمایشگاه درس', a: 0, why: 'محیط آموزشی تحت کنترل شماست.' },
      { t: 'آزمودن SQL Injection روی سایت واقعی دانشگاه «برای تمرین»', a: 1, why: 'هدف آموزشی مجوز نیست.' },
      { t: 'حل یک چالش CTF با مجوز برگزارکننده', a: 0, why: 'محیط و محدوده معلوم است.' },
      { t: 'آزمون نفوذ با قرارداد کتبی و محدودهٔ مشخص', a: 0, why: 'مجوز روشن مالک وجود دارد.' },
      { t: 'ورود به حساب همکار چون رمزش را حدس زده‌اید', a: 1, why: 'دسترسی بدون اجازه.' },
      { t: 'آزمایش حمله روی شبکهٔ وای‌فای همسایه', a: 1, why: 'مالک اجازه نداده است.' }
    ]}
  />
)

const Forensics = () => {
  const [evidence, setEvidence] = useState('2026-11-02 03:14 failed login admin from 203.0.113.7')
  const [recorded, setRecorded] = useState('')
  const [log, setLog] = useState<{ who: string; action: string; hash: string }[]>([])
  const [cur, setCur] = useState('')
  useEffect(() => {
    sha256(evidence).then((h) => setCur(toHex(h)))
  }, [evidence])
  const collect = () => {
    setRecorded(cur)
    setLog([{ who: 'کارشناس امنیت', action: 'جمع‌آوری و ثبت هش', hash: cur }])
  }
  const handover = () => setLog([...log, { who: 'تحلیلگر', action: 'تحویل و بررسی', hash: cur }])
  const intact = recorded !== '' && recorded === cur
  return (
    <Stack>
      <Field label="شاهد (مثلاً خط لاگ)" value={evidence} onChange={setEvidence} ltr mono rows={2} />
      <KV k="SHA-256 فعلی" v={<Mono wrap>{cur}</Mono>} />
      <Row>
        <Btn kind="primary" onClick={collect}>ثبت هش هنگام جمع‌آوری</Btn>
        <Btn onClick={handover} disabled={!recorded}>تحویل به نفر بعد</Btn>
      </Row>
      {recorded && <KV k="هش ثبت‌شدهٔ اولیه" v={<Mono wrap>{recorded}</Mono>} />}
      {recorded && <Verdict ok={intact}>{intact ? 'شاهد بدون تغییر است' : 'شاهد تغییر کرده؛ اعتبار آن زیر سؤال می‌رود'}</Verdict>}
      {log.length > 0 && <Table head={['چه کسی', 'اقدام', 'هش']} rows={log.map((l) => [l.who, l.action, <Mono key="h">{l.hash.slice(0, 16)}…{l.hash === recorded ? ' ✓' : ' ✗'}</Mono>])} />}
      <Badge tone="info">اصل: بدون تغییر، با ثبت زمان و منبع، و با کمترین دسترسی</Badge>
      <Callout kind="warn">پاک‌کردن عجولانهٔ فایل یا لاگ‌ها بررسی رخداد را دشوار می‌کند.</Callout>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { logging: Logging, backup: Backup, ir: Ir, patching: Patching, ethics: Ethics, forensics: Forensics }

import { useMemo, useState, type ReactNode } from 'react'
import { fa, rnd } from '@/lib/format'
import { Badge, Btn, Callout, Meter, Row, Seg, Stack, Steps, Toggle, Verdict } from '@/ui'
import './kit.css'

export type ClassifyItem = { t: string; a: number; why: string }

export function ClassifyLab({ cats, items, intro }: { cats: string[]; items: ClassifyItem[]; intro?: ReactNode }) {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  if (i >= items.length)
    return (
      <Stack>
        <Verdict ok={score >= items.length * 0.7}>
          نتیجه: {fa(score)} از {fa(items.length)}
        </Verdict>
        <Btn
          kind="primary"
          onClick={() => {
            setI(0)
            setPick(null)
            setScore(0)
          }}
        >
          دوباره
        </Btn>
      </Stack>
    )
  const it = items[i]
  return (
    <Stack>
      {intro && <p className="mute" style={{ margin: 0 }}>{intro}</p>}
      <Meter value={i / items.length} label={`مورد ${fa(i + 1)} از ${fa(items.length)}`} right={`${fa(score)} امتیاز`} />
      <div className="kit-card">{it.t}</div>
      <Row>
        {cats.map((c, k) => (
          <Btn
            key={c}
            disabled={pick !== null}
            active={pick === k}
            kind={pick !== null && k === it.a ? 'primary' : 'default'}
            onClick={() => {
              setPick(k)
              if (k === it.a) setScore((s) => s + 1)
            }}
          >
            {c}
          </Btn>
        ))}
      </Row>
      {pick !== null && (
        <>
          <Callout kind={pick === it.a ? 'tip' : 'warn'} title={pick === it.a ? 'درست' : `نادرست؛ پاسخ: ${cats[it.a]}`}>
            {it.why}
          </Callout>
          <Btn
            kind="primary"
            onClick={() => {
              setI(i + 1)
              setPick(null)
            }}
          >
            بعدی
          </Btn>
        </>
      )}
    </Stack>
  )
}

