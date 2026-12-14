const CasePortal = () => (
  <ScenarioLab
    intro="هر لایه را روشن کنید و ببینید کدام حمله به پرتال بسته می‌شود."
    meterLabel="پوشش دفاعی پرتال"
    presets={[
      { label: 'بدون دفاع', on: [] },
      { label: 'حداقلی', on: ['tls', 'kdf'] },
      { label: 'دفاع لایه‌ای کامل', on: LAYERS.map((l) => l.id) }
    ]}
    toggles={LAYERS.map((l) => ({ id: l.id, label: l.label, hint: l.hint }))}
    rows={ATTACKS.map((a) => ({
      label: a.label,
      note: a.note,
      eval: (on) => {
        const v = verdictFor(a, on as Set<LayerId>)
        const names = v.by.map(layerLabel).join('، ')
        if (v.r === 'block') return { r: 'block', why: `مسدود توسط: ${names}` }
        if (v.r === 'detect') return { r: 'detect', why: `فقط آشکار یا محدود می‌شود: ${names}` }
        return { r: 'fail', why: 'هیچ کنترل مرتبطی فعال نیست.' }
      }
    }))}
  />
)

const CaseMatrix = () => {
  const [layer, setLayer] = useState<LayerId>('tls')
  const covered = attacksCoveredBy(layer)
  return (
    <Stack>
      <Select label="لایهٔ دفاعی" value={layer} onChange={setLayer} options={LAYERS.map((l) => ({ v: l.id, label: l.label }))} />
      <Table
        head={['حمله', ...LAYERS.map((l) => l.label.split(' ')[0])]}
        rows={ATTACKS.map((a) => [
          a.label,
          ...LAYERS.map((l) => {
            const e = a.by[l.id]
            return e ? <Badge key={l.id} tone={e === 'block' ? 'ok' : 'warn'}>{e === 'block' ? '●' : '◐'}</Badge> : <span key={l.id} className="mute">·</span>
          })
        ])}
      />
      <b>{layerLabel(layer)} چه چیزی را می‌پوشاند؟</b>
      {covered.map(({ attack, effect }) => (
        <div key={attack.id} className={'kit-row ' + (effect === 'block' ? 'block' : 'detect')}>
          <span>{attack.label}</span>
          <Badge tone={effect === 'block' ? 'ok' : 'warn'}>{effect === 'block' ? 'مسدود' : 'کشف'}</Badge>
        </div>
      ))}
      <Callout kind="note">● یعنی مسدود می‌کند و ◐ یعنی فقط کشف یا محدود می‌کند. هر حمله به بیش از یک لایه نیاز دارد، پس دفاع باید چندلایه باشد.</Callout>
    </Stack>
  )
}

const CHAIN = [
  { id: 'tls', label: 'HTTPS/TLS' },
  { id: 'kdf', label: 'verifier با Password KDF' },
  { id: 'rate', label: 'محدودسازی نرخ' },
  { id: 'mfa', label: 'MFA یا Passkey' },
  { id: 'session', label: 'نشست امن' },
  { id: 'authz', label: 'مجوزدهی هر درخواست' },
  { id: 'log', label: 'ثبت رخدادهای امنیتی' }
]

const LoginChain = () => (
  <ScenarioLab
    intro="هر حلقهٔ زنجیرهٔ ورود هدف جداگانه‌ای دارد."
    meterLabel="استحکام زنجیرهٔ ورود"
    presets={[
      { label: 'ورود ساده', on: [] },
      { label: 'زنجیرهٔ کامل', on: CHAIN.map((c) => c.id) }
    ]}
    toggles={CHAIN}
    rows={[
      { label: 'شنود رمز روی مسیر', eval: (o) => (o.has('tls') ? { r: 'block', why: 'TLS ارتباط را رمز می‌کند.' } : { r: 'fail', why: 'رمز آشکار عبور می‌کند.' }) },
      { label: 'افشای پایگاه داده', eval: (o) => (o.has('kdf') ? { r: 'block', why: 'فقط verifier کند و نمک‌دار ذخیره شده.' } : { r: 'fail', why: 'رمزها سریع شکسته می‌شوند.' }) },
      { label: 'حدس رمز آنلاین', eval: (o) => (o.has('rate') ? { r: 'block', why: 'نرخ تلاش محدود است.' } : o.has('mfa') ? { r: 'block', why: 'رمز به‌تنهایی کافی نیست.' } : { r: 'fail', why: 'حدس‌زدن آزاد است.' }) },
      { label: 'رمز لو رفته از فیشینگ', eval: (o) => (o.has('mfa') ? { r: 'block', why: 'عامل دوم لازم است.' } : { r: 'fail', why: 'رمز تنها حساب را باز می‌کند.' }) },
      { label: 'سرقت شناسهٔ نشست', eval: (o) => (o.has('session') ? { r: 'block', why: 'کوکی Secure/HttpOnly و انقضا دارد.' } : { r: 'fail', why: 'نشست قابل سرقت است.' }) },
      { label: 'کاربر وارد‌شده به منبع دیگران دست می‌زند', eval: (o) => (o.has('authz') ? { r: 'block', why: 'مجوز هر درخواست بررسی می‌شود.' } : { r: 'fail', why: 'ورود موفق به معنی مجاز بودن فرض شده.' }) },
      { label: 'نفوذ بی‌صدا', eval: (o) => (o.has('log') ? { r: 'detect', why: 'رخداد ثبت و قابل بررسی است.' } : { r: 'fail', why: 'هیچ ردپایی نیست.' }) }
    ]}
  />
)

const Checklist = () => {
  const [f, setF] = useState({ asset: 'نمرات دانشجویان در پرتال', threat: 'دانشجوی ناراضی یا مهاجم خارجی', vuln: 'عدم بررسی مالکیت در درخواست نمره', cia: 'محرمانگی و یکپارچگی', control: 'RBAC سمت سرور، ثبت رخداد، پشتیبان آزموده', residual: 'خطای پیکربندی نقش‌ها و حملهٔ حساب مدیر' })
  const [cia, setCia] = useState('محرمانگی')
  const [done, copy] = useCopy()
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const report = [`۱) دارایی: ${f.asset}`, `۲) تهدید: ${f.threat}`, `۳) آسیب‌پذیری/مسیر حمله: ${f.vuln}`, `۴) هدف نقض‌شده: ${cia}`, `۵) کنترل: ${f.control}`, `۶) ریسک باقی‌مانده: ${f.residual}`].join('\n')
  return (
    <Stack>
      <Field label="۱) دارایی چیست و چه ارزشی دارد؟" value={f.asset} onChange={set('asset')} />
      <Field label="۲) چه تهدید یا مهاجمی؟" value={f.threat} onChange={set('threat')} />
      <Field label="۳) چه آسیب‌پذیری یا مسیر حمله‌ای؟" value={f.vuln} onChange={set('vuln')} />
      <Seg value={cia} onChange={setCia} label="۴) کدام هدف نقض می‌شود؟" options={['محرمانگی', 'یکپارچگی', 'دسترس‌پذیری', 'کنترل هویت'].map((v) => ({ v, label: v }))} />
      <Field label="۵) کنترل پیشگیرانه، آشکارساز یا بازیابی" value={f.control} onChange={set('control')} />
      <Field label="۶) پس از کنترل چه ریسکی می‌ماند؟" value={f.residual} onChange={set('residual')} />
      <pre className="kit-card" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{report}</pre>
      <Btn kind="primary" onClick={() => copy(report)}>{done ? 'کپی شد' : 'کپی گزارش'}</Btn>
      <Verdict ok={Object.values(f).every((x) => x.trim().length > 3)}>{Object.values(f).every((x) => x.trim().length > 3) ? 'هر شش پرسش پاسخ دارد' : 'بعضی پرسش‌ها هنوز خالی است'}</Verdict>
    </Stack>
  )
}

const KeyPoints = () => (
  <FlipLab
    intro="هر ادعا را بخوانید و پیش از برگرداندن کارت حدس بزنید."
    cards={[
      { tag: 'CIA', front: 'امنیت یعنی فقط محرمانگی.', back: 'افسانه. یکپارچگی و دسترس‌پذیری به همان اندازه مهم‌اند.' },
      { tag: 'AAA', front: 'اگر کاربر وارد شد، به همه چیز مجاز است.', back: 'افسانه. Authentication و Authorization دو مرحلهٔ جدا هستند و هر دو باید درست باشند.' },
      { tag: 'هش', front: 'SHA-256 خام برای ذخیرهٔ گذرواژه مناسب است.', back: 'افسانه. هش با رمزنگاری فرق دارد و برای گذرواژه KDF کند و نمک‌دار لازم است.' },
      { tag: 'نمک', front: 'Salt باید مثل کلید محرمانه نگه داشته شود.', back: 'افسانه. Salt محرمانه نیست؛ Pepper در صورت استفاده باید محرمانه و جدا از پایگاه داده باشد.' },
      { tag: 'کلید', front: 'رمزنگاری کلید عمومی جایگزین کامل رمز متقارن است.', back: 'افسانه. سامانه‌های واقعی معمولاً روش ترکیبی دارند.' },
      { tag: 'DH', front: 'Diffie-Hellman بدون احراز هویت هم در برابر MITM امن است.', back: 'افسانه. توافق کلید است و بدون احراز هویت آسیب‌پذیر می‌ماند.' },
      { tag: 'الگوریتم', front: 'AES و ChaCha20 الگوریتم‌های مدرن‌اند؛ DES، 3DES و RC4 هم برای طراحی جدید خوب‌اند.', back: 'نیمه‌افسانه. اولی‌ها مدرن‌اند، اما DES، 3DES و RC4 مناسب طراحی جدید نیستند.' },
      { tag: 'دفاع', front: 'یک فایروال یا MFA به‌تنهایی امنیت کامل می‌دهد.', back: 'افسانه. هیچ کنترلی تنهایی کافی نیست؛ دفاع چندلایه لازم است.' },
      { tag: 'CVSS', front: 'CVSS بالا یعنی ریسک واقعی همیشه بالاست.', back: 'افسانه. CVSS شدت فنی است و ریسک واقعی به دارایی و شرایط محیط هم وابسته است.' },
      { tag: 'پشتیبان', front: 'داشتن پشتیبان یعنی داده امن است.', back: 'افسانه. فقط وقتی ارزش دارد که از حمله جدا بماند و بازیابی آن واقعاً آزموده شده باشد.' }
    ]}
  />
)

const Review = () => (
  <FlipLab
    intro="۲۰ پرسش پایانی جزوه؛ نخست خودتان پاسخ بدهید."
    cards={[
      { tag: '۱', front: 'برای یک سامانهٔ اعلام نمرات، یک نمونه نقض محرمانگی، یکپارچگی و دسترس‌پذیری بیان کنید.', back: 'محرمانگی: دیدن نمرات دیگران. یکپارچگی: تغییر غیرمجاز نمره. دسترس‌پذیری: از کار افتادن سامانه هنگام اعلام نتایج.' },
      { tag: '۲', front: 'تفاوت Threat، Vulnerability، Exploit و Risk را با یک مثال واحد توضیح دهید.', back: 'مثال تزریق SQL: مهاجم تهدید است، فیلد بدون اعتبارسنجی آسیب‌پذیری، رشتهٔ حمله Exploit، و ریسک ترکیب احتمال و پیامد روی نمرات است.' },
      { tag: '۳', front: 'CWE، CVE، NVD، CVSS و CAPEC هر کدام چه نقشی دارند؟', back: 'CWE نوع ضعف، CVE شناسهٔ آسیب‌پذیری مشخص، NVD پایگاه داده و اطلاعات آن‌ها، CVSS نمرهٔ شدت فنی، CAPEC الگوهای حمله.' },
      { tag: '۴', front: 'تفاوت Virus، Worm و Trojan چیست؟', back: 'ویروس به فایل میزبان می‌چسبد، کرم خودش از طریق شبکه تکثیر می‌شود، تروجان خود را نرم‌افزار مفید جا می‌زند.' },
      { tag: '۵', front: 'چرا XOR با کلید تکراری به‌تنهایی رمز امنی نیست؟', back: 'با دو متن رمز، XOR آن‌ها کلید را حذف می‌کند و XOR دو متن آشکار را می‌دهد؛ الگوی متن لو می‌رود.' },
      { tag: '۶', front: 'تفاوت رمزنگاری متقارن و نامتقارن را از نظر کلید، سرعت و کاربرد بیان کنید.', back: 'متقارن یک کلید مشترک، سریع و برای داده حجیم. نامتقارن جفت‌کلید، کندتر و برای توافق کلید، امضا و توزیع کلید.' },
      { tag: '۷', front: 'در RSA آموزشی نقش e و d چیست؟ چرا مثال با اعداد کوچک فقط آموزشی است؟', back: 'e توان عمومی برای رمز و d توان خصوصی برای رمزگشایی است. با n کوچک تجزیه آسان است و امنیت ندارد.' },
      { tag: '۸', front: 'تفاوت Hash، HMAC و Digital Signature را توضیح دهید.', back: 'هش اثر انگشت بدون کلید است. HMAC با کلید مشترک اصالت و یکپارچگی می‌دهد. امضا با کلید خصوصی ساخته و با عمومی بررسی می‌شود و عدم انکار هم دارد.' },
      { tag: '۹', front: 'چرا ذخیرهٔ password با SHA-256 ساده روش مناسبی نیست؟ Salt چه کمکی می‌کند؟', back: 'هش سریع حدس‌زدن را ارزان می‌کند. Salt یکتا باعث می‌شود رمز یکسان هش متفاوت بدهد و جدول از پیش‌ساخته کار نکند؛ باید KDF کند هم داشت.' },
      { tag: '۱۰', front: 'تفاوت 2FA واقعی با دو روش از یک عامل احراز هویت چیست؟', back: 'عامل‌ها باید از دستهٔ متفاوت باشند: دانستن، داشتن، بودن. رمز به‌علاوهٔ سؤال امنیتی هر دو «دانستن»اند.' },
      { tag: '۱۱', front: 'چرا سیاست گذرواژه فقط بر پیچیدگی اجباری تکیه نمی‌کند؟', back: 'طول و غیرقابل‌حدس‌بودن مهم‌تر است؛ قواعد ترکیبی کاربر را به الگوهای قابل پیش‌بینی می‌برد. رد رمزهای لو رفته و مدیر رمز کمک می‌کند.' },
      { tag: '۱۲', front: 'Authentication و Authorization را با مثال پرتال دانشگاه توضیح دهید.', back: 'ورود با رمز و MFA یعنی احراز هویت. اینکه دانشجو فقط نمرهٔ خودش را ببیند و استاد فقط درس‌های خودش را ثبت کند، مجوزدهی است.' },
      { tag: '۱۳', front: 'یک نمونه Broken Access Control و راه پیشگیری از آن بیان کنید.', back: 'تغییر شناسه در URL و دیدن نمرهٔ دیگران؛ پیشگیری: بررسی مالکیت و نقش سمت سرور برای هر درخواست.' },
      { tag: '۱۴', front: 'Firewall، IDS و IPS چه تفاوتی دارند؟', back: 'فایروال بر پایهٔ قاعده ترافیک را عبور یا رد می‌کند. IDS رفتار مشکوک را تشخیص و هشدار می‌دهد. IPS علاوه بر تشخیص مسدود هم می‌کند.' },
      { tag: '۱۵', front: 'VPN چه کاری انجام می‌دهد و چه چیزی را تضمین نمی‌کند؟', back: 'مسیر بین دستگاه و دروازه را رمز می‌کند؛ سلامت دستگاه یا امن‌بودن سایت مقصد را تضمین نمی‌کند.' },
      { tag: '۱۶', front: 'TLS چگونه در سطح مفهومی از ارتباط وب محافظت می‌کند؟', back: 'گواهی هویت سرور را اثبات می‌کند، توافق کلید کلید جلسه می‌سازد و داده با رمز متقارن AEAD محرمانه و دست‌نخورده منتقل می‌شود.' },
      { tag: '۱۷', front: 'SQL Injection و XSS چه تفاوتی دارند و دفاع اصلی هرکدام چیست؟', back: 'SQLi ساختار دستور پایگاه داده را تغییر می‌دهد، دفاع: پرس‌وجوی پارامتری. XSS کد را در مرورگر قربانی اجرا می‌کند، دفاع: کدگذاری خروجی متناسب با بافت.' },
      { tag: '۱۸', front: 'چرا Logging برای امنیت مهم است و چه داده‌هایی نباید در لاگ نوشته شوند؟', back: 'برای کشف و بررسی رخداد لازم است. گذرواژه، کلید و توکن محرمانه و داده‌های بسیار حساس نباید ثبت شوند.' },
      { tag: '۱۹', front: 'برای مقابله با ransomware چرا backup باید جدا و قابل بازیابی باشد؟', back: 'باج‌افزار پشتیبان‌های در دسترس را هم رمز می‌کند؛ نسخهٔ جدا یا تغییرناپذیر و آزمون بازیابی تضمین می‌کند داده برمی‌گردد.' },
      { tag: '۲۰', front: 'شش مرحلهٔ ساده پاسخ به رخداد را نام ببرید.', back: 'تشخیص و گزارش، مهار، بررسی علت و دامنه، حذف عامل، بازیابی امن، درس‌آموخته و اصلاح کنترل‌ها.' }
    ]}
  />
)

export const labs: Record<string, ComponentType> = { 'case-portal': CasePortal, 'case-matrix': CaseMatrix, 'login-chain': LoginChain, checklist: Checklist, 'key-points': KeyPoints, review: Review }

import { useEffect, useState, type ComponentType } from 'react'
import { randomBytes, utf8 } from '@/core/bytes'
import { entropyBits, policyChecks, totp } from '@/core/c07-auth'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Meter, Mono, Row, Stack, Verdict } from '@/ui'
import { ClassifyLab, ScenarioLab } from '../kit'

const Factors = () => (
  <ClassifyLab
    cats={['چیزی که می‌دانی', 'چیزی که داری', 'چیزی که هستی']}
    intro="هر مورد کدام عامل احراز هویت است؟"
    items={[
      { t: 'رمز عبور', a: 0, why: 'دانش؛ در ذهن کاربر است.' },
      { t: 'کد پیامکی یا برنامهٔ TOTP روی گوشی', a: 1, why: 'مالکیت؛ دستگاه فیزیکی کاربر.' },
      { t: 'اثر انگشت', a: 2, why: 'ویژگی زیستی.' },
      { t: 'کلید امنیتی سخت‌افزاری', a: 1, why: 'مالکیت.' },
      { t: 'پاسخ سؤال امنیتی', a: 0, why: 'دانش؛ ولی اغلب قابل حدس یا یافتن است.' },
      { t: 'تشخیص چهره', a: 2, why: 'ویژگی زیستی.' },
      { t: 'کارت هوشمند', a: 1, why: 'مالکیت.' },
      { t: 'PIN', a: 0, why: 'دانش.' }
    ]}
  />
)

