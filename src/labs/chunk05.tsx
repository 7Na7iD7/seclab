const Symmetric = () => {
  const [msg, setMsg] = useState('پیام محرمانهٔ دانشگاه')
  const [out, setOut] = useState({ key: '', iv: '', ct: '', pt: '' })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    ;(async () => {
      const key = await aesKey(['encrypt', 'decrypt'], 'AES-GCM')
      const iv = randomBytes(12)
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buf(iv) }, key, buf(utf8(msg))))
      const pt = fromUtf8(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf(iv) }, key, buf(ct))))
      const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key))
      if (live) setOut({ key: toHex(raw), iv: toHex(iv), ct: toHex(ct), pt })
    })()
    return () => {
      live = false
    }
  }, [msg, n])
  return (
    <Stack>
      <Table
        head={['الگوریتم', 'وضعیت']}
        rows={[
          ['AES', <span className="ok">مدرن</span>],
          ['ChaCha20', <span className="ok">مدرن</span>],
          ['DES', <span className="bad">منسوخ</span>],
          ['3DES', <span className="bad">کنار گذاشته‌شده</span>],
          ['RC4', <span className="bad">ضعف‌های شناخته‌شده</span>]
        ]}
      />
      <Field label="پیام" value={msg} onChange={setMsg} />
      <Btn onClick={() => setN(n + 1)}>کلید و IV تازه</Btn>
      <KV k="کلید AES-256" v={<Mono wrap>{out.key}</Mono>} />
      <KV k="IV" v={<Mono>{out.iv}</Mono>} />
      <KV k="متن رمز + برچسب" v={<Mono wrap>{out.ct}</Mono>} />
      <KV k="رمزگشایی" v={out.pt} />
    </Stack>
  )
}

const Aead = () => {
  const [msg] = useState('مبلغ پرداخت ۱۰۰ هزار تومان')
  const [bit, setBit] = useState(12)
  const [r, setR] = useState({ gcm: '', ctr: '', hex: '', hexT: '' })
  useEffect(() => {
    let live = true
    ;(async () => {
      const pt = utf8(msg)
      const gk = await aesKey(['encrypt', 'decrypt'], 'AES-GCM')
      const iv = randomBytes(12)
      const g = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buf(iv) }, gk, buf(pt)))
      const gt = flipBit(g, bit)
      let gcm = ''
      try {
        await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf(iv) }, gk, buf(gt))
        gcm = 'پذیرفته شد'
      } catch {
        gcm = 'رد شد'
      }
      const ck = await aesKey(['encrypt', 'decrypt'], 'AES-CTR')
      const ctrP = { name: 'AES-CTR', counter: buf(concat(iv, new Uint8Array(4))), length: 32 }
      const c = new Uint8Array(await crypto.subtle.encrypt(ctrP, ck, buf(pt)))
      const ct = flipBit(c, bit % (c.length * 8))
      const dec = fromUtf8(new Uint8Array(await crypto.subtle.decrypt(ctrP, ck, buf(ct))))
      if (live) setR({ gcm, ctr: dec, hex: toHex(g), hexT: toHex(gt) })
    })()
    return () => {
      live = false
    }
  }, [msg, bit])
  return (
    <Stack>
      <KV k="پیام" v={msg} />
      <Slider label="بیتی که مهاجم برمی‌گرداند" value={bit} min={0} max={100} onChange={setBit} />
      <KV k="AES-GCM اصلی" v={<Mono wrap>{r.hex}</Mono>} />
      <KV k="AES-GCM دست‌کاری‌شده" v={<Mono wrap>{r.hexT}</Mono>} />
      <Verdict ok={r.gcm === 'رد شد'}>AEAD: {r.gcm}</Verdict>
      <Callout kind="warn" title="AES-CTR بدون احراز اصالت">
        پیام دست‌کاری‌شده بی‌صدا رمزگشایی می‌شود: <Mono>{r.ctr}</Mono>
      </Callout>
    </Stack>
  )
}

const Random = () => {
  const [seed] = useState(() => 1700000000)
  const [bits, setBits] = useState(56)
  const weak = useMemo(() => {
    const g = lcg(seed)
    return [g(), g(), g()]
  }, [seed])
  const predicted = useMemo(() => {
    const g = lcg(seed)
    g()
    g()
    return g()
  }, [seed])
  const real = Array.from(randomBytes(4), (b) => b.toString(16).padStart(2, '0')).join('')
  return (
    <Stack>
      <KV k="خروجی‌های مولد ضعیف (دانه = زمان)" v={weak.map((x) => x.toString(16)).join(' ')} mono />
      <KV k="پیش‌بینی مهاجم برای سومی" v={predicted.toString(16)} mono tone={predicted === weak[2] ? 'bad' : undefined} />
      <KV k="مولد تصادفی امن" v={real} mono tone="ok" />
      <Slider label="طول کلید (بیت)" value={bits} min={32} max={256} step={8} onChange={setBits} />
      <KV k="زمان آزمودن همه با ۱۰¹² حدس در ثانیه" v={humanTime(keyspaceSeconds(bits))} />
      <Callout kind="note">طول به‌تنهایی کافی نیست؛ کلید قابل حدس با {fa(bits)} بیت هم امن نیست.</Callout>
    </Stack>
  )
}

export const labs: Record<string, ComponentType> = { caesar: Caesar, 'xor-otp': XorOtp, symmetric: Symmetric, aead: Aead, random: Random }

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

