import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { BitRow, Btn, Callout, Field, KV, Mono, Row, Slider, Stack, Table, Verdict } from '@/ui'
import { buf, concat, flipBit, fromUtf8, randomBytes, toBin, toHex, utf8, xor } from '@/core/bytes'
import { bestShift, caesar, keyspaceSeconds, lcg } from '@/core/c04-classic'
import { fa, humanTime } from '@/lib/format'

const Caesar = () => {
  const [text, setText] = useState('HELLO')
  const [k, setK] = useState(3)
  const c = caesar(text, k)
  const guess = bestShift(c)
  return (
    <Stack>
      <Field label="متن آشکار (لاتین)" value={text} onChange={setText} ltr mono />
      <Slider label="کلید k" value={k} min={0} max={25} onChange={setK} />
      <KV k="C = (P + k) mod 26" v={c} mono />
      <KV k="حدس خودکار مهاجم" v={`k = ${guess} → ${caesar(c, -guess)}`} mono />
      <div className="kit-rows">
        {Array.from({ length: 26 }, (_, i) => (
          <div key={i} className={'kit-row' + (i === k ? ' block' : '')} style={{ padding: '3px 12px' }}>
            <Mono>
              k={i} {caesar(c, -i)}
            </Mono>
          </div>
        ))}
      </div>
      <Callout kind="warn">فقط ۲۶ کلید ممکن است؛ همه را می‌توان آزمود.</Callout>
    </Stack>
  )
}

const XorOtp = () => {
  const [p, setP] = useState('A')
  const [key, setKey] = useState(() => randomBytes(1))
  const [reuse, setReuse] = useState(false)
  const pb = utf8(p.slice(0, 1) || 'A')
  const k = key.slice(0, 1)
  const c = xor(pb, k)
  const p2 = utf8('B')
  const c2 = xor(p2, k)
  return (
    <Stack>
      <Field label="یک نویسه" value={p} onChange={setP} maxLength={1} ltr mono />
      <KV k="P" v={<BitRow bits={toBin(pb)} />} />
      <KV k="K" v={<BitRow bits={toBin(k)} />} />
      <KV k="C = P ⊕ K" v={<BitRow bits={toBin(c)} />} />
      <KV k="C ⊕ K" v={<BitRow bits={toBin(xor(c, k))} />} />
      <Row>
        <Btn onClick={() => setKey(randomBytes(1))}>کلید تصادفی تازه</Btn>
        <Btn active={reuse} onClick={() => setReuse(!reuse)}>
          استفادهٔ مجدد از کلید
        </Btn>
      </Row>
      {reuse && (
        <Callout kind="warn" title="کلید تکراری">
          <KV k="C1 ⊕ C2" v={<BitRow bits={toBin(xor(c, c2))} />} />
          <KV k="P1 ⊕ P2" v={<BitRow bits={toBin(xor(pb, p2))} />} />
          دو مقدار یکسان‌اند؛ کلید حذف شد و مهاجم الگوی متن‌ها را می‌گیرد.
        </Callout>
      )}
    </Stack>
  )
}

const aesKey = (usage: KeyUsage[], name: string) => crypto.subtle.generateKey({ name, length: 256 }, true, usage)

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
