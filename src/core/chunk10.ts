export const INCIDENTS: Incident[] = [
  { id: 'eavesdrop', label: 'شنود ترافیک وای‌فای', story: 'مهاجم در کافه ترافیک رمزنشده را می‌خواند.', hit: { c: 0.9, i: 0, a: 0 } },
  { id: 'leak', label: 'افشای پایگاه داده', story: 'نسخهٔ کامل پایگاه داده در یک سایت عمومی منتشر می‌شود.', hit: { c: 1, i: 0, a: 0 } },
  { id: 'insider', label: 'کپی‌برداری کارمند ناراضی', story: 'کارمندی با دسترسی بیش از نیاز فایل‌ها را روی فلش می‌برد.', hit: { c: 0.8, i: 0.1, a: 0 } },
  { id: 'tamper', label: 'تغییر مبلغ در مسیر', story: 'عددی در درخواست پرداخت در راه عوض می‌شود.', hit: { c: 0, i: 0.9, a: 0 } },
  { id: 'sqli', label: 'تزریق SQL', story: 'ورودی فرم به پرس‌وجو چسبانده می‌شود و داده خوانده و عوض می‌شود.', hit: { c: 0.7, i: 0.7, a: 0.1 } },
  { id: 'ransom', label: 'باج‌افزار', story: 'فایل‌ها رمز می‌شوند و دسترسی قطع می‌شود.', hit: { c: 0.3, i: 0.2, a: 1 } },
  { id: 'ddos', label: 'DDoS', story: 'سیل درخواست جعلی سرور را از کار می‌اندازد.', hit: { c: 0, i: 0, a: 0.9 } },
  { id: 'power', label: 'قطع برق دیتاسنتر', story: 'برق قطع می‌شود و پشتیبان وجود ندارد.', hit: { c: 0, i: 0.1, a: 0.8 } },
  { id: 'phish', label: 'فیشینگ مدیر', story: 'مدیر گذرواژه را در صفحهٔ جعلی وارد می‌کند.', hit: { c: 0.6, i: 0.5, a: 0.1 } },
  { id: 'deface', label: 'تغییر چهرهٔ سایت', story: 'صفحهٔ اول با پیام مهاجم جایگزین می‌شود.', hit: { c: 0, i: 0.9, a: 0.2 } }
]

export type Control = { id: string; label: string; principle: string; covers: string[]; eff: Hit; cost: number }

export const CONTROLS: Control[] = [
  { id: 'enc', label: 'رمزنگاری ارتباط و دیسک', principle: 'محافظت از داده', covers: ['eavesdrop', 'leak', 'insider'], eff: { c: 0.8, i: 0, a: 0 }, cost: 20 },
  { id: 'acl', label: 'کنترل دسترسی و حداقل اختیار', principle: 'حداقل اختیار', covers: ['insider', 'sqli', 'leak', 'phish', 'deface'], eff: { c: 0.5, i: 0.5, a: 0 }, cost: 25 },
  { id: 'hash', label: 'هش، MAC و امضای دیجیتال', principle: 'تشخیص تغییر', covers: ['tamper', 'sqli', 'deface'], eff: { c: 0, i: 0.8, a: 0 }, cost: 20 },
  { id: 'backup', label: 'پشتیبان‌گیری جدا', principle: 'بازیابی', covers: ['ransom', 'power', 'deface'], eff: { c: 0, i: 0.3, a: 0.7 }, cost: 25 },
  { id: 'redund', label: 'افزونگی و برق پشتیبان', principle: 'افزونگی', covers: ['power', 'ddos', 'ransom'], eff: { c: 0, i: 0, a: 0.7 }, cost: 40 },
  { id: 'rate', label: 'CDN و محدودکنندهٔ نرخ', principle: 'دفاع در عمق', covers: ['ddos'], eff: { c: 0, i: 0, a: 0.85 }, cost: 30 },
  { id: 'mfa', label: 'احراز هویت چندعاملی', principle: 'دفاع در عمق', covers: ['phish', 'leak'], eff: { c: 0.7, i: 0.5, a: 0 }, cost: 15 },
  { id: 'audit', label: 'ثبت رخداد و حسابرسی', principle: 'پاسخ‌گویی', covers: ['insider', 'tamper', 'sqli'], eff: { c: 0.15, i: 0.3, a: 0 }, cost: 20 },
  { id: 'valid', label: 'اعتبارسنجی ورودی و WAF', principle: 'طراحی امن', covers: ['sqli', 'deface'], eff: { c: 0.7, i: 0.7, a: 0 }, cost: 25 },
  { id: 'sod', label: 'تفکیک وظایف', principle: 'تفکیک وظایف', covers: ['insider', 'tamper'], eff: { c: 0.4, i: 0.5, a: 0 }, cost: 15 }
]

export const residualHit = (inc: Incident, chosen: Control[]): Hit => {
  const out: Hit = { ...inc.hit }
  for (const c of chosen) {
    if (!c.covers.includes(inc.id)) continue
    out.c *= 1 - c.eff.c
    out.i *= 1 - c.eff.i
    out.a *= 1 - c.eff.a
  }
  return out
}

export type Protection = { prot: Hit; overall: number; weakest: Prop }

export const protection = (asset: Asset, incidentIds: string[], controlIds: string[]): Protection => {
  const chosen = CONTROLS.filter((c) => controlIds.includes(c.id))
  const hits = INCIDENTS.filter((x) => incidentIds.includes(x.id)).map((x) => residualHit(x, chosen))
  const prot: Hit = { c: 100, i: 100, a: 100 }
  for (const p of ['c', 'i', 'a'] as Prop[]) prot[p] = Math.round(100 * hits.reduce((acc, h) => acc * (1 - h[p]), 1))
  const w = asset.weight
  const overall = Math.round((prot.c * w.c + prot.i * w.i + prot.a * w.a) / (w.c + w.i + w.a))
  const weakest = (['c', 'i', 'a'] as Prop[]).reduce((a, b) => (prot[b] < prot[a] ? b : a))
  return { prot, overall, weakest }
}

export const violated = (inc: Incident, threshold = 0.3): Prop[] => (['c', 'i', 'a'] as Prop[]).filter((p) => inc.hit[p] >= threshold)

export const grade = (overall: number): 'weak' | 'fair' | 'good' => (overall < 50 ? 'weak' : overall < 80 ? 'fair' : 'good')

import { buf, concat, constantTimeEqual, fromUtf8, randomBytes, utf8 } from './bytes'

export type Enc = 'none' | 'ctr' | 'gcm'
export type Auth = 'none' | 'hash' | 'hmac' | 'sign'
export type Cfg = { enc: Enc; auth: Auth; keyEx: 'preshared' | 'ecdh'; pinned: boolean; seq: boolean }

export type Session = {
  cfg: Cfg
  encKey: Uint8Array
  macKey: Uint8Array
  signPriv: CryptoKey
  signPub: CryptoKey
  pubA?: Uint8Array
  pubB?: Uint8Array
  lastSeq: number
}

export type Packet = { seq: number; iv: Uint8Array; body: Uint8Array; tag: Uint8Array }

export type Opened = { ok: boolean; reason?: string; plain?: Uint8Array }

const S = crypto.subtle

const sha = async (d: Uint8Array) => new Uint8Array(await S.digest('SHA-256', buf(d)))

const seqBytes = (n: number) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255])

const deriveKeys = async (shared: Uint8Array) => ({ encKey: (await sha(concat(utf8('enc'), shared))).slice(0, 16), macKey: await sha(concat(utf8('mac'), shared)) })

const ecdhPair = () => S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])

const ecdhShared = async (priv: CryptoKey, pub: CryptoKey) => new Uint8Array(await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256))

const rawPub = async (k: CryptoKey) => new Uint8Array(await S.exportKey('raw', k))

export const setup = async (cfg: Cfg): Promise<Session> => {
  const sign = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  let keys: { encKey: Uint8Array; macKey: Uint8Array }
  let pubA: Uint8Array | undefined
  let pubB: Uint8Array | undefined
  if (cfg.keyEx === 'ecdh') {
    const a = await ecdhPair()
    const b = await ecdhPair()
    pubA = await rawPub(a.publicKey)
    pubB = await rawPub(b.publicKey)
    keys = await deriveKeys(await ecdhShared(a.privateKey, b.publicKey))
  } else keys = await deriveKeys(randomBytes(32))
  return { cfg, ...keys, signPriv: sign.privateKey, signPub: sign.publicKey, pubA, pubB, lastSeq: 0 }
}

const aesKey = (raw: Uint8Array, name: 'AES-CTR' | 'AES-GCM', use: KeyUsage[]) => S.importKey('raw', buf(raw), name, false, use)

const ctr = async (key: Uint8Array, iv: Uint8Array, data: Uint8Array) => new Uint8Array(await S.encrypt({ name: 'AES-CTR', counter: buf(iv), length: 64 }, await aesKey(key, 'AES-CTR', ['encrypt']), buf(data)))

const macInput = (seq: number, iv: Uint8Array, body: Uint8Array) => concat(seqBytes(seq), iv, body)

const hmac = async (key: Uint8Array, data: Uint8Array) => {
  const k = await S.importKey('raw', buf(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await S.sign('HMAC', k, buf(data)))
}

const authTag = async (s: Session, seq: number, iv: Uint8Array, body: Uint8Array): Promise<Uint8Array> => {
  const input = macInput(seq, iv, body)
  if (s.cfg.auth === 'hash') return sha(input)
  if (s.cfg.auth === 'hmac') return hmac(s.macKey, input)
  if (s.cfg.auth === 'sign') return new Uint8Array(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.signPriv, buf(input)))
  return new Uint8Array(0)
}

export const seal = async (s: Session, plain: Uint8Array, seq: number): Promise<Packet> => {
  const { enc } = s.cfg
  const iv = enc === 'none' ? new Uint8Array(0) : randomBytes(enc === 'gcm' ? 12 : 16)
  let body = plain
  if (enc === 'ctr') body = await ctr(s.encKey, iv, plain)
  if (enc === 'gcm') {
    const k = await aesKey(s.encKey, 'AES-GCM', ['encrypt'])
    const aad = s.cfg.seq ? seqBytes(seq) : new Uint8Array(0)
    body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: buf(iv), additionalData: buf(aad) }, k, buf(plain)))
  }
  return { seq, iv, body, tag: await authTag(s, seq, iv, body) }
}

export const open = async (s: Session, p: Packet, check = true): Promise<Opened> => {
  if (s.cfg.auth !== 'none') {
    const input = macInput(p.seq, p.iv, p.body)
    if (s.cfg.auth === 'sign') {
      const ok = await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, s.signPub, buf(p.tag), buf(input))
      if (!ok) return { ok: false, reason: 'امضای دیجیتال نامعتبر است' }
    } else {
      const want = s.cfg.auth === 'hash' ? await sha(input) : await hmac(s.macKey, input)
      if (!constantTimeEqual(want, p.tag)) return { ok: false, reason: s.cfg.auth === 'hash' ? 'هش نمی‌خواند' : 'HMAC نمی‌خواند' }
    }
  }
  if (check && s.cfg.seq && p.seq <= s.lastSeq) return { ok: false, reason: 'شمارهٔ ترتیب تکراری است (بازپخش)' }
  let plain = p.body
  if (s.cfg.enc === 'ctr') plain = await ctr(s.encKey, p.iv, p.body)
  if (s.cfg.enc === 'gcm') {
    try {
      const k = await aesKey(s.encKey, 'AES-GCM', ['decrypt'])
      const aad = s.cfg.seq ? seqBytes(p.seq) : new Uint8Array(0)
      plain = new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: buf(p.iv), additionalData: buf(aad) }, k, buf(p.body)))
    } catch {
      return { ok: false, reason: 'برچسب GCM نامعتبر است' }
    }
  }
  if (check && s.cfg.seq) s.lastSeq = p.seq
  return { ok: true, plain }
}

export type AttackId = 'eavesdrop' | 'tamper' | 'replay' | 'mitm'
export type Outcome = { id: AttackId; verdict: 'success' | 'blocked' | 'na'; detail: string; changed?: string }

export const ATTACKS: { id: AttackId; label: string; goal: string }[] = [
  { id: 'eavesdrop', label: 'شنود', goal: 'مهاجم محتوای پیام را بخواند' },
  { id: 'tamper', label: 'دستکاری', goal: 'مهاجم مبلغ را در مسیر عوض کند' },
  { id: 'replay', label: 'بازپخش', goal: 'مهاجم همان بستهٔ معتبر را دوباره بفرستد' },
  { id: 'mitm', label: 'مرد میانی در تبادل کلید', goal: 'مهاجم کلیدها را جایگزین کند' }
]

const targetIndex = (plain: Uint8Array) => {
  const i = plain.findIndex((b) => b >= 0x31 && b <= 0x38)
  return i < 0 ? 0 : i
}

