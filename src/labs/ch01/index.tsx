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
      { id: 'auth', label: 'احراز هویت فرستنده', hint: 'جعل هویت دشوار می‌شود' }
    ]}
    rows={[
      { label: 'ایو پیام را می‌خواند (شنود)', eval: (o) => (o.has('enc') ? { r: 'block', why: 'محتوا رمز است.' } : { r: 'fail', why: 'متن آشکار قابل مشاهده است.' }) },
      { label: 'ملوری مبلغ پیام را تغییر می‌دهد', eval: (o) => (o.has('mac') ? { r: 'detect', why: 'باب تغییر را کشف و پیام را رد می‌کند.' } : { r: 'fail', why: 'رمزنگاری بدون اصالت دست‌کاری را نمی‌گیرد.' }) },
      { label: 'ترودی خود را آلیس معرفی می‌کند', eval: (o) => (o.has('auth') ? { r: 'block', why: 'هویت فرستنده بررسی می‌شود.' } : { r: 'fail', why: 'باب فرستندهٔ جعلی را می‌پذیرد.' }) }
    ]}
  />
)

const Kerckhoffs = () => {
  const [msg, setMsg] = useState('نمرهٔ نهایی: ۱۹')
  const [key, setKey] = useState('kelid-e-mahramane')
  const [guess, setGuess] = useState('kelid-e-ghalat')
  const [ct, setCt] = useState('')
  const [iv] = useState(() => crypto.getRandomValues(new Uint8Array(12)))
  const [out, setOut] = useState<{ good: string; bad: string }>({ good: '', bad: '' })
  useEffect(() => {
    let live = true
    const k = async (s: string) => crypto.subtle.importKey('raw', buf(await sha256(s)), 'AES-GCM', false, ['encrypt', 'decrypt'])
    ;(async () => {
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buf(iv) }, await k(key), buf(utf8(msg))))
      const tryKey = async (s: string) => {
        try {
          return fromUtf8(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf(iv) }, await k(s), buf(c))))
        } catch {
          return ''
        }
      }
      const good = await tryKey(key)
      const bad = await tryKey(guess)
      if (live) {
        setCt(toHex(c))
        setOut({ good, bad })
      }
    })()
    return () => {
      live = false
    }
  }, [msg, key, guess, iv])
  return (
    <Stack>
      <Callout kind="note">الگوریتم (AES-GCM) کاملاً عمومی است؛ تنها کلید راز است.</Callout>
      <Field label="پیام" value={msg} onChange={setMsg} />
      <Field label="کلید صاحب پیام" value={key} onChange={setKey} ltr mono />
      <KV k="متن رمز" v={<Mono wrap>{ct}</Mono>} />
      <Field label="کلید مهاجم (او الگوریتم را می‌داند)" value={guess} onChange={setGuess} ltr mono />
      {out.bad ? <Verdict ok={false}>مهاجم کلید را حدس زد: {out.bad}</Verdict> : <Verdict ok>با کلید اشتباه رمزگشایی شکست می‌خورد.</Verdict>}
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = {
  'asset-map': AssetMap,
  'cia-sorter': CiaSorter,
  'aaaa-flow': AaaaFlow,
  principles: Principles,
  kerckhoffs: Kerckhoffs,
  csf: Csf,
  cast: Cast
}
