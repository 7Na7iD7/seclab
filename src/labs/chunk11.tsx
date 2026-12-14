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

import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { buf, fromUtf8, toHex, utf8 } from '@/core/bytes'
import { dhPublic, factor, modpow, rsaSetup } from '@/core/c05-toy'
import { sha256 } from '@/core/hash'
import { fa } from '@/lib/format'
import { Badge, Btn, Callout, Field, KV, Mono, Row, Stack, Table, Toggle, Verdict } from '@/ui'
import { FlowLab } from '../kit'

const KeyPair = () => {
  const [msg, setMsg] = useState('سلام باب')
  const [keys, setKeys] = useState<{ a: CryptoKeyPair; b: CryptoKeyPair } | null>(null)
  const [r, setR] = useState({ ct: '', ok: '', bad: '' })
  useEffect(() => {
    const gen = () => crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, false, ['encrypt', 'decrypt'])
    Promise.all([gen(), gen()]).then(([b, a]) => setKeys({ a, b }))
  }, [])
  useEffect(() => {
    if (!keys) return
    let live = true
    ;(async () => {
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, keys.b.publicKey, buf(utf8(msg.slice(0, 100)))))
      const ok = fromUtf8(new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, keys.b.privateKey, buf(ct))))
      let bad = ''
      try {
        await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, keys.a.privateKey, buf(ct))
        bad = 'رمزگشایی شد'
      } catch {
        bad = 'رمزگشایی شکست خورد'
      }
      if (live) setR({ ct: toHex(ct), ok, bad })
    })()
    return () => {
      live = false
    }
  }, [keys, msg])
  if (!keys) return <div className="lab-load">در حال تولید جفت‌کلید RSA-2048…</div>
  return (
    <Stack>
      <Field label="پیام آلیس برای باب" value={msg} onChange={setMsg} />
      <KV k="رمز با کلید عمومی باب" v={<Mono wrap>{r.ct.slice(0, 96)}…</Mono>} />
      <Verdict ok>باب با کلید خصوصی خودش: {r.ok}</Verdict>
      <Verdict ok={false}>با کلید خصوصی دیگری: {r.bad}</Verdict>
      <Callout kind="warn">محرمانگی = رمز با عمومی گیرنده. «رمز با کلید خصوصی» در واقع امضاست.</Callout>
    </Stack>
  )
}

const RsaToy = () => {
  const [p, setP] = useState(3)
  const [q, setQ] = useState(11)
  const [e, setE] = useState(7)
  const [m, setM] = useState(5)
  const r = useMemo(() => rsaSetup(BigInt(p), BigInt(q), BigInt(e)), [p, q, e])
  const n = r.n
  const ok = !r.error && r.d !== null
  const c = ok ? modpow(BigInt(m), BigInt(e), n) : 0n
  const back = ok && r.d !== null ? modpow(c, r.d, n) : 0n
  const f = factor(n)
  return (
    <Stack>
      <Row>
        <Field label="p" value={String(p)} onChange={(v) => setP(Math.max(2, parseInt(v) || 2))} ltr mono />
        <Field label="q" value={String(q)} onChange={(v) => setQ(Math.max(2, parseInt(v) || 2))} ltr mono />
        <Field label="e" value={String(e)} onChange={(v) => setE(Math.max(2, parseInt(v) || 2))} ltr mono />
        <Field label="M" value={String(m)} onChange={(v) => setM(Math.max(0, parseInt(v) || 0))} ltr mono />
      </Row>
      {r.error && <Callout kind="warn">{r.error}</Callout>}
      <KV k="n = p×q" v={String(n)} mono />
      <KV k="φ(n)" v={String(r.phi)} mono />
      <KV k="d" v={r.d === null ? '-' : String(r.d)} mono />
      {ok && (
        <>
          <KV k={`C = ${m}^${e} mod ${n}`} v={String(c)} mono />
          <KV k={`M = C^d mod n`} v={String(back)} mono tone={back === BigInt(m) % n ? 'ok' : 'bad'} />
          <Table head={['M', 'C']} rows={Array.from({ length: Math.min(Number(n), 12) }, (_, i) => [String(i), String(modpow(BigInt(i), BigInt(e), n))])} mono />
        </>
      )}
      {f && <Callout kind="warn" title="شکستن آموزشی">با تقسیم آزمایشی n = {String(f[0])} × {String(f[1])} را می‌یابیم؛ n کوچک امنیت ندارد.</Callout>}
    </Stack>
  )
}

const Dh = () => {
  const p = 23n
  const g = 5n
  const [a, setA] = useState(6)
  const [b, setB] = useState(15)
  const [mitm, setMitm] = useState(false)
  const A = dhPublic(g, BigInt(a), p)
  const B = dhPublic(g, BigInt(b), p)
  const m = 9n
  const M = dhPublic(g, m, p)
  const aliceKey = modpow(mitm ? M : B, BigInt(a), p)
  const bobKey = modpow(mitm ? M : A, BigInt(b), p)
  const [ecdh, setEcdh] = useState('')
  useEffect(() => {
    ;(async () => {
      const gen = () => crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
      const [x, y] = await Promise.all([gen(), gen()])
      const s1 = toHex(await crypto.subtle.deriveBits({ name: 'ECDH', public: y.publicKey }, x.privateKey, 256))
      const s2 = toHex(await crypto.subtle.deriveBits({ name: 'ECDH', public: x.publicKey }, y.privateKey, 256))
      setEcdh(s1 === s2 ? s1 : 'ناهمخوان')
    })()
  }, [])
  return (
    <Stack>
      <Callout kind="note">p = ۲۳ و g = ۵ عمومی‌اند. رازهای a و b هرگز ارسال نمی‌شوند.</Callout>
      <Row>
        <Field label="راز آلیس (a)" value={String(a)} onChange={(v) => setA(Math.max(1, parseInt(v) || 1))} ltr mono />
        <Field label="راز باب (b)" value={String(b)} onChange={(v) => setB(Math.max(1, parseInt(v) || 1))} ltr mono />
      </Row>
      <KV k="A = g^a mod p" v={String(A)} mono />
      <KV k="B = g^b mod p" v={String(B)} mono />
      <Toggle label="ملوری وسط راه است" checked={mitm} onChange={setMitm} />
      <KV k="کلید آلیس" v={String(aliceKey)} mono />
      <KV k="کلید باب" v={String(bobKey)} mono />
      <Verdict ok={aliceKey === bobKey}>{aliceKey === bobKey ? 'کلید مشترک ساخته شد' : 'دو طرف کلیدهای متفاوتی دارند؛ ملوری با هر دو جدا قرارداد بسته است'}</Verdict>
      <KV k="ECDH واقعی P-256" v={<Mono wrap>{ecdh}</Mono>} />
    </Stack>
  )
}

const Signature = () => {
  const [msg, setMsg] = useState('گواهی پایان تحصیلات؛ معدل ۱۸٫۵')
  const [signed, setSigned] = useState('گواهی پایان تحصیلات؛ معدل ۱۸٫۵')
  const [pair, setPair] = useState<CryptoKeyPair | null>(null)
  const [other, setOther] = useState<CryptoKeyPair | null>(null)
  const [sig, setSig] = useState('')
  const [res, setRes] = useState({ good: false, wrongKey: false, digest: '' })
  useEffect(() => {
    const gen = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
    Promise.all([gen(), gen()]).then(([a, b]) => {
      setPair(a)
      setOther(b)
    })
