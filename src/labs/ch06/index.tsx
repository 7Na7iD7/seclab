import { useEffect, useState, type ComponentType } from 'react'
import { constantTimeEqual, hamming, randomBytes, toHex } from '@/core/bytes'
import { crc32, hmac, pbkdf2, sha, simpleChecksum } from '@/core/hash'
import { fa, humanTime } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Meter, Mono, Row, Select, Slider, Stack, Table, Verdict } from '@/ui'
import { FlowLab } from '../kit'

type Algo = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'

const HashBasics = () => {
  const [text, setText] = useState('Secure Computing')
  const [algo, setAlgo] = useState<Algo>('SHA-256')
  const [r, setR] = useState<{ a: Uint8Array; b: Uint8Array }>({ a: new Uint8Array(0), b: new Uint8Array(0) })
  const alt = text.length ? text.slice(0, -1) + String.fromCharCode(text.charCodeAt(text.length - 1) ^ 1) : 'a'
  useEffect(() => {
    let live = true
    Promise.all([sha(algo, text), sha(algo, alt)]).then(([a, b]) => live && setR({ a, b }))
    return () => {
      live = false
    }
  }, [text, algo, alt])
  const diff = r.a.length ? hamming(r.a, r.b) : 0
  const total = r.a.length * 8
  return (
    <Stack>
      <Field label="ورودی" value={text} onChange={setText} ltr mono />
      <Select label="الگوریتم" value={algo} onChange={setAlgo} options={(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as Algo[]).map((v) => ({ v, label: v }))} />
      <KV k="خروجی" v={<Mono wrap>{toHex(r.a)}</Mono>} />
      <KV k="طول خروجی" v={`${fa(total)} بیت`} />
      <KV k="ورودی با یک بیت تغییر" v={<Mono>{alt}</Mono>} />
      <KV k="خروجی جدید" v={<Mono wrap>{toHex(r.b)}</Mono>} />
      <Meter value={total ? diff / total : 0} tone="acc" label="اثر بهمن: بیت‌های تغییرکرده" right={`${fa(diff)} از ${fa(total)}`} />
      <Callout kind="note">ورودی هر اندازه‌ای باشد خروجی طول ثابت دارد، و هش یک‌طرفه است؛ بازگرداندن ورودی از خروجی شدنی نیست.</Callout>
      {algo === 'SHA-1' && <Callout kind="warn">SHA-1 برخورد عملی دارد و برای امضا و گواهی مناسب نیست.</Callout>}
    </Stack>
  )
}

const Integrity = () => {
  const [orig] = useState('انتقال ۱۰۰۰ تومان به حساب علی')
  const [tampered, setTampered] = useState('انتقال ۹۰۰۰۰۰ تومان به حساب مهاجم')
  const [key] = useState(() => randomBytes(16))
  const [r, setR] = useState({ h0: '', h1: '', m0: '', m1: '', forged: '' })
  useEffect(() => {
    let live = true
    ;(async () => {
      const h0 = toHex(await sha('SHA-256', orig))
      const h1 = toHex(await sha('SHA-256', tampered))
      const m0 = toHex(await hmac(key, orig))
      const m1 = toHex(await hmac(key, tampered))
      const forgedKey = randomBytes(16)
      const forged = toHex(await hmac(forgedKey, tampered))
      if (live) setR({ h0, h1, m0, m1, forged })
    })()
    return () => {
      live = false
    }
  }, [orig, tampered, key])
  const forgedCrc = crc32(tampered)
  return (
    <Stack>
      <KV k="پیام اصلی" v={orig} />
      <Field label="پیام دست‌کاری‌شده توسط مهاجم" value={tampered} onChange={setTampered} />
      <Table
        head={['روش', 'مقدار پیام اصلی', 'مهاجم می‌تواند برچسب را بسازد؟']}
        rows={[
          ['جمع‌کنترلی ساده', <Mono key="a">{fa(simpleChecksum(orig))}</Mono>, <Badge key="b" tone="bad">بله، بدون راز محاسبه می‌شود ({fa(simpleChecksum(tampered))})</Badge>],
          ['CRC32', <Mono key="c">{crc32(orig).toString(16)}</Mono>, <Badge key="d" tone="bad">بله ({forgedCrc.toString(16)})</Badge>],
          ['SHA-256 بدون کلید', <Mono key="e">{r.h0.slice(0, 12)}…</Mono>, <Badge key="f" tone="bad">بله، هش پیام جدید را کنارش می‌گذارد</Badge>],
          ['HMAC با کلید مشترک', <Mono key="g">{r.m0.slice(0, 12)}…</Mono>, <Badge key="h" tone="ok">خیر، کلید را ندارد</Badge>]
        ]}
      />
      <KV k="HMAC معتبر پیام دست‌کاری‌شده" v={<Mono wrap>{r.m1}</Mono>} />
      <KV k="برچسب جعلی مهاجم (کلید حدسی)" v={<Mono wrap>{r.forged}</Mono>} />
      <Verdict ok={r.m1 !== r.forged}>{r.m1 !== r.forged ? 'گیرنده برچسب جعلی را رد می‌کند' : 'برچسب برابر است'}</Verdict>
      <Callout kind="tip">برای تشخیص خطای تصادفی CRC کافی است؛ برای مقابله با مهاجم باید MAC یا امضا داشت.</Callout>
    </Stack>
  )
}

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
